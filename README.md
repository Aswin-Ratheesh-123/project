# WorkMate — Construction Resource Booking Platform

WorkMate is a full-stack Next.js (App Router) + Neon PostgreSQL web platform connecting customers with construction vehicle owners, skilled workers, and tool rental providers through a unified online booking, nearby search, ratings, and complaint management system.

## Tech Stack
- **Frontend & Backend:** Next.js 16.5 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL on Neon (`pg` + `@vercel/functions` `attachDatabasePool` + Drizzle ORM)
- **Auth:** HTTP-only JWT sessions (`jose` + `bcryptjs`)
- **Hosting Target:** Vercel

## Core Modules
1. **Customer Module** (`/browse`, `/nearby`, `/resources/[id]`, `/dashboard/customer`, `/complaints`)
   - Register/sign in, browse **Vehicles & Machinery**, **Workers**, and **Tools & Equipment**.
   - **Nearby Services** finder with preset city zones, browser GPS coordinates, radius filtering, and Haversine distance sorting.
   - View provider company/contact details, verification badge, pricing, availability, and reviews.
   - Submit booking requests with work site location, preferred date/time, and duration.
   - Track booking status (`pending` -> `accepted` -> `in_progress` -> `completed`), cancel pending bookings, rate & review completed services, and file tickets in the **Complaint Box**.
2. **Service Provider Module** (`/dashboard/provider`)
   - Manage company & contact details and service area coordinates.
   - Publish, price, update availability (`available` / `busy` / `unavailable`), and remove vehicles, workers, or tools.
   - Accept or reject booking requests and update active service status through completion.
   - View customer ratings and reviews.
3. **Admin Module** (`/dashboard/admin`)
   - Platform KPIs across customers, providers, resources, bookings, reviews, and complaints.
   - Verify or reject service provider profiles.
   - Manage categories & subcategories, resources, booking records, and user account status.
   - Review and resolve **Complaint Box** tickets with official admin responses, and moderate reviews.

## Demo Accounts (Pre-seeded in NeonDB)
Password for all demo accounts: `workmate123`
- **Customer:** `customer@workmate.in`
- **Service Provider:** `provider@workmate.in`
- **Admin:** `admin@workmate.in`

## Local Development
1. Ensure `.env.local` contains `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `AUTH_SECRET` (see `.env.example`).
2. Push schema (if using a new database): `npx drizzle-kit push`
3. Start dev server: `npm run dev` (auto-seeds categories, demo users, resources, bookings, reviews, and complaints on first request).

## Deploying to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket and import it in Vercel.
2. Add the environment variables in Vercel Project Settings:
   - `DATABASE_URL` (Neon **pooled** connection string)
   - `DATABASE_URL_UNPOOLED` (Neon **direct** connection string)
   - `AUTH_SECRET` (random 32+ character string)
3. Deploy — Next.js App Router API routes and SSR pages run directly on Vercel with `attachDatabasePool` from `@vercel/functions`.
