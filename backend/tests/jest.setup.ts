import path from 'path';
import dotenv from 'dotenv';

// Point Prisma/Express config at the dedicated test database (not the dev/seed database)
// before any application module (which instantiates a PrismaClient at import time) loads.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

process.env.NODE_ENV = 'test';
process.env.TZ = process.env.TZ || 'UTC';
