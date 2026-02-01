import { logger } from '../config/logger';
import { RawAirQuality, RawWeather } from '../generated/prisma/client';

export function validateAirQuality(record: RawAirQuality): boolean {
  // 2.2 Deep Validation
  if (record.value < 0 && record.parameter !== 'temperature') { // Example rule
    logger.warn(`Validation failed for AirQuality ID ${record.id}: Negative value for ${record.parameter}`);
    return false;
  }
  // Add more rules here
  return true;
}

export function validateWeather(record: RawWeather): boolean {
  // 2.2 Deep Validation
  if (record.metric === 'humidity' && (record.value < 0 || record.value > 100)) {
    logger.warn(`Validation failed for Weather ID ${record.id}: Humidity out of range`);
    return false;
  }
  return true;
}
