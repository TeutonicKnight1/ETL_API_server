import {prisma} from '../lib/prisma';
import { logger } from '../config/logger';
import { validateAirQuality, validateWeather } from './validator';
import { SCALING_CONFIG } from '../config/scaling';

// Backdoor: In-memory cache for dimensions (scales to millions of records)
const dimensionCache = {
  cities: new Map<string, number>(),
  stations: new Map<string, number>(),
  metrics: new Map<string, number>(),
};

async function loadDimensionCache() {
  logger.info('Loading dimension cache...');
  
  const cities = await prisma.dimCity.findMany();
  cities.forEach(c => dimensionCache.cities.set(c.name, c.id));
  
  const stations = await prisma.dimStation.findMany();
  stations.forEach(s => dimensionCache.stations.set(s.name, s.id));
  
  const metrics = await prisma.dimMetric.findMany();
  metrics.forEach(m => dimensionCache.metrics.set(m.name, m.id));
  
  logger.info(`Cache loaded: ${cities.length} cities, ${stations.length} stations, ${metrics.length} metrics`);
}

async function getOrCreateCity(name: string, country: string = 'Unknown'): Promise<number> {
  if (dimensionCache.cities.has(name)) {
    return dimensionCache.cities.get(name)!;
  }
  
  const city = await prisma.dimCity.create({ data: { name, country } });
  dimensionCache.cities.set(name, city.id);
  return city.id;
}

async function getOrCreateStation(name: string, cityId: number): Promise<number> {
  if (dimensionCache.stations.has(name)) {
    return dimensionCache.stations.get(name)!;
  }
  
  const station = await prisma.dimStation.create({ data: { name, cityId } });
  dimensionCache.stations.set(name, station.id);
  return station.id;
}

async function getOrCreateMetric(name: string, unit: string): Promise<number> {
  if (dimensionCache.metrics.has(name)) {
    return dimensionCache.metrics.get(name)!;
  }
  
  const metric = await prisma.dimMetric.create({ data: { name, unit } });
  dimensionCache.metrics.set(name, metric.id);
  return metric.id;
}

export async function processAirQuality() {
  logger.info('Processing Air Quality...');
  
  await loadDimensionCache();
  
  const windowStart = new Date();
  windowStart.setHours(windowStart.getHours() - SCALING_CONFIG.PROCESSING_WINDOW_HOURS);

  const rawData = await prisma.rawAirQuality.findMany({
    where: { timestamp: { gte: windowStart } },
    take: SCALING_CONFIG.TRANSFORM_BATCH_SIZE, // Backdoor: limit for pagination
  });

  logger.info(`Found ${rawData.length} raw air quality records.`);

  const factsToInsert = [];

  for (const raw of rawData) {
    if (!validateAirQuality(raw)) continue;

    const cityId = await getOrCreateCity(raw.city);
    const stationId = raw.station ? await getOrCreateStation(raw.station, cityId) : null;
    const metricId = await getOrCreateMetric(raw.parameter, raw.unit);

    factsToInsert.push({
      cityId,
      stationId,
      metricId,
      timestamp: raw.timestamp,
      value: raw.value,
    });
  }

  // Batch insert facts
  if (factsToInsert.length > 0) {
    try {
      await prisma.factAirQuality.createMany({
        data: factsToInsert,
        skipDuplicates: true,
      });
      logger.info(`Inserted ${factsToInsert.length} air quality facts`);
    } catch (e: any) {
      logger.error(`Error batch inserting facts: ${e.message}`);
    }
  }
}

export async function processWeather() {
  logger.info('Processing Weather...');
  
  await loadDimensionCache();
  
  const windowStart = new Date();
  windowStart.setHours(windowStart.getHours() - SCALING_CONFIG.PROCESSING_WINDOW_HOURS);

  const rawData = await prisma.rawWeather.findMany({
    where: { timestamp: { gte: windowStart } },
    take: SCALING_CONFIG.TRANSFORM_BATCH_SIZE,
  });

  logger.info(`Found ${rawData.length} raw weather records.`);

  const factsToInsert = [];

  for (const raw of rawData) {
    if (!validateWeather(raw)) continue;

    const cityId = await getOrCreateCity(raw.city);
    const metricId = await getOrCreateMetric(raw.metric, raw.unit);

    factsToInsert.push({
      cityId,
      metricId,
      timestamp: raw.timestamp,
      value: raw.value,
    });
  }

  if (factsToInsert.length > 0) {
    try {
      await prisma.factAirQuality.createMany({
        data: factsToInsert,
        skipDuplicates: true,
      });
      logger.info(`Inserted ${factsToInsert.length} weather facts`);
    } catch (e: any) {
      logger.error(`Error batch inserting weather facts: ${e.message}`);
    }
  }
}
