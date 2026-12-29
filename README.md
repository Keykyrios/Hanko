# Hanko

A control layer for AI agents. It sits between an agent and the world, and it:

- **Seals** every step in a SHA-256 hash chain, so edits to a stored run are detectable.
- **Caps** what a run may spend (dollars and steps), checking the cost of the next call before it is made.
- **Guards** against loops: the third identical tool call is blocked.
- **Gates** actions: deny list, allowed email domains, human approval for side effects, and masking of email, phone, card and national ID.
- **Routes and caches** to cut cost inside the cap.

See `/problem` for the problem statement, `/architecture` for the system design, and `/operate` for health, metrics, and benchmarks.

## The gateway

`POST /api/gateway/v1/messages` is an Anthropic Messages compatible proxy. Point any client's base URL at `{host}/api/gateway` and send:

| Header | Meaning |
| --- | --- |
| `x-api-key` | Your own key. Forwarded, never stored. Not needed for the `hanko-sandbox` model. |
| `x-hanko-run` | Run id (4 to 64 chars). Calls sharing it share one budget. |
| `x-hanko-budget` | Dollar cap, fixed when the run starts. |
| `x-hanko-loop-limit` | Block the Nth identical request. Default 3. |
| `x-hanko-max-calls` | Call cap. Default 50. |
| `x-hanko-mask` | `in` (default), `both` or `off`. |

Before each call it masks private data, checks the call cap and loop guard, and refuses the call if its worst-case cost (input plus `max_tokens`) could cross the budget. After the call it prices the real usage and seals the step in a hash chain. Responses carry `x-hanko-cost`, `x-hanko-spent` and `x-hanko-remaining`. Streaming is not supported yet. Set real prices with `HANKO_PRICES`.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # 22 tests: engine claims and the gateway against a real HTTP upstream
npm run benchmark    # writes data/benchmark.json
```

Docker, with Prometheus alongside: `docker compose up --build`.

## What is real and what is simulated

Real: the runtime (meter, guard, gate, mask, seal, cache, routing), the API, the stream, approvals, metrics, health, logs.
Simulated: the agents are scripted per scenario, and the model is a simulated provider with illustrative prices (`lib/engine/pricing.ts`). Costs are modelled, not billed. The `Ask` scenario calls a live model when `ANTHROPIC_API_KEY` is set. That path is untested in CI.

## Layout

```
app/            pages and API routes
components/     UI, diagrams, motion
lib/engine/     runtime, policy, scenarios, store, benchmark
ops/            Prometheus config and alert rules
docs/           runbook, deploy steps
tests/          engine tests
```

## Known limits

One instance only (approvals and cache are in memory). Runs persist to a JSON file. No login. The loop guard matches identical calls only.

## Credits

Fonts: Dela Gothic One, Zen Kaku Gothic New, JetBrains Mono (open licence, via Fontsource). Accordion, magnetic and number components adapted from motion-primitives (MIT). Palette uses traditional Japanese colour names and the combination method of Sanzo Wada.
