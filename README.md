# ApexBay Garage — Car Wash Appointment Booking System

Car wash slot-booking web app built with React, TypeScript, Vite, Tailwind CSS, Express, and libSQL (Turso / local SQLite).

## Key Features
- **Exclusive Slot Locking**: Database-level unique constraint (`idx_active_booking_slot`) ensures two users can never book the same date & time slot.
- **Real-Time Availability Sync**: Server-Sent Events (`/api/events`) update open/booked slots across all connected browsers instantly.
- **My Bookings Lookup**: Customers can find bookings by ID, phone number, or license plate and cancel to free the slot.
- **Garage Owner Console**: Manage daily wash bay statuses (`Confirm`, `Start Wash`, `Complete`, `Cancel`) and block/unblock slots for maintenance.

## Local Development
```bash
npm install
npm run dev
```
- Frontend: `http://localhost:5173`
- API: `http://127.0.0.1:3001`
- Uses local SQLite file `server/data/garage.db` automatically when `TURSO_DATABASE_URL` is unset.

## Free Cloud Hosting (Render + Turso)
1. **Create a free Turso database** at [turso.tech](https://turso.tech) and copy:
   - `TURSO_DATABASE_URL` (`libsql://...`)
   - `TURSO_AUTH_TOKEN`
2. **Push this project to GitHub**.
3. **Deploy on Render** at [render.com](https://render.com):
   - Click **New -> Blueprint** (or **New -> Web Service**) and select your GitHub repository.
   - Render detects `render.yaml` automatically (`npm install && npm run build` -> `node server/index.mjs`).
   - Paste `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` when prompted (and adjust `GARAGE_TIMEZONE` if needed, e.g. `Asia/Kolkata` or `America/New_York`).
