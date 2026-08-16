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

  await dataSource.initialize();
  try {
    await dataSource.query(`CREATE SCHEMA IF NOT EXISTS "${options.schema}"`);
  } finally {
    await dataSource.destroy();
  }
}
