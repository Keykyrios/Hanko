interface Pending {
  resolve: (approved: boolean) => void;
  timer: ReturnType<typeof setTimeout>;
}

const g = globalThis as unknown as { __hankoApprovals?: Map<string, Pending> };
const pending = (g.__hankoApprovals ??= new Map<string, Pending>());

export const APPROVAL_TIMEOUT_MS = 60_000;

/** Waits for a person. No answer within the timeout counts as a refusal. */
export function waitForApproval(runId: string, timeoutMs = APPROVAL_TIMEOUT_MS): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(runId);
      resolve(false);
    }, timeoutMs);
    pending.set(runId, { resolve, timer });
  });
}

export function decide(runId: string, approved: boolean): boolean {
  const p = pending.get(runId);
  if (!p) return false;
  clearTimeout(p.timer);
  pending.delete(runId);
  p.resolve(approved);
  return true;
}

export function hasPending(runId: string): boolean {
  return pending.has(runId);
}
