# Submission screenshots

No genuine application screenshots were captured in the final remediation. Local browser access reported: `Browsers: Error: Local browser access is unavailable for this chat`. This folder is reserved for real screenshots; it contains no fabricated or PDF-review images.

## Manual capture steps

1. Confirm Neon is reachable before opening data-backed pages. Complete the read-only marker audit in [`../phase-6-final-report.md`](../phase-6-final-report.md) first. If the audit returns test rows, review their exact IDs and relationships and obtain approval before any cleanup.
2. Open two PowerShell terminals from the project root. In the first, start the API:

   ```powershell
   $env:PORT = '4100'
   $env:FRONTEND_ORIGIN = 'http://localhost:5180'
   npm run dev --workspace backend
   ```

3. In the second, start the frontend:

   ```powershell
   $env:VITE_PORT = '5180'
   $env:VITE_API_PROXY_TARGET = 'http://localhost:4100'
   npm run dev --workspace frontend
   ```

4. Open `http://localhost:5180/dashboard`. Capture genuine screenshots for `/dashboard`, `/vendors`, `/expenses`, `/purchases`, and `/transactions` at a desktop viewport. Use Chrome DevTools’ device toolbar at a mobile viewport such as 390 × 844 and check each route again.
5. Inspect sidebar/navigation behavior, dashboard charts and tooltips, each page’s loading or empty state, and open forms without submitting edits to real records. Check the browser Console and Network panels for errors and record any findings.
6. Save the actual PNG screenshots in this folder with clear names, for example `dashboard-desktop.png` and `dashboard-mobile.png`, then use matching names for the other four routes. Do not use the PDF assignment review images as application screenshots.
