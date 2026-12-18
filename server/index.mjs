import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, getLocalDateString, initDb, isRemoteTurso, isSlotInPast } from './db.mjs';
import { TIME_SLOTS, VALID_SLOT_IDS, VEHICLE_TYPES, WASH_PACKAGES } from './constants.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);
const ALLOWED_ORIGIN = process.env.FRONTEND_ORIGIN?.trim() || '*';

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

app.use(express.json());

// Connected SSE clients for instant slot availability sync across users/tabs
const sseClients = new Set();

function broadcastSlotUpdate(payload) {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

function isValidDateStr(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isUniqueConstraintError(err) {
  const message = String(err?.message || '');
  const code = String(err?.code || '');
  return (
    code.includes('SQLITE_CONSTRAINT') ||
    message.includes('UNIQUE constraint failed') ||
    message.includes('SQLITE_CONSTRAINT')
  );
}

async function getSlotStatusForDate(dateStr) {
  const [activeRes, blockedRes] = await Promise.all([
    db.execute({
      sql: `SELECT time_slot, package_name, status
            FROM bookings
            WHERE date = ? AND status != 'cancelled'`,
      args: [dateStr],
    }),
    db.execute({
      sql: `SELECT time_slot, reason FROM blocked_slots WHERE date = ?`,
      args: [dateStr],
    }),
  ]);

  const bookingBySlot = new Map(activeRes.rows.map((b) => [String(b.time_slot), b]));
  const blockedBySlot = new Map(blockedRes.rows.map((b) => [String(b.time_slot), b]));

  const slots = TIME_SLOTS.map((slot) => {
    const active = bookingBySlot.get(slot.id);
    const blocked = blockedBySlot.get(slot.id);
    const past = isSlotInPast(dateStr, slot.hour);

    let status = 'available';
    let detail = 'Open bay';

    if (active) {
      status = 'booked';
      detail = active.status === 'in_bay' ? 'Vehicle currently in bay' : 'Reserved by customer';
    } else if (blocked) {
      status = 'blocked';
      detail = String(blocked.reason || 'Blocked by garage');
    } else if (past) {
      status = 'past';
      detail = 'Time passed';
    }

    return {
      ...slot,
      status,
      detail,
    };
  });

  const availableCount = slots.filter((s) => s.status === 'available').length;
  const bookedCount = slots.filter((s) => s.status === 'booked').length;
  const blockedCount = slots.filter((s) => s.status === 'blocked').length;

  return {
    date: dateStr,
    slots,
    availableCount,
    bookedCount,
    blockedCount,
    totalSlots: slots.length,
  };
}

async function getMultiDaySummary(days) {
  const dates = Array.from({ length: days }, (_, i) => getLocalDateString(i));
  const firstDate = dates[0];
  const lastDate = dates[dates.length - 1];

  const [bookingsRes, blockedRes] = await Promise.all([
    db.execute({
      sql: `SELECT date, time_slot FROM bookings
            WHERE date >= ? AND date <= ? AND status != 'cancelled'`,
      args: [firstDate, lastDate],
    }),
    db.execute({
      sql: `SELECT date, time_slot FROM blocked_slots
            WHERE date >= ? AND date <= ?`,
      args: [firstDate, lastDate],
    }),
  ]);

  const bookedSetByDate = new Map();
  for (const row of bookingsRes.rows) {
    const d = String(row.date);
    if (!bookedSetByDate.has(d)) bookedSetByDate.set(d, new Set());
    bookedSetByDate.get(d).add(String(row.time_slot));
  }

  const blockedSetByDate = new Map();
  for (const row of blockedRes.rows) {
    const d = String(row.date);
    if (!blockedSetByDate.has(d)) blockedSetByDate.set(d, new Set());
    blockedSetByDate.get(d).add(String(row.time_slot));
  }

  return dates.map((dateStr) => {
    const bookedSet = bookedSetByDate.get(dateStr) ?? new Set();
    const blockedSet = blockedSetByDate.get(dateStr) ?? new Set();

    let availableCount = 0;
    let bookedCount = 0;
    let blockedCount = 0;

    for (const slot of TIME_SLOTS) {
      if (bookedSet.has(slot.id)) {
        bookedCount++;
      } else if (blockedSet.has(slot.id)) {
        blockedCount++;
      } else if (!isSlotInPast(dateStr, slot.hour)) {
        availableCount++;
      }
    }

    return {
      date: dateStr,
      availableCount,
      bookedCount,
      blockedCount,
      totalSlots: TIME_SLOTS.length,
    };
  });
}

function generateBookingId() {
  const num = crypto.randomInt(1000, 9999);
  return `CW-${num}`;
}

function mapBookingRow(row) {
  const timeSlot = String(row.time_slot);
  const slotObj = TIME_SLOTS.find((s) => s.id === timeSlot);
  return {
    id: String(row.id),
    date: String(row.date),
    timeSlot,
    timeLabel: slotObj ? `${slotObj.label} – ${slotObj.endLabel}` : timeSlot,
    packageId: String(row.package_id),
    packageName: String(row.package_name),
    price: Number(row.price),
    durationMin: Number(row.duration_min),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email || ''),
    vehicleModel: String(row.vehicle_model),
    vehicleType: String(row.vehicle_type),
    licensePlate: String(row.license_plate),
    notes: String(row.notes || ''),
    status: String(row.status),
    createdAt: String(row.created_at),
  };
}

// Health check for Render / uptime monitors
app.get('/healthz', async (_req, res) => {
  try {
    await db.execute('SELECT 1');
    res.json({ ok: true, database: isRemoteTurso ? 'turso' : 'sqlite-local' });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err?.message || err) });
  }
});

// SSE endpoint for real-time updates
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', serverDate: getLocalDateString(0) })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keep-alive\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Public catalog & config
app.get('/api/config', (_req, res) => {
  res.json({
    packages: WASH_PACKAGES,
    vehicleTypes: VEHICLE_TYPES,
    timeSlots: TIME_SLOTS,
    today: getLocalDateString(0),
  });
});

// Available slots for a specific date
app.get('/api/slots', async (req, res, next) => {
  try {
    const dateStr = String(req.query.date || getLocalDateString(0));
    if (!isValidDateStr(dateStr)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    }
    return res.json(await getSlotStatusForDate(dateStr));
  } catch (err) {
    return next(err);
  }
});

// Multi-day availability summary for calendar strip
app.get('/api/slots/summary', async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days || 14), 1), 30);
    const summary = await getMultiDaySummary(days);
    return res.json({ today: getLocalDateString(0), days: summary });
  } catch (err) {
    return next(err);
  }
});

// Create a booking with atomic database-level slot lock
app.post('/api/bookings', async (req, res) => {
  const {
    date,
    timeSlot,
    packageId,
    customerName,
    customerPhone,
    customerEmail = '',
    vehicleModel,
    vehicleType,
    licensePlate,
    notes = '',
  } = req.body ?? {};

  if (!date || !isValidDateStr(String(date))) {
    return res.status(400).json({ error: 'Please select a valid appointment date.' });
  }
  const todayStr = getLocalDateString(0);
  const maxDateStr = getLocalDateString(30);
  if (date < todayStr) {
    return res.status(400).json({ error: 'Cannot book an appointment in the past.' });
  }
  if (date > maxDateStr) {
    return res.status(400).json({ error: 'Bookings are open up to 30 days in advance.' });
  }

  const slotObj = TIME_SLOTS.find((s) => s.id === timeSlot);
  if (!slotObj || !VALID_SLOT_IDS.has(timeSlot)) {
    return res.status(400).json({ error: 'Please select a valid time slot.' });
  }
  if (isSlotInPast(date, slotObj.hour)) {
    return res.status(400).json({ error: 'That time slot has already passed for today.' });
  }

  const pkg = WASH_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    return res.status(400).json({ error: 'Please select a valid wash package.' });
  }

  const cleanName = String(customerName || '').trim();
  const cleanPhone = String(customerPhone || '').trim();
  const cleanModel = String(vehicleModel || '').trim();
  const cleanPlate = String(licensePlate || '').trim().toUpperCase();
  const cleanType = VEHICLE_TYPES.includes(vehicleType) ? vehicleType : 'Sedan';

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (cleanPhone.length < 6) {
    return res.status(400).json({ error: 'Please enter a valid contact phone number.' });
  }
  if (cleanModel.length < 2) {
    return res.status(400).json({ error: 'Please enter your vehicle make and model.' });
  }
  if (cleanPlate.length < 2) {
    return res.status(400).json({ error: 'Please enter your license plate number.' });
  }

  const tx = await db.transaction('write');
  try {
    const blockedRes = await tx.execute({
      sql: 'SELECT reason FROM blocked_slots WHERE date = ? AND time_slot = ?',
      args: [date, timeSlot],
    });

    if (blockedRes.rows.length > 0) {
      await tx.rollback();
      return res.status(409).json({
        error: `This slot is currently blocked (${blockedRes.rows[0].reason}). Please choose another slot.`,
      });
    }

    let bookingId = generateBookingId();
    while (true) {
      const exists = await tx.execute({
        sql: 'SELECT 1 FROM bookings WHERE id = ?',
        args: [bookingId],
      });
      if (exists.rows.length === 0) break;
      bookingId = generateBookingId();
    }

    const createdAt = new Date().toISOString();

    await tx.execute({
      sql: `INSERT INTO bookings (
        id, date, time_slot, package_id, package_name, price, duration_min,
        customer_name, customer_phone, customer_email, vehicle_model, vehicle_type,
        license_plate, notes, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
      args: [
        bookingId,
        date,
        timeSlot,
        pkg.id,
        pkg.name,
        pkg.price,
        pkg.durationMin,
        cleanName,
        cleanPhone,
        String(customerEmail || '').trim(),
        cleanModel,
        cleanType,
        cleanPlate,
        String(notes || '').trim(),
        createdAt,
      ],
    });

    const createdRes = await tx.execute({
      sql: 'SELECT * FROM bookings WHERE id = ?',
      args: [bookingId],
    });
    await tx.commit();

    broadcastSlotUpdate({ type: 'slots_updated', date, timeSlot, action: 'booked' });
    return res.status(201).json({ booking: mapBookingRow(createdRes.rows[0]) });
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      // ignore if already rolled back/closed
    }

    if (isUniqueConstraintError(err)) {
      return res.status(409).json({
        error: 'This time slot was just booked by another customer. Please choose another available slot.',
      });
    }

    console.error('Booking error:', err);
    return res.status(500).json({ error: 'Failed to create booking. Please try again.' });
  } finally {
    tx.close();
  }
});

// Lookup customer bookings by Booking ID, phone, or license plate
app.get('/api/bookings/lookup', async (req, res, next) => {
  try {
    const query = String(req.query.query || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Enter a Booking ID, phone number, or license plate.' });
    }

    const normalizedUpper = query.toUpperCase();
    const digitsOnly = query.replace(/\D/g, '');

    const rowsRes = await db.execute({
      sql: `SELECT * FROM bookings
            WHERE UPPER(id) = ?
               OR UPPER(license_plate) = ?
               OR LOWER(customer_phone) LIKE ?
            ORDER BY date DESC, time_slot DESC
            LIMIT 20`,
      args: [normalizedUpper, normalizedUpper, `%${query.toLowerCase()}%`],
    });

    let finalRows = rowsRes.rows;
    if (finalRows.length === 0 && digitsOnly.length >= 4) {
      const allRes = await db.execute(
        'SELECT * FROM bookings ORDER BY date DESC, time_slot DESC LIMIT 200'
      );
      finalRows = allRes.rows.filter((r) =>
        String(r.customer_phone).replace(/\D/g, '').includes(digitsOnly)
      );
    }

    return res.json({ bookings: finalRows.map(mapBookingRow) });
  } catch (err) {
    return next(err);
  }
});

// Customer or owner cancels a booking (releases slot immediately)
app.patch('/api/bookings/:id/cancel', async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim().toUpperCase();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM bookings WHERE UPPER(id) = ?',
      args: [id],
    });
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const existing = existingRes.rows[0];
    if (existing.status === 'cancelled') {
      return res.json({ booking: mapBookingRow(existing) });
    }

    await db.execute({
      sql: `UPDATE bookings SET status = 'cancelled' WHERE id = ?`,
      args: [existing.id],
    });

    const updatedRes = await db.execute({
      sql: 'SELECT * FROM bookings WHERE id = ?',
      args: [existing.id],
    });

    broadcastSlotUpdate({
      type: 'slots_updated',
      date: String(existing.date),
      timeSlot: String(existing.time_slot),
      action: 'cancelled',
    });

    return res.json({ booking: mapBookingRow(updatedRes.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// Garage Owner Console: list bookings (optionally filtered by date)
app.get('/api/admin/bookings', async (req, res, next) => {
  try {
    const date = req.query.date ? String(req.query.date) : null;
    if (date && !isValidDateStr(date)) {
      return res.status(400).json({ error: 'Invalid date.' });
    }

    const bookingsRes = date
      ? await db.execute({
          sql: 'SELECT * FROM bookings WHERE date = ? ORDER BY time_slot ASC',
          args: [date],
        })
      : await db.execute(
          'SELECT * FROM bookings ORDER BY date ASC, time_slot ASC LIMIT 200'
        );

    const statsDate = date || getLocalDateString(0);
    const [daySlots, dayBookingsRes] = await Promise.all([
      getSlotStatusForDate(statsDate),
      db.execute({
        sql: `SELECT status, price FROM bookings WHERE date = ?`,
        args: [statsDate],
      }),
    ]);

    const revenueEstimate = dayBookingsRes.rows
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + Number(b.price), 0);

    return res.json({
      bookings: bookingsRes.rows.map(mapBookingRow),
      daySummary: {
        date: statsDate,
        availableSlots: daySlots.availableCount,
        bookedSlots: daySlots.bookedCount,
        blockedSlots: daySlots.blockedCount,
        totalSlots: daySlots.totalSlots,
        revenueEstimate,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Garage Owner Console: update booking status
app.patch('/api/admin/bookings/:id/status', async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim().toUpperCase();
    const nextStatus = String(req.body?.status || '');
    const allowed = new Set(['confirmed', 'in_bay', 'completed', 'cancelled']);
    if (!allowed.has(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const existingRes = await db.execute({
      sql: 'SELECT * FROM bookings WHERE UPPER(id) = ?',
      args: [id],
    });
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const existing = existingRes.rows[0];

    try {
      await db.execute({
        sql: 'UPDATE bookings SET status = ? WHERE id = ?',
        args: [nextStatus, existing.id],
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return res.status(409).json({
          error: 'Cannot reactivate this booking because another active booking now holds this slot.',
        });
      }
      throw err;
    }

    const updatedRes = await db.execute({
      sql: 'SELECT * FROM bookings WHERE id = ?',
      args: [existing.id],
    });

    broadcastSlotUpdate({
      type: 'slots_updated',
      date: String(existing.date),
      timeSlot: String(existing.time_slot),
      action: nextStatus,
    });

    return res.json({ booking: mapBookingRow(updatedRes.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// Garage Owner Console: block or unblock a slot for maintenance / walk-ins
app.post('/api/admin/blocked-slots', async (req, res, next) => {
  try {
    const { date, timeSlot, blocked, reason = 'Bay maintenance' } = req.body ?? {};
    if (!date || !isValidDateStr(String(date))) {
      return res.status(400).json({ error: 'Invalid date.' });
    }
    if (!VALID_SLOT_IDS.has(timeSlot)) {
      return res.status(400).json({ error: 'Invalid time slot.' });
    }

    if (blocked) {
      const activeRes = await db.execute({
        sql: `SELECT id FROM bookings WHERE date = ? AND time_slot = ? AND status != 'cancelled'`,
        args: [date, timeSlot],
      });

      if (activeRes.rows.length > 0) {
        return res.status(409).json({
          error: `Slot has active booking ${activeRes.rows[0].id}. Cancel it before blocking this slot.`,
        });
      }

      await db.execute({
        sql: `INSERT INTO blocked_slots (date, time_slot, reason, created_at)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(date, time_slot) DO UPDATE SET reason = excluded.reason`,
        args: [date, timeSlot, String(reason || 'Bay maintenance').trim(), new Date().toISOString()],
      });
    } else {
      await db.execute({
        sql: 'DELETE FROM blocked_slots WHERE date = ? AND time_slot = ?',
        args: [date, timeSlot],
      });
    }

    broadcastSlotUpdate({
      type: 'slots_updated',
      date,
      timeSlot,
      action: blocked ? 'blocked' : 'unblocked',
    });

    return res.json(await getSlotStatusForDate(date));
  } catch (err) {
    return next(err);
  }
});

// Serve production frontend bundle if built
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Generic API error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(
        `ApexBay Garage API running on http://127.0.0.1:${PORT} (DB: ${
          isRemoteTurso ? 'Turso Cloud' : 'Local SQLite'
        })`
      );
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
