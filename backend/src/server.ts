import { createServer } from 'node:http';
import { env } from './config/env';
import { createApp } from './app';
import { checkDatabase, closeDatabase } from './db/client';
import { logger } from './lib/logger';
import { startJobs } from './jobs';
import { initSockets } from './sockets';

async function main(): Promise<void> {
  await checkDatabase();

  const app = createApp();
  const server = createServer(app);
  const io = initSockets(server);
  const stopJobs = startJobs();

  server.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, api: `${env.PUBLIC_API_URL}${env.API_BASE_PATH}` },
      'Jeep PS Tracker API is listening',
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down');
    stopJobs();
    io.close();
    server.close();
    await closeDatabase().catch((error) => logger.error({ err: error }, 'DB close failed'));
    setTimeout(() => process.exit(0), 250).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
  });
}

main().catch((error) => {
  logger.error({ err: error }, 'Failed to start server');
  process.exit(1);
});
