# B-ADS Cameroon: local setup and deployment

B-ADS is a Next.js frontend with a Java 17 / Spring Boot REST API. PostgreSQL is the primary database, Redis is used for MTN MoMo sandbox token caching, and Laravel remains an optional CMS backup. Payments are MTN MoMo sandbox only; no Orange Money or live-money endpoint is configured.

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

## Deploy two Vercel projects

The Vercel connector currently shows a Hobby team with no Git-linked projects. No deployment has been created and no live URLs exist yet. Vercel's Container Services feature supports Dockerfile-backed services using `vercel.json`; availability and usage limits must be confirmed for the account before deploying the Spring Boot container. The API project configuration is in `backend-springboot/vercel.json`.

Vercel does not provide the PostgreSQL or Redis services used by this backend. Provision managed PostgreSQL and Redis separately, and use their credentials as private variables in the API Vercel project. Do not put database, Redis, JWT, or MTN credentials in frontend variables.

### 1. Put the source in GitHub

Create a GitHub repository, push this project, and ensure `.env.local`, `.env`, `backend-springboot/.env`, and all credential files are excluded. If any real credentials were previously pasted into source or committed, rotate them before deploying.

### 2. Create the frontend Vercel project

1. Import the GitHub repository as a Vercel project, using the repository root as the project root and the Next.js framework.
2. Set `NEXT_PUBLIC_API_BASE_URL` to the final API URL ending in `/api`. This variable is public by design and must contain no secrets.
3. Deploy the frontend. The PWA is served over HTTPS on its Vercel domain.

### 3. Create the Spring Boot Vercel project

1. Create a separate Vercel project connected to the same GitHub repository, with the project root set to `backend-springboot`.
2. Select the Container framework/runtime if the Vercel project setup requires it. This project uses `backend-springboot/Dockerfile` and `backend-springboot/vercel.json`.
3. Add these variables to the API project's Production environment:

   ```text
   SPRING_DATASOURCE_URL=jdbc:postgresql://<managed-postgres-host>:5432/<database>?sslmode=require
   SPRING_DATASOURCE_USERNAME=<database-user>
   SPRING_DATASOURCE_PASSWORD=<private-database-password>
   REDIS_URL=rediss://<user>:<private-password>@<managed-redis-host>:<port>
   JWT_SECRET=<unique-random-secret-at-least-32-bytes>
   CORS_ALLOWED_ORIGINS=https://<frontend-project>.vercel.app
   MOMO_ENVIRONMENT=sandbox
   MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com
   MOMO_SUBSCRIPTION_KEY=<MTN-sandbox-subscription-key>
   MOMO_API_USER=<MTN-sandbox-api-user>
   MOMO_API_KEY=<MTN-sandbox-api-key>
   MOMO_CALLBACK_URL=<optional-public-callback-url>
   JPA_DDL_AUTO=update
   ```

   Replace the placeholders with values from the managed database/Redis provider and MTN's sandbox developer portal. Keep these values in Vercel's private backend variables only. Never copy secrets from another project into B-ADS or commit them.
4. Deploy the API project. Confirm `https://<api-project>.vercel.app/health` returns `{"status":"ok",...}`.
5. Set the frontend's `NEXT_PUBLIC_API_BASE_URL` to `https://<api-project>.vercel.app/api`, redeploy the frontend, then confirm `https://<api-project>.vercel.app/api/ads` responds.

The API project configuration is intended for Vercel Container Services, not a Java Vercel Function. If Container Services are unavailable on the account/plan, the Spring API cannot be deployed on that plan; enable a compatible Vercel offering before attempting the deployment. This repository does not create Vercel projects or managed PostgreSQL/Redis resources automatically.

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

`backend-laravel` is a backup CMS/API and is not the primary frontend API. Its database configuration is PostgreSQL-only. It is not required for the Vercel frontend/API deployment above.

## Docker and Kubernetes

The root `Dockerfile` builds the Next.js app. `backend-springboot/Dockerfile` builds the API. `docker-compose.yml` runs the API with local PostgreSQL and Redis. The `k8s/` directory contains example API deployment and secret/config templates for a separately managed Kubernetes cluster. Do not commit populated Kubernetes Secrets.

## Current validation limitations

The current machine does not have Java/Maven or Docker installed, and this workspace has no GitHub remote. CI is configured to run the Maven and Docker-capable deployment steps after the repository is pushed, but those deployment steps and actual MTN sandbox transactions have not been executed here. The app has not been deployed; do not treat example domains or values in this guide as live services.
