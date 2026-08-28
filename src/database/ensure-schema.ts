import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface EnsureSchemaOptions {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  schema: string;
  ssl?: boolean;
}

const logger = new Logger('ensureSchemaExists');
const MAX_CONNECT_ATTEMPTS = 5;
const RETRY_DELAY_MS = 3000;

// TypeORM's `synchronize: true` assumes the target schema already exists and
// fails with "schema does not exist" otherwise - it does not create it.
export async function ensureSchemaExists(options: EnsureSchemaOptions): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    host: options.host,
    port: options.port,
    username: options.username,
    password: options.password,
    database: options.database,
    ssl: options.ssl ? { rejectUnauthorized: false } : false
  });

  // Hosted Postgres (Render, Neon, Supabase, ...) can briefly refuse connections
  // right after provisioning or waking from idle, so retry before giving up.
  for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt++) {
    try {
      await dataSource.initialize();
      break;
    } catch (err) {
      if (attempt === MAX_CONNECT_ATTEMPTS) throw err;
      logger.warn(
        `Failed to connect to Postgres (attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}), retrying in ${RETRY_DELAY_MS}ms: ${(err as Error).message}`
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  try {
    await dataSource.query(`CREATE SCHEMA IF NOT EXISTS "${options.schema}"`);
  } finally {
    await dataSource.destroy();
  }
}
