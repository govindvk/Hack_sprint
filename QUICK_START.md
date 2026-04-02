# Quick Start Checklist for Localhost

## ✅ Setup Complete

The following changes have been made to make the project runnable on localhost:

### 1. **Removed Replit Dependencies**
   - Removed `@replit/vite-plugin-runtime-error-modal` from vite.config.ts
   - Removed `@replit/vite-plugin-cartographer` from vite.config.ts
   - Removed `@replit/vite-plugin-dev-banner` from vite.config.ts
   - ✓ File: `artifacts/healthcare-landing/vite.config.ts`

### 2. **Added Environment Configuration**
   - Created `.env.local` for frontend with API URL and PORT
   - Created `.env.local` for backend with PORT and NODE_ENV
   - ✓ Files: 
     - `artifacts/healthcare-landing/.env.local`
     - `artifacts/api-server/.env.local`

### 3. **Configured API Base URL**
   - Updated `src/main.tsx` to set API base URL for localhost
   - ✓ File: `artifacts/healthcare-landing/src/main.tsx`

### 4. **Added Development Scripts**
   - Added `dev:backend` script to root package.json
   - Added `dev:frontend` script to root package.json
   - ✓ File: `package.json`

### 5. **Created Helper Scripts**
   - Created `dev.bat` for Windows
   - Created `dev.sh` for Unix/macOS
   - ✓ Files: `dev.bat`, `dev.sh`

## 🚀 How to Run

### Option 1: Run Frontend & Backend Separately (Recommended for First Time)

**Terminal 1 - Start Backend:**
```bash
pnpm run dev:backend
```
Backend will run on http://localhost:5000

**Terminal 2 - Start Frontend:**
```bash
pnpm run dev:frontend
```
Frontend will run on http://localhost:5173

Then open http://localhost:5173 in your browser.

### Option 2: Run Frontend Only (if backend is already running)
```bash
pnpm run dev
```

## 📝 Important Notes

- **No Design or Feature Changes**: All original functionality and design preserved
- **Replit Plugins Removed**: These were Replit-specific and aren't needed for localhost
- **API Communication**: Frontend automatically configures to call backend on localhost:5000
- **CORS Enabled**: Express backend supports cross-origin requests
- **Database**: If you need database functionality, ensure PostgreSQL is running and configured

## 🔍 First Time Setup

1. **Install Node.js v24+**
2. **Install pnpm**: `npm install -g pnpm`
3. **Install dependencies**: `pnpm install`
4. **Run backend**: `pnpm run dev:backend`
5. **Run frontend** (in separate terminal): `pnpm run dev:frontend`
6. **Open browser**: http://localhost:5173

## ⚠️ Troubleshooting

| Issue | Solution |
|-------|----------|
| "Port 5173 already in use" | Change port: `PORT=5174 pnpm run dev:frontend` |
| "Port 5000 already in use" | Change port: `PORT=5001 pnpm run dev:backend` |
| API calls fail | Check backend is running on port 5000, update `.env.local` if needed |
| TypeScript errors | Run `pnpm run typecheck` |

## 📚 Documentation

See `LOCALHOST_SETUP.md` for comprehensive setup guide and troubleshooting.

---

**Status**: ✅ Ready for localhost development
**Last Updated**: April 2, 2026
