# Contractor CRM (Next.js)

Single-app Contractor CRM built with Next.js and Neon PostgreSQL, ready for Vercel deployment.

## Stack

- Next.js App Router (UI + API)
- PostgreSQL (Neon) via pg
- Google Places + Geocoding APIs for scraping

## Environment

Create a local env file:

```bash
cp .env.example .env.local
```

Set these values in .env.local:

```env
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&channel_binding=require
GOOGLE_PLACES_API_KEY=your_google_places_api_key_here
CORS_ORIGIN=http://localhost:3000
```

Notes:
- The app reads DATABASE_URL directly for all persistence.
- CORS_ORIGIN can be a comma-separated list of allowed origins.

## Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build

```bash
npm run build
npm run start
```

## Deploy To Vercel

1. Push this repository to GitHub.
2. Import project in Vercel.
3. Add environment variables in Vercel project settings:
   - DATABASE_URL
   - GOOGLE_PLACES_API_KEY
   - CORS_ORIGIN
   - NODE_ENV=production
4. Deploy.

No custom vercel.json is needed because Next.js handles routing and API deployment natively.

## API Endpoints

- GET /api/health
- GET, POST /api/leads
- GET /api/leads/stats
- POST /api/leads/bulk
- GET /api/leads/export/csv
- GET, PUT, PATCH, DELETE /api/leads/:id
- POST /api/scrape
- GET /api/scrape/history
- GET /api/scrape/disaster
- GET /api/scrape/zip-recommendations
- GET /api/settings
- POST, DELETE /api/settings/api-key
