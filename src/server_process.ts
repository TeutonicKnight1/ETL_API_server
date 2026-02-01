import schedule from 'node-schedule';
import { processAirQuality, processWeather } from './process/transformer';
import { runAggregates } from './process/aggregator';
import { logger } from './config/logger';

async function runProcessing() {
  logger.info('Starting Processing Job...');
  await processAirQuality();
  await processWeather();
  await runAggregates();
  logger.info('Processing Job Completed.');
}

logger.info('ETL Server 2 (Process) starting...');

// Schedule: Run every hour at minute 30
schedule.scheduleJob('30 * * * *', async () => {
    logger.info('Triggering scheduled processing...');
    await runProcessing();
});

// Run once on startup
runProcessing().catch(err => logger.error(`Startup processing failed: ${err}`));

process.on('SIGINT', () => {
  logger.info('ETL Server 2 stopping...');
  process.exit(0);
});
