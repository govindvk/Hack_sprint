@echo off
REM Start both API server and frontend development servers
REM This script requires 2 terminal windows to run

echo Starting Healthcare Landing App on localhost...
echo.
echo To run both servers, open 2 terminal windows and run:
echo.
echo Terminal 1 - API Backend (port 5000):
echo   pnpm run dev:backend
echo.
echo Terminal 2 - Frontend (port 5173):
echo   pnpm run dev:frontend
echo.
echo Frontend will be available at: http://localhost:5173
echo API will be available at:      http://localhost:5000
echo.
pause
