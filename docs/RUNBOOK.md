# Runbook

## Hanko down
1. `curl /api/health`. 503 with `runStore: not writable` means the data volume is full or read-only. Fix the volume and the check recovers on its own.
2. No answer at all: check the container logs for a line with `"level":"error"`, then restart. Sealed runs survive restarts when `DATA_DIR` is on a volume. Pending approvals do not, and count as declined.

## Spend spike
1. Open `/operate`, then the recent runs table. Sort by spent.
2. Open the run. The trace shows which agent and tool repeated.
3. Lower `maxCostUsd` or `loopLimit` for that scenario, or remove the tool from the allowed set.

## Many halts
1. `/operate`, "Why runs were halted". Mostly *Loop guard* means a tool is failing. Mostly *Budget breaker* means contexts are growing.
2. Check the tool's own status, fix it, then run the benchmark to confirm halts return to normal.

## An approval is stuck
It expires after 60 seconds and counts as declined. Nothing was sent.

## Verify a run was not edited
Open `/runs/<id>`. The server verifies the chain. The tamper box repeats the check in the browser.
