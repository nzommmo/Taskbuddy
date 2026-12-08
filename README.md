# Taskbuddy

Frontend for **Taskbuddy**, a work tracker for logging tasks across several organizations and projects, recording leave, and measuring growth and outcomes over time.

Built with Vite, React, React Router and Tailwind CSS v4. It talks to the [Taskbuddyapi](../Taskbuddyapi) backend.

## Features

- **Dashboard:** week, month and year views, hours per day stacked by organization, per-organization and per-project totals, skills used, outcomes, and optional goals.
- **Tasks:** a week calendar (today highlighted, leave days hatched) and card lists for longer periods. Filter by organization and project.
- **Quick add:** press **N** anywhere, or use the button. Type `Fixed login bug 2h @acme #portal yesterday` and the organization, project, hours and date fill in.
- **Paste notes:** turn rough notes into draft tasks, then review and edit before saving.
- **Missing days:** the Dashboard lists weekdays with nothing logged, each with a one-click Add.
- **Review pack:** a period summary with a comparison against the previous one. Export as Markdown or save as PDF.
- **Growth:** a trajectory verdict (progressing, steady, plateau, slowing, declining) with the signals behind it and an optional written summary.
- **Organizations:** colors, projects, and **Mark as left** to keep history for past jobs.
- **Leave:** record leave for one organization or all.
- **Accounts:** email and password, Sign in with Google, email verification, password reset, and reminder settings.

## Requirements

- Node.js 20 or 22 (LTS)
- The backend running, see the Taskbuddyapi README

## Setup

```bash
git clone <repo-url>
cd Taskbuddy
npm install
```

Create `.env` in the project root:

```ini
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

Leave `VITE_API_URL` out in development. Requests to `/api` are proxied to `http://localhost:3001`.

Run it:

```bash
npm run dev
```

Open `http://localhost:5173`. Vite reads `.env` at startup, so restart `npm run dev` after changing it.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Environment variables

| Variable | Purpose |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID. If empty, the Google button is hidden |
| `VITE_API_URL` | Production only: the API's URL, for example `https://api.example.com` |

These are bundled into the public JavaScript, so never put secrets here. The backend holds all secrets.

## Google sign-in setup

1. In Google Cloud Console, create an **OAuth client ID** of type **Web application**.
2. Under **Authorized JavaScript origins**, add `http://localhost:5173` (and your production URL later). Use only the scheme, host and port, with no trailing slash and no path.
3. Leave **Authorized redirect URIs** empty. The Google button does not use one.
4. Put the Client ID in `VITE_GOOGLE_CLIENT_ID` here and `GOOGLE_CLIENT_ID` in the backend `.env`.
5. While the consent screen is in Testing mode, add your Google address as a test user.

## Project structure

```
src/
  main.jsx                   Providers: Google, Router, Auth
  App.jsx                    Routes
  index.css                  Tailwind v4 theme tokens and shared component classes
  lib/
    api.js                   Fetch wrapper that attaches the token and handles 401s
    dates.js                 Local date helpers (periods, ranges, formatting)
    stats.js                 Summaries for the Dashboard and Review
    colors.js                Organization palette and tint
    orgs.js                  isLeft(): has an end date on or before today
    quickParse.js            Parses the quick add line
    notesParse.js            Built-in notes parser (no AI)
  context/
    AuthContext.jsx          Session, login, register, reset, verify
    QuickAddContext.jsx      Opens quick add (N key, reminder links)
  components/
    Layout.jsx               Sidebar, mobile nav, quick add button
    ProtectedRoute.jsx       Redirects signed-out users to /login
    AuthShell.jsx            Layout for the auth pages
    VerifyBanner.jsx         "Verify your email" banner
    PeriodBar.jsx            Week/month/year, navigation, organization and project filters
    TaskForm.jsx, TaskCard.jsx
    GoalsPanel.jsx           Optional goals
    MissingDays.jsx          Days with nothing logged
    QuickAddModal.jsx        Quick add and Paste notes
  pages/
    Auth.jsx, ForgotPassword.jsx, ResetPassword.jsx, VerifyEmail.jsx
    Dashboard.jsx, Tasks.jsx, Review.jsx, Growth.jsx
    Organizations.jsx, Leave.jsx, Settings.jsx
```

## Quick add syntax

| Write | Meaning |
|---|---|
| `@acme` | Organization (matches by prefix). Use `@"Gulf African"` for names with spaces |
| `#portal` | Project, limited to that organization when one is chosen |
| `+debugging` | Skill. Use `+"email marketing"` for multiple words |
| `2h`, `1.5h`, `90m`, `1h30m` | Hours |
| `today`, `yesterday`, `on mon`, `last fri`, `2026-11-20` | Date. `Mon:` at the start of a line also works |

Anything left over becomes the task title. Fields below the input can be overridden, and your last organization, project and hours are remembered. A bare weekday in the middle of a sentence is not treated as a date, so titles stay intact.

## Styling

Tailwind v4 is set up with `@tailwindcss/vite` and a `@theme` block in `src/index.css` holding the color, font and radius tokens. Reusable pieces such as `.btn`, `.card`, `.input`, `.field` and `.chip` live in a `components` layer in the same file. Fonts are loaded in `index.html` (Outfit). Print styles hide the navigation so the Review page saves cleanly as a PDF.

## Deployment

1. Set `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in the host's build settings. For example, `.env.production`:
   ```ini
   VITE_API_URL=https://your-api-domain.com
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
2. Build with `npm run build` and serve the `dist/` folder.
3. **Add a single-page-app fallback** so every path serves `index.html`. Without it, opening `/reset-password`, `/verify-email` or `/growth` directly returns a 404, which breaks the links in emails. Most static hosts have a setting for this ("rewrite all to index.html").
4. Add the production URL to the Google client's Authorized JavaScript origins.
5. On the backend, set `CLIENT_ORIGIN` to this site's exact URL, since it controls CORS and the links in emails.

Because the frontend and API can sit on different domains, the session token is kept in `localStorage` and sent as a `Bearer` header instead of a cookie.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `http proxy error ... ECONNREFUSED` | The API is not running. Check its terminal |
| No Google button | `VITE_GOOGLE_CLIENT_ID` missing, or the dev server was not restarted |
| "The given origin is not allowed" | `http://localhost:5173` is not listed under Authorized JavaScript origins, or the port differs |
| Fonts or the Google button blocked | A DevTools "Network request blocking" rule is active. Clear it |
| `Failed to resolve import` | A file is missing or misnamed under `src/` |
| Quick add button missing | `Layout.jsx` is an old version |
| Blank page after sign-in | Open the browser console and read the first red error |