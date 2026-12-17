import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { assertRequiredConfig, env } from './config/env.js';

async function start() {
  assertRequiredConfig();
  await connectDB();
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Snap & Study API running on port ${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
