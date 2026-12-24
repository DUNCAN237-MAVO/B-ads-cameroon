# Kubernetes deployment notes

The manifests are a starting point for an independently managed Kubernetes cluster. They do not create PostgreSQL or Redis; connect managed services through the `b-ads-runtime` Secret. The API falls back to a local Caffeine token cache if Redis is unavailable. Replace the sample image and secret placeholders before applying. Never commit a populated Secret.

```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/config.example.yaml
kubectl apply -f k8s/api.yaml
kubectl -n b-ads rollout status deployment/b-ads-api
```

For Vercel, use the separate frontend and Spring Boot container projects described in `README-BACKEND.md`; Kubernetes is an optional deployment target, not a required Vercel dependency.
