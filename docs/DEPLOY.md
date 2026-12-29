# Deploying Hanko

Hanko is one Node container listening on port 3000 with a health check at `/api/health`.

1. Push this folder to a GitHub repository.
2. In your container host, create a service from the repository (or from the `Dockerfile`).
3. Set port 3000. Optional environment: `ANTHROPIC_API_KEY`, `HANKO_MODEL`, `DATA_DIR=/data` (mount a volume at `/data`).
4. Point the health check at `/api/health`.
5. Add a scrape job for `/api/metrics/prom` and load `ops/alerts.yml`.
6. Open the live URL, run the Runaway retry loop with Hanko off and on, then press Run the benchmark on `/operate` to verify everything end to end.
7. Optionally set `liveUrl` in `lib/site.ts` and redeploy.

Keep to one instance: approvals and the cache are in memory.
