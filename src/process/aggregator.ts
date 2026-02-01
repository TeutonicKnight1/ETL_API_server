import {prisma} from '../lib/prisma';
import { logger } from '../config/logger';

export async function runAggregates() {
    logger.info('Running Aggregations...');
    
    try {
        // Air Quality Daily Aggregation
        await prisma.$executeRaw`
            INSERT INTO agg_air_quality_daily ("cityId", "date", "avgValue", "minValue", "maxValue", "count")
            SELECT 
                "cityId", 
                DATE("timestamp") as "date", 
                AVG("value") as "avgValue", 
                MIN("value") as "minValue", 
                MAX("value") as "maxValue", 
                COUNT(*) as "count"
            FROM fact_air_quality
            GROUP BY "cityId", DATE("timestamp")
            ON CONFLICT ("cityId", "date") DO UPDATE SET
                "avgValue" = EXCLUDED."avgValue",
                "minValue" = EXCLUDED."minValue",
                "maxValue" = EXCLUDED."maxValue",
                "count" = EXCLUDED."count";
        `;
        logger.info('Air Quality Aggregates updated.');

        // Weather Daily Aggregation
        await prisma.$executeRaw`
             INSERT INTO agg_weather_daily ("cityId", "date", "avgTemp", "maxTemp", "minTemp", "precipitation")
             SELECT
                "cityId",
                DATE("timestamp") as "date",
                AVG(CASE WHEN m.name = 'temperature_2m' THEN f.value END) as "avgTemp",
                MAX(CASE WHEN m.name = 'temperature_2m' THEN f.value END) as "maxTemp",
                MIN(CASE WHEN m.name = 'temperature_2m' THEN f.value END) as "minTemp",
                SUM(CASE WHEN m.name = 'precipitation' THEN f.value END) as "precipitation"
             FROM fact_weather f
             JOIN dim_metric m ON f."metricId" = m.id
             GROUP BY "cityId", DATE("timestamp")
             ON CONFLICT ("cityId", "date") DO UPDATE SET
                "avgTemp" = EXCLUDED."avgTemp",
                "maxTemp" = EXCLUDED."maxTemp",
                "minTemp" = EXCLUDED."minTemp",
                "precipitation" = EXCLUDED."precipitation";
        `;
        logger.info('Weather Aggregates updated.');

    } catch (e) {
        logger.error(`Error running aggregates: ${e}`);
    }
}
