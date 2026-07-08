#!/bin/bash
# KES LMS Database Seed Script
set -e

cd /var/www/kes-lms/backend

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Seed database
npx tsx prisma/seed.ts

echo "Database seeded successfully!"
