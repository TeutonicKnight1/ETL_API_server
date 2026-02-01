import schedule from 'node-schedule';
import { ingestData } from './ingest/service';
import { logger } from './config/logger';
import { CITIES } from './config/cities';

logger.info('ETL Server 1 (Ingest) starting...');

// Schedule job to run every hour
schedule.scheduleJob('0 * * * *', async () => {
  logger.info('Triggering scheduled ingestion...');
  await ingestData(CITIES);
});

// Run once on startup for testing
ingestData(CITIES).catch(err => logger.error(`Startup ingestion failed: ${err}`));

// Keep process alive
process.on('SIGINT', () => {
  logger.info('ETL Server 1 stopping...');
  process.exit(0);
});
