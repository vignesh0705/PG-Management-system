import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { ensureEnvAdminUser } from './controllers/authController.js';

const startServer = async () => {
  try {
    await connectDB(env.MONGO_URI);
    console.log('Connected to MongoDB');

    await ensureEnvAdminUser();
    console.log(`Admin account synced (${env.ADMIN_EMAIL})`);

    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`PG Management server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
