import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

// Prisma 7 moved CLI connection config out of schema.prisma into this file.
// (.env is no longer auto-loaded by the CLI, hence the dotenv import above.)
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx ./prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
})
