# Resume Analyzer

A React and Express application for uploading PDF/DOCX resumes, extracting text, and producing rule-based skill and job-role analysis.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB running locally, or a MongoDB connection string

## Local development

1. Copy `.env.example` to `.env` in the repository root.
2. Set `MONGODB_URI` to your MongoDB connection string.
3. Generate a JWT key with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and set it as `JWT_SECRET`.
4. Install dependencies from the repository root with `npm run install-all`.
5. Start the API and React development server with `npm run dev`.
6. Open `http://localhost:3000`. The API listens on `http://localhost:5000`; `GET /api/health` reports API and database readiness.

The React development server proxies API requests to port 5000. `CLIENT_ORIGIN` controls the allowed browser origin for the API.

## Useful commands

- `npm run server` — start the API with Nodemon.
- `npm run client` — start the React development server.
- `npm run build` — create the production frontend build.
- `npm test` — run backend analysis unit tests.

## Project layout

- `frontend/src` — React routes, authentication state, pages, and styles.
- `backend/routes` — API route definitions.
- `backend/controllers` — request handling and persistence.
- `backend/models` — MongoDB schemas.
- `backend/services` — resume parsing, heuristic analysis, and job matching.
- `backend/middleware` — JWT authorization and upload validation.

Uploaded resume files are stored in the root `uploads/` directory and are not served publicly. Resume analysis currently uses local heuristics and a fixed skill/job-role catalog; it does not call an external AI service.

## Production considerations

Set a unique `JWT_SECRET`, `MONGODB_URI`, and `CLIENT_ORIGIN` for each environment. Local disk uploads are appropriate only for a single-instance development setup; production deployments need persistent private file storage and a backup/retention policy. The frontend build is produced separately from the API; configure the deployment platform to serve the frontend and route `/api` requests to the backend.
