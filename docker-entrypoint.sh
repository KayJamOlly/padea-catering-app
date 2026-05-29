#!/bin/sh
set -e

echo "==> Applying database migrations..."
npx prisma migrate deploy

echo "==> Seeding database (idempotent upserts)..."
npx prisma db seed || echo "Seed step skipped/failed (continuing)."

echo "==> Starting Padea Operations server..."
exec "$@"
