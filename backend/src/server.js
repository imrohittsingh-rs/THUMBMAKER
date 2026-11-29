import app from './app.js';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';

async function start() {
  const database = await connectDatabase();
  const server = app.listen(config.port, () => {
    console.log(`ThumbMaker API listening on http://localhost:${config.port}`);
    console.log(`MongoDB connected to ${database.name}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Unable to start the ThumbMaker API:', error.message);
  process.exit(1);
});
