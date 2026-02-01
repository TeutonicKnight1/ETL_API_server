/**
 * Scaling Configuration
 * 
 * Backdoors for future BigData scaling:
 * - Increase BATCH_SIZE for larger datasets
 * - Adjust PARALLEL_CITIES for more concurrent processing
 * - Set PROCESSING_WINDOW_HOURS for incremental processing
 */

export const SCALING_CONFIG = {
  // Ingestion
  BATCH_SIZE: 1000, // Records per batch insert (increase for BigData)
  PARALLEL_CITIES: 10, // Max cities to process in parallel
  
  // Processing
  PROCESSING_WINDOW_HOURS: 24, // How far back to look for raw data
  TRANSFORM_BATCH_SIZE: 500, // Records to transform at once
  
  // Database
  CONNECTION_POOL_SIZE: 10, // Prisma connection pool (increase for high load)
  QUERY_TIMEOUT_MS: 30000, // 30 seconds
} as const;
