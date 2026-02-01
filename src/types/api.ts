export interface AirQualityData {
  city: string;
  station?: string;
  parameter: string;
  value: number;
  unit: string;
  timestamp: string; // ISO string
}

export interface WeatherData {
  city: string;
  metric: string;
  value: number;
  unit: string;
  timestamp: string; // ISO string
}
