import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import { backfillMissingDueDates, escalateOverdueComplaints } from './utils/sla.js';

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

connectDB()
  .then(async () => {
    try {
      const count = await backfillMissingDueDates();
      if (count) console.log(`Added SLA deadlines to ${count} existing complaints`);
    } catch (err) {
      console.error('Could not backfill existing SLA deadlines:', err.message);
    }
    const runEscalation = async (when) => {
      try {
        const count = await escalateOverdueComplaints();
        if (count) console.log(`Auto-escalated ${count} overdue complaint(s) (${when})`);
      } catch (err) {
        console.error(`SLA escalation failed (${when}):`, err.message);
      }
    };
    await runEscalation('startup');
    const server = app.listen(PORT, () => {
      console.log(`CivicDesk API listening on http://localhost:${PORT}`);
      setInterval(() => runEscalation('hourly'), 60 * 60 * 1000);
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. CivicDesk may already be running. Stop the existing server or set PORT to a free port before starting another copy.`);
      } else {
        console.error('Could not start CivicDesk API:', err.message);
      }
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
