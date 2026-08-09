import { PrismaClient } from '@prisma/client';

// Single shared Prisma client instance for the whole application.
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
