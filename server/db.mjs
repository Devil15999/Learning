import { createClient } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TIME_SLOTS, WASH_PACKAGES } from './constants.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');

// Load .env locally if present without overwriting host environment variables
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const localDbPath = path.join(dataDir, 'garage.db');
const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();
const hasTursoCredentials = Boolean(
  tursoUrl && (tursoAuthToken || !tursoUrl.includes('.turso.io'))
);

if (tursoUrl && !hasTursoCredentials) {
  console.warn(
    'TURSO_DATABASE_URL is set without TURSO_AUTH_TOKEN; falling back to local SQLite until token is provided.'
  );
}

export const isRemoteTurso = hasTursoCredentials;

export const db = createClient(
  hasTursoCredentials
    ? {
        url: tursoUrl,
        authToken: tursoAuthToken,
      }
    : {
        url: `file:${localDbPath}`,
      }
);

function getNowInGarageZone() {
  const tz = process.env.GARAGE_TIMEZONE?.trim();
  const now = new Date();
  if (!tz) {
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
    };
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    year: Number(lookup.year),
    month: Number(lookup.month),
    day: Number(lookup.day),
    hour: Number(lookup.hour) % 24,
  };
}

export function getLocalDateString(offsetDays = 0) {
  const { year, month, day } = getNowInGarageZone();
  const d = new Date(Date.UTC(year, month - 1, day + offsetDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dayNum = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dayNum}`;
}

export function isSlotInPast(dateStr, slotHour) {
  const todayStr = getLocalDateString(0);
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;
  const { hour } = getNowInGarageZone();
  return slotHour <= hour;
}

export async function initDb() {
  if (!isRemoteTurso) {
    await db.execute('PRAGMA journal_mode = WAL');
    await db.execute('PRAGMA busy_timeout = 5000');
  }

  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      package_id TEXT NOT NULL,
      package_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      duration_min INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      vehicle_model TEXT NOT NULL,
      vehicle_type TEXT NOT NULL,
      license_plate TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_active_booking_slot
      ON bookings(date, time_slot)
      WHERE status != 'cancelled';

    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
    CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(customer_phone);

    CREATE TABLE IF NOT EXISTS blocked_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT 'Bay maintenance',
      created_at TEXT NOT NULL,
      UNIQUE(date, time_slot)
    );
  `);

  await seedInitialDemoBookings();
}

async function seedInitialDemoBookings() {
  const countRes = await db.execute('SELECT COUNT(*) as cnt FROM bookings');
  const count = Number(countRes.rows[0]?.cnt ?? 0);
  if (count > 0) return;

  const todayStr = getLocalDateString(0);
  const tomorrowStr = getLocalDateString(1);
  const { hour: nowHour } = getNowInGarageZone();

  const todayFutureSlot = TIME_SLOTS.find((s) => s.hour > nowHour + 1);
  const seedDate = todayFutureSlot ? todayStr : tomorrowStr;
  const firstSlot = todayFutureSlot ? todayFutureSlot.id : '10:00';
  const secondSlot = TIME_SLOTS.find((s) => s.id > firstSlot)?.id ?? '14:00';

  const pkg1 = WASH_PACKAGES[1];
  const pkg2 = WASH_PACKAGES[2];
  const nowIso = new Date().toISOString();

  const insertSql = `
    INSERT INTO bookings (
      id, date, time_slot, package_id, package_name, price, duration_min,
      customer_name, customer_phone, customer_email, vehicle_model, vehicle_type,
      license_plate, notes, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
  `;

  await db.execute({
    sql: insertSql,
    args: [
      'CW-1042',
      seedDate,
      firstSlot,
      pkg1.id,
      pkg1.name,
      pkg1.price,
      pkg1.durationMin,
      'Aarav Mehta',
      '+91 98201 44510',
      'aarav@example.com',
      '2024 Tata Nexon EV',
      'EV',
      'MH-02-EV-8842',
      'Please use touchless wheel brush.',
      nowIso,
    ],
  });

  await db.execute({
    sql: insertSql,
    args: [
      'CW-1043',
      tomorrowStr,
      secondSlot,
      pkg2.id,
      pkg2.name,
      pkg2.price,
      pkg2.durationMin,
      'Maya Nair',
      '+91 98450 77231',
      'maya.nair@example.com',
      '2023 Hyundai Creta',
      'SUV / Crossover',
      'KA-01-MX-2109',
      'Pet hair in rear seats.',
      nowIso,
    ],
  });
}
