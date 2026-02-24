# FleetPro - Fuvarozasi Iranyitasi Rendszer

## Overview
Fleet management and administration system for Tempo-Trans Kft. Replaces Excel-based workflows with a digital web application.

## Architecture
- **Frontend**: React + Vite + TypeScript + shadcn/ui + Tailwind CSS
- **Backend**: Express.js with passport-local authentication
- **Database**: PostgreSQL with Drizzle ORM
- **Session**: PostgreSQL-backed sessions via connect-pg-simple

## Key Features
1. **Authentication** - Password login, multi-user, activity logging
2. **Dashboard** - Fleet overview with stats and recent activity
3. **Weekly Schedule** - Editable grid for weekly transport assignments (trucks x days)
4. **Trip Logs (Menetlevelek)** - Monthly per-vehicle cost/trip tracking
5. **Parts Inventory** - Spare parts management per truck
6. **NAV Invoices** - Invoice reader with per-item license plate assignment
7. **Activity Log** - All user actions logged
8. **Fleet Management** - Trucks and drivers CRUD (admin only)
9. **User Management** - User creation and role management (admin only)

## Database Tables
- `users` - Authentication and roles (admin/dispatcher/driver)
- `trucks` - Vehicle registry with specs
- `drivers` - Driver registry
- `weekly_schedules` - Weekly transport assignments
- `trip_logs` - Monthly trip/cost entries per vehicle
- `parts_inventory` - Parts used per truck
- `activity_logs` - User activity audit trail
- `nav_invoices` - NAV invoice headers
- `nav_invoice_items` - Invoice line items with truck assignment

## Default Credentials
- Admin: `admin` / `admin123`
- Dispatcher: `diszpecser1` / `dispatch123`
- Dispatcher: `diszpecser2` / `dispatch123`

## File Structure
- `shared/schema.ts` - All database schemas and types
- `server/db.ts` - Database connection
- `server/auth.ts` - Passport auth setup
- `server/storage.ts` - Database CRUD operations
- `server/routes.ts` - API endpoints
- `server/seed.ts` - Initial data seeding
- `client/src/pages/` - All page components
- `client/src/hooks/use-auth.ts` - Auth hook
- `client/src/components/app-sidebar.tsx` - Navigation sidebar
