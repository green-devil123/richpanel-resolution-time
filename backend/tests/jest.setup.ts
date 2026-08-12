import path from 'path';
import dotenv from 'dotenv';

// Point the Express/TypeORM config at the dedicated test database (not the dev/seed database)
// before any application module (which reads `DATABASE_URL` to build the shared DataSource at
// import time) loads.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

process.env.NODE_ENV = 'test';
process.env.TZ = process.env.TZ || 'UTC';
