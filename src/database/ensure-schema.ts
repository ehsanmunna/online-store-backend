import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface DatabaseConnectionOptions {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl?: boolean;
}

export interface EnsureSchemaOptions extends DatabaseConnectionOptions {
  schema: string;
}

const logger = new Logger('ensureSchemaExists');
const MAX_CONNECT_ATTEMPTS = 5;
const RETRY_DELAY_MS = 3000;

async function connectWithRetry(options: DatabaseConnectionOptions): Promise<DataSource> {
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
      return dataSource;
    } catch (err) {
      if (attempt === MAX_CONNECT_ATTEMPTS) throw err;
      logger.warn(
        `Failed to connect to Postgres (attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}), retrying in ${RETRY_DELAY_MS}ms: ${(err as Error).message}`
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
  throw new Error('unreachable');
}

// TypeORM's `synchronize: true` assumes the target schema already exists and
// fails with "schema does not exist" otherwise - it does not create it.
export async function ensureSchemaExists(options: EnsureSchemaOptions): Promise<void> {
  const dataSource = await connectWithRetry(options);
  try {
    await dataSource.query(`CREATE SCHEMA IF NOT EXISTS "${options.schema}"`);
  } finally {
    await dataSource.destroy();
  }
}
