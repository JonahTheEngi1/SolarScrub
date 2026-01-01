# Eco Scrub - Solar Panel Cleaning Company Website

## Overview
A professional website for Eco Scrub, a solar panel cleaning and maintenance company. The application includes a public-facing marketing site with booking functionality and an admin panel for managing leads, scheduling, and invoices.

## Tech Stack
- **Frontend**: React + TypeScript + Vite + TailwindCSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth (OpenID Connect)
- **Routing**: wouter (client), Express (server)
- **State Management**: TanStack Query (React Query)

## Project Structure
```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   │   ├── admin/      # Admin dashboard pages
│   │   │   ├── landing.tsx # Public landing page
│   │   │   └── not-found.tsx
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities and helpers
│   │   └── App.tsx         # Root component with routing
├── server/                 # Backend Express server
│   ├── routes.ts           # API route handlers
│   ├── storage.ts          # Database storage layer
│   ├── db.ts               # Drizzle database connection
│   ├── index.ts            # Server entry point
│   └── replit_integrations/auth/  # Replit Auth integration
├── shared/                 # Shared code between client/server
│   ├── schema.ts           # Drizzle schema + types + pricing constants
│   └── models/auth.ts      # Auth-related schemas
└── design_guidelines.md    # Design system documentation
```

## Key Features

### Public Website
- Hero section with solar panel imagery
- Benefits of solar panel cleaning
- Pricing tiers (Basic, Deep Clean, Large Systems, Commercial)
- Multi-step booking flow with add-ons
- FAQ section
- Responsive design with dark/light mode

### Admin Panel (requires authentication)
- Dashboard with stats overview
- Leads management (unverified → verified workflow)
- Schedule view with calendar navigation
- Job management (start, complete with photo upload, invoice generation)
- Customer database with job details view (photos + invoice preview)
- Invoice tracking with PDF preview/download

## Pricing Structure
- **Basic Clean**: $129 (flat rate)
- **Deep Clean + Mineral Treatment**: $159-199 (1-35 panels)
- **Large Systems**: $199-289 (35-60 panels)
- **Commercial**: $289-399+ (60+ panels)
- **Add-ons**: Bird Proofing ($75), Debris Cleaning ($45)

## API Endpoints

### Public
- `POST /api/leads` - Create new lead from booking form

### Admin (authenticated)
- `GET /api/leads` - Get all leads
- `POST /api/leads/:id/verify` - Verify lead & create customer/job
- `POST /api/leads/:id/reject` - Reject lead
- `GET /api/customers` - Get all customers
- `GET /api/customers/:id/jobs` - Get all jobs for a customer
- `GET /api/jobs` - Get all jobs
- `POST /api/jobs/:id/start` - Start a job
- `POST /api/jobs/:id/photos` - Upload before/after photos (multipart form)
- `POST /api/jobs/:id/complete` - Complete job & generate invoice
- `GET /api/invoices` - Get all invoices
- `GET /api/invoices/:id` - Get single invoice
- `GET /api/invoices/:id/pdf` - Get invoice as printable HTML
- `POST /api/invoices/:id/pay` - Mark invoice as paid
- `GET /api/jobs/:id/invoice` - Get invoice for a job

### Auth
- `GET /api/login` - Initiate login
- `GET /api/logout` - Logout
- `GET /api/auth/user` - Get current user

## Database Schema
- `users` - Auth users (managed by Replit Auth)
- `sessions` - Session storage
- `leads` - Customer inquiries
- `customers` - Verified customers
- `jobs` - Scheduled cleaning jobs
- `invoices` - Generated invoices

## Development Commands
- `npm run dev` - Start development server
- `npm run db:push` - Push schema changes to database
- `npm run build` - Build for production

## Implementation Notes

### Booking Dialog
- Multi-step form (4 steps: Plan → System → Contact → Schedule)
- Add-ons use custom div-based checkbox indicators (not shadcn Checkbox) to avoid React render loops
- All form buttons use `type="button"` to prevent browser default form submission
- Final submission happens via explicit `onClick` handler, not form `onSubmit`
- Selected add-ons stored in `useState` separately from react-hook-form state

### Admin Authentication
- Uses Replit Auth (OIDC) for admin access
- Session stored in PostgreSQL via connect-pg-simple
- Protected routes redirect to login when not authenticated

### Photo Upload System
- Uses Multer for multipart form handling
- Photos stored in `/uploads` directory at project root
- 10MB file size limit per photo
- Supports JPEG, JPG, PNG, GIF, WEBP formats
- Photos stored as URL paths (e.g., `/uploads/filename.jpg`)
- Jobs schema includes `beforePhotos` and `afterPhotos` arrays

### Invoice PDF Generation
- Generates HTML invoice for print/PDF
- Opens in new browser tab for preview
- User can use browser print dialog to save as PDF

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `REPL_ID` - Replit app ID (auto-provided)
- `ISSUER_URL` - OIDC issuer URL (auto-provided)
