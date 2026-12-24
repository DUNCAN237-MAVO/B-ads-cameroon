# B-ADS Cameroon: local setup and deployment

B-ADS is a Next.js frontend with a Java 17 / Spring Boot REST API. PostgreSQL is the primary database and stores payment idempotency records. Redis is the shared cache for MTN MoMo access tokens; the API falls back to a bounded, per-instance Caffeine cache during Redis outages. Laravel remains an optional CMS backup. Payments are MTN MoMo sandbox only; no Orange Money or live-money endpoint is configured.

## Local development

### Prerequisites

- Node.js 22+ and npm
- Docker Desktop with Compose, or local PostgreSQL and Redis
- Java 17 and Maven 3.9+ to run the API without containers

### Start API dependencies and backend

From the project root:

```powershell
docker compose up --build postgres redis api
```

This starts PostgreSQL on `localhost:5432`, Redis on `localhost:6379`, and the API on `http://localhost:8080`. The Compose database password and JWT key are for local development only. Do not reuse them outside a local machine.

To run Spring Boot directly instead, start PostgreSQL and Redis, set the variables in `backend-springboot/.env.example` in your shell, then run:

```powershell
cd backend-springboot
mvn spring-boot:run
```

Spring Boot does not automatically load `.env.local`. Set the backend variables in the process environment or your deployment provider's secret manager. `JWT_SECRET` is required and must be at least 32 bytes; application startup intentionally fails if it is absent or too short. The API checks that the MTN base URL is the sandbox host and refuses payment requests until sandbox credentials are configured.

### Start the frontend

In another terminal:

```powershell
npm ci
npm run dev
```

The local API base defaults to `http://localhost:8080/api`. Override it by setting `NEXT_PUBLIC_API_BASE_URL`. In production, set this to the public API origin plus `/api`, for example `https://b-ads-api.example.com/api`.

## Deploy frontend to Vercel and API to Render

The frontend is intended for Vercel. The Spring Boot API is intended for Render at `https://bads-api.onrender.com`; the production frontend API fallback uses `https://bads-api.onrender.com/api`. Verify that the Render service is deployed and reachable before enabling production traffic. No deployment is performed by these local instructions.

### 1. Configure the Spring Boot service on Render

1. Connect the GitHub repository to a Render Web Service and set its root directory to `backend-springboot`.
2. Use the included Dockerfile and attach managed PostgreSQL and Redis services in the same Render region.
3. Configure the service's private environment variables using the actual Render database and Redis values:

   ```text
   SPRING_DATASOURCE_URL=jdbc:postgresql://<render-postgres-host>:5432/<database>?sslmode=require
   SPRING_DATASOURCE_USERNAME=<database-user>
   SPRING_DATASOURCE_PASSWORD=<private-database-password>
   REDIS_ENABLED=true
   REDIS_URL=<copy the Redis Internal URL from Render exactly>
   REDIS_CONNECT_TIMEOUT=2s
   REDIS_TIMEOUT=2s
   SPRING_CACHE_TYPE=redis
   JWT_SECRET=<unique-random-secret-at-least-32-bytes>
   CORS_ALLOWED_ORIGINS=https://b-ads-cameroon.vercel.app,https://b-ads-cameroon-mavo237.vercel.app
   CORS_ALLOWED_ORIGIN_PATTERNS=https://b-ads-cameroon-*.vercel.app
   MOMO_ENVIRONMENT=sandbox
   MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com
   MOMO_SUBSCRIPTION_KEY=<MTN-sandbox-subscription-key>
   MOMO_API_USER=<MTN-sandbox-api-user>
   MOMO_API_KEY=<MTN-sandbox-api-key>
   MOMO_CALLBACK_URL=<optional-public-callback-url>
   JPA_DDL_AUTO=update
   ```

`REDIS_URL` is the only Redis connection value needed by this service: copy the Redis service's **Internal URL** from Render exactly, including its `redis://` or `rediss://` scheme and credentials. Do not set `SPRING_DATA_REDIS_HOST`, port, or password alongside it. The default Redis connect/command timeouts are 2 seconds.

If Render does not offer Redis on your plan, use the temporary fallback:

```text
REDIS_ENABLED=false
SPRING_CACHE_TYPE=caffeine
```

The MoMo access-token cache then runs in Caffeine in each API instance. To switch back later, set `REDIS_ENABLED=true`, `SPRING_CACHE_TYPE=redis`, and `REDIS_URL` to the Render Redis Internal URL, then redeploy. Caffeine is per-instance, not a shared cache; use Redis for multi-instance deployments.

4. Deploy the service and verify its health endpoint and `/api/ads`. Confirm Render's service URL is `https://bads-api.onrender.com` before using the configured frontend fallback. CORS always includes the production origin and the project-scoped Vercel preview pattern above; it does not allow arbitrary Vercel projects.
5. To enable sandbox payments, add the actual sandbox `MOMO_SUBSCRIPTION_KEY`, `MOMO_API_USER`, and `MOMO_API_KEY` from MTN's developer portal to Render's private environment. Never put these values in Vercel or source control. The checkout reports the exact missing environment settings if the API is not configured.

### 2. Deploy the Next.js frontend to Vercel

1. Import the repository root as a Next.js project.
2. Set `NEXT_PUBLIC_API_BASE_URL=https://bads-api.onrender.com/api` in the Vercel project. This is a public API URL, not a secret.
3. Deploy and verify the frontend can load the feed and make authenticated requests to the Render API. Verify `OPTIONS` preflights from both the production URL and a project preview URL; the backend allows the exact production origin and the `b-ads-cameroon-*.vercel.app` preview pattern.

Keep PostgreSQL, Redis, JWT, and MTN sandbox credentials only in Render's private service environment. Do not put them in Vercel frontend variables, `.env.local`, or source control. Configure GitHub/Render automatic deploys only after the backend health and sandbox checks pass.

### 3. CI/CD

`.github/workflows/ci-cd.yml` runs frontend lint, TypeScript, Next.js build and Spring Boot verification. After those checks pass on `main`, it deploys the frontend to Vercel and triggers the Render API deploy hook. Configure these GitHub Actions secrets:

```text
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_FRONTEND_PROJECT_ID
RENDER_DEPLOY_HOOK
```

Create `RENDER_DEPLOY_HOOK` in the Render service's Deploy Hook settings. The workflow does not transfer application secrets; configure database, Redis, JWT and MTN sandbox values directly in Render. Set `CORS_ALLOWED_ORIGINS` and `CORS_ALLOWED_ORIGIN_PATTERNS` there as shown above.

New accounts can register only as Advertiser or Viewer. Grant the Admin role to a trusted account through a controlled database operation; there is intentionally no public admin signup or role-escalation API.

### 4. Enable CI/CD

`.github/workflows/ci-cd.yml` runs frontend lint, TypeScript, Next.js build and Maven verification for pull requests and pushes to `main`. On a successful push to `main`, it deploys the frontend and API as separate Vercel projects. Add these GitHub Actions secrets:

```text
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_FRONTEND_PROJECT_ID
VERCEL_API_PROJECT_ID
```

The Vercel project IDs must correspond to the repository-root Next.js project and the `backend-springboot` Container project. Configure the environment variables listed above in Vercel; CI does not copy local `.env.local` values.

## Payments, ad approval, and receipts

- Payment requests are submitted by authenticated advertisers to the Spring Boot API.
- The backend validates product prices and campaign budgets, sends requests only to the MTN sandbox host, and checks payment status server-side.
- Receipt PDFs are persisted on successful payment records and can be retrieved through the authenticated receipt endpoint.
- MTN sandbox credentials are required for an actual sandbox request. Do not test with real customer funds or live credentials.
- Boost amounts describe campaign reach targets; they are not a guarantee of a particular number of impressions.
- Project media currently uses the API's project persistence. Use object storage for production-scale media before accepting large uploads.
- Video rendering and watermark drawing currently run in the browser. The API validates paid export entitlements, but server-side video rendering/watermark enforcement is still required before treating the watermark as tamper-proof.

## Optional Laravel CMS backup

`backend-laravel` is a backup CMS/API and is not the primary frontend API. Its database configuration is PostgreSQL-only. It is not required for the Vercel/Render frontend/API deployment above.

## Docker and Kubernetes

The root `Dockerfile` builds the Next.js app. `backend-springboot/Dockerfile` builds the API. `docker-compose.yml` runs the API with local PostgreSQL and Redis. The `k8s/` directory contains example API deployment and secret/config templates for a separately managed Kubernetes cluster. Do not commit populated Kubernetes Secrets.

## Current validation limitations

The current machine does not have Java/Maven or Docker installed, so use the Spring Boot CI job to verify backend builds. Check Render environment values in its service dashboard and test MTN payments only with sandbox credentials and an eligible sandbox test account.
