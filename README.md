# FoodBridge – Smart Food Waste Management & Donation Platform

FoodBridge connects restaurants, hotels, bakeries, supermarkets, event organizers, individuals, NGOs, volunteers, and people in need to rescue surplus food.

## Features

- Public landing, available-food, and impact pages
- Demo authentication and role-specific dashboards for donor, NGO, volunteer, and administrator
- Donation creation with form validation
- Donor dashboard with donation activity, incoming partner requests, pickup details, and an interactive OpenStreetMap location view
- Map pin selection and street address capture when publishing a donation
- NGO discovery and request actions
- Volunteer task and status workflows
- Administrator analytics and pending approvals
- Responsive navigation and dashboard layouts
- In-app notification interactions
- Express API with demo fallback
- Supabase-ready authentication and PostgreSQL schema

## Technology

React, TypeScript, Vite, Tailwind CSS, Lucide React, React Router, Recharts, Leaflet, Express, Supabase PostgreSQL/Auth/Storage.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The Express API runs at `http://localhost:3001`.

## Demo mode

No Supabase credentials are required to explore the UI. From the Login page, select a demo role and continue. The project clearly separates demo UI data from production database integration.

## Supabase setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor.
4. Optionally run `supabase/seed.sql` after creating matching demo auth users.
5. Never expose `SUPABASE_SERVICE_ROLE_KEY` in Vite or the browser.

## API

- `GET /api/health`
- `GET /api/donations`
- `POST /api/donations`

## Impact calculations

The UI uses configurable estimates: 0.3 kg of rescued food is treated as one estimated meal, and CO2 avoidance is shown as an indicative environmental estimate rather than an exact measurement.
