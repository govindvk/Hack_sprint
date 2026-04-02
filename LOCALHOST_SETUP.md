# Running Healthcare Landing App on Localhost

## Prerequisites

- **Node.js**: v24+ (as specified in replit.md)
- **pnpm**: v9+ (install with `npm install -g pnpm@latest`)

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

This will install all dependencies for the monorepo including:
- Frontend dependencies (`artifacts/healthcare-landing`)
- Backend dependencies (`artifacts/api-server`)
- Shared libraries in `lib/`

### 2. Run the Full Stack (Recommended)

```bash
pnpm run dev:full
```

This will start both the API server and frontend development server:
- **API Server**: http://localhost:5000
- **Frontend**: http://localhost:5173

### 3. Alternative: Run Individually

**Frontend Only:**
```bash
pnpm run dev
```
Runs on http://localhost:5173

**API Server Only:**
```bash
pnpm --filter @workspace/api-server run dev
```
Runs on http://localhost:5000

## Environment Configuration

The following `.env.local` files have been created:

**Frontend** (`artifacts/healthcare-landing/.env.local`):
```
VITE_API_URL=http://localhost:5000
PORT=5173
```

**Backend** (`artifacts/api-server/.env.local`):
```
PORT=5000
NODE_ENV=development
```

You can modify these values if needed, but ensure the API URL on the frontend points to where the backend is running.

## Available Scripts

- `pnpm run dev` - Start frontend dev server
- `pnpm run dev:full` - Start both backend and frontend (requires concurrent package)
- `pnpm run build` - Build all packages
- `pnpm run typecheck` - Run TypeScript type checking

## Troubleshooting

### Port Already in Use
If you get "port already in use" errors:

**For frontend (5173):**
```bash
PORT=5174 pnpm run dev
```

**For backend (5000):**
```bash
PORT=5001 pnpm --filter @workspace/api-server run dev
```

Then update `VITE_API_URL` in `.env.local` to point to the new backend port.

### API Requests Failing
1. Ensure backend is running on http://localhost:5000
2. Check that `VITE_API_URL` in frontend `.env.local` matches your backend URL
3. Open browser DevTools → Network tab to see the actual request URLs

### TypeScript Errors
Run type checking:
```bash
pnpm run typecheck
```

### Node Version Mismatch
Check your Node.js version:
```bash
node --version
```

Should be v24+. If you have nvm or fnm, switch to the correct version:
```bash
nvm use 24  # or your installed version
# or
fnm use 24
```

## Project Structure

```
artifacts/
├── api-server/          # Express API backend
│   ├── src/
│   │   ├── app.ts       # Express app setup
│   │   ├── index.ts     # Server startup
│   │   └── routes/      # API endpoints
│   └── .env.local       # Backend config
├── healthcare-landing/  # React frontend (Vite)
│   ├── src/
│   │   ├── main.tsx     # Entry point (sets base URL)
│   │   ├── App.tsx      # Main app
│   │   └── pages/       # Route pages
│   └── .env.local       # Frontend config
└── mockup-sandbox/      # Additional Vite app

lib/
├── api-client-react/    # Generated React Query hooks
├── api-spec/            # OpenAPI spec
├── api-zod/             # Generated Zod schemas
└── db/                  # Drizzle ORM schemas
```

## Database Setup

If using PostgreSQL:
1. Ensure PostgreSQL is running locally
2. Create a database for the app
3. Set connection string in your `.env` files or `db/` config
4. Run migrations if needed

## Notes

- **Replit Plugins Removed**: The Replit-specific Vite plugins have been removed from `vite.config.ts` to enable local development without Replit platform dependencies.
- **API Configuration**: The frontend automatically configures the API base URL for localhost development in `src/main.tsx`
- **CORS**: The API server has CORS enabled to allow requests from the frontend on a different port

## Next Steps

1. Ensure database is configured if needed
2. Start the development servers
3. Open http://localhost:5173 in your browser
4. Test API connectivity in the Network tab

For more details, see the original `replit.md`.
