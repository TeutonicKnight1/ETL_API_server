export interface CityConfig {
  name: string;
  lat: number;
  lon: number;
  country: string;
}

export const CITIES: CityConfig[] = [
  { name: 'London', lat: 51.5074, lon: -0.1278, country: 'GB' },
  // { name: 'New York', lat: 40.7128, lon: -74.0060, country: 'US' },
  // { name: 'Tokyo', lat: 35.6762, lon: 139.6503, country: 'JP' },
  { name: 'Moscow', lat: 55.7558, lon: 37.6173, country: 'RU' },
];
