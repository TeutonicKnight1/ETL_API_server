import axios from 'axios';
import { logger } from '../config/logger';
import { AirQualityData, WeatherData } from '../types/api';
import { CityConfig } from '../config/cities';


const OPENAQ_API_URL = process.env.OPENAQ_BASE_API_URL!;
const OPEN_METEO_API_URL = process.env.OPEN_METEO_BASE_API_URL!;
const API_KEY = process.env.X_API_KEY!;

export async function fetchAirQuality(city: CityConfig): Promise<AirQualityData[]> {
  try {
    logger.info(`Fetching air quality for ${city.name}...`);
    
    // Step 1: Find locations near the city coordinates
    const locationsResponse = await axios.get(`${OPENAQ_API_URL}/v3/locations`, {
      headers: {
        'X-API-Key': API_KEY,
      },
      params: {
        coordinates: `${city.lat},${city.lon}`,
        radius: 10000, // 10km radius
        limit: 100,
      },
    });

    const locations = locationsResponse.data.results;
    if (!locations || locations.length === 0) {
      logger.warn(`No air quality locations found near ${city.name}`);
      return [];
    }

    logger.info(`Found ${locations.length} locations near ${city.name}`);

    // Step 2: Fetch latest measurements from each location
    const allMeasurements: AirQualityData[] = [];
    
    for (const location of locations) {
      try {
        const latestResponse = await axios.get(`${OPENAQ_API_URL}/v3/locations/${location.id}/latest`, {
          headers: {
            'X-API-Key': API_KEY,
          },
        });

        const measurements = latestResponse.data.results;
        if (!measurements || measurements.length === 0) {
          continue;
        }

        // Map measurements to our data structure
        for (const measurement of measurements) {
          allMeasurements.push({
            city: city.name,
            station: location.name || 'Unknown',
            parameter: measurement.parameter.name,
            value: measurement.value,
            unit: measurement.unit,
            timestamp: new Date(measurement.datetime).toISOString(),
          });
        }
      } catch (error) {
        logger.warn(`Failed to fetch measurements for location ${location.id}: ${error}`);
      }
    }

    logger.info(`Fetched ${allMeasurements.length} measurements for ${city.name}`);
    return allMeasurements;

  } catch (error) {
    logger.error(`Error fetching air quality for ${city.name}: ${error}`);
    return [];
  }
}

export async function fetchWeather(city: CityConfig): Promise<WeatherData[]> {
  try {
    logger.info(`Fetching weather for ${city.name}...`);
    const response = await axios.get(`${OPEN_METEO_API_URL}/forecast?`, {
      params: {
        latitude: city.lat,
        longitude: city.lon,
        hourly: 'temperature_2m,precipitation,relativehumidity_2m',
        current_weather: true,
      },
    });

    const hourly = response.data.hourly;
    if (!hourly) {
      logger.warn(`No weather data found for ${city.name}`);
      return [];
    }

    const times = hourly.time;
    const temps = hourly.temperature_2m;
    const precip = hourly.precipitation;
    const humidity = hourly.relativehumidity_2m;

    const data: WeatherData[] = [];

    for (let i = 0; i < times.length; i++) {
      const timestamp = new Date(times[i]).toISOString();
      
      data.push({
        city: city.name,
        metric: 'temperature_2m',
        value: temps[i],
        unit: 'celsius',
        timestamp: timestamp,
      });
      data.push({
        city: city.name,
        metric: 'precipitation',
        value: precip[i],
        unit: 'mm',
        timestamp: timestamp,
      });
       data.push({
        city: city.name,
        metric: 'relativehumidity_2m',
        value: humidity[i],
        unit: '%',
        timestamp: timestamp,
      });
    }
    return data;

  } catch (error) {
    logger.error(`Error fetching weather for ${city.name}: ${error}`);
    return [];
  }
}
