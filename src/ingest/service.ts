import { prisma } from '../lib/prisma';
import { fetchAirQuality, fetchWeather } from './fetcher';
import { logger } from '../config/logger';
import { CityConfig } from '../config/cities';

export async function ingestData(cities: CityConfig[]) {
  logger.info('Starting ingestion cycle...');

  // Process cities in parallel for better performance
  await Promise.all(cities.map(city => ingestCityData(city)));

  logger.info('Ingestion cycle completed.');
}

async function ingestCityData(city: CityConfig) {
  // 1. Air Quality
  const airData = await fetchAirQuality(city);
  
  // 1.2 Minor Validation (filter out NaN values)
  const validAirData = airData.filter(item => {
    if (isNaN(item.value)) {
      logger.warn(`Skipping NaN value for ${item.parameter} in ${city.name}`);
      return false;
    }
    return true;
  });

  // Batch insert for air quality
  if (validAirData.length > 0) {
    try {
      await prisma.rawAirQuality.createMany({
        data: validAirData.map(item => ({
          city: item.city,
          station: item.station,
          parameter: item.parameter,
          value: item.value,
          unit: item.unit,
          timestamp: new Date(item.timestamp),
        })),
        skipDuplicates: true, // Backdoor: handles re-runs gracefully
      });
      logger.info(`Inserted ${validAirData.length} air quality records for ${city.name}`);
    } catch (err) {
      logger.error(`Failed to save air quality data for ${city.name}: ${err}`);
    }
  }

  // 2. Weather
  const weatherData = await fetchWeather(city);
  
  // Validation
  const validWeatherData = weatherData.filter(item => {
    if (isNaN(item.value)) {
      logger.warn(`Skipping NaN value for ${item.metric} in ${city.name}`);
      return false;
    }
    return true;
  });

  // Batch insert for weather
  if (validWeatherData.length > 0) {
    try {
      await prisma.rawWeather.createMany({
        data: validWeatherData.map(item => ({
          city: item.city,
          metric: item.metric,
          value: item.value,
          unit: item.unit,
          timestamp: new Date(item.timestamp),
        })),
        skipDuplicates: true,
      });
      logger.info(`Inserted ${validWeatherData.length} weather records for ${city.name}`);
    } catch (err) {
      logger.error(`Failed to save weather data for ${city.name}: ${err}`);
    }
  }
}
