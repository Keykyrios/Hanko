import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Step } from "../engine/types";
import { log } from "../log";

export interface GwSession {
  id: string;
  keyTag: string;
  createdAt: number;
  updatedAt: number;
  budgetUsd: number;
  maxCalls: number;
  loopLimit: number;
  mask: "off" | "in" | "both";
  sandbox: boolean;
  status: "active" | "halted";
  haltReason?: "budget" | "loop" | "calls";
  haltMessage?: string;
  totals: { calls: number; blocked: number; tokensIn: number; tokensOut: number; costUsd: number; masked: number };
  steps: Step[];
  seal: string;
  loops: Record<string, number>;
}

const MAX_SESSIONS = 200;
const dir = () => path.resolve(process.env.DATA_DIR || ".data");
const file = () => path.join(dir(), "gateway.json");

interface State {
  sessions: Map<string, GwSession>;
  loaded: boolean;
  timer?: ReturnType<typeof setTimeout>;
}
const g = globalThis as unknown as { __hankoGw?: State };
const st: State = (g.__hankoGw ??= { sessions: new Map(), loaded: false });

function load() {
  if (st.loaded) return;
  st.loaded = true;
  try {
    if (existsSync(file())) {
      const arr = JSON.parse(readFileSync(file(), "utf8")) as GwSession[];
      for (const s of arr.slice(-MAX_SESSIONS)) st.sessions.set(s.id, s);
    }
  } catch (err) {
    log("warn", "could not read gateway store", { error: String(err) });
  }
}

function flush() {
  try {
    mkdirSync(dir(), { recursive: true });
    const tmp = file() + ".tmp";
    writeFileSync(tmp, JSON.stringify([...st.sessions.values()]));
    renameSync(tmp, file());
  } catch (err) {
    log("warn", "could not persist gateway sessions", { error: String(err) });
  }
}

export function getSession(id: string): GwSession | undefined {
  load();
  return st.sessions.get(id);
}

export function putSession(s: GwSession) {
  load();
  st.sessions.set(s.id, s);
  if (st.sessions.size > MAX_SESSIONS) {
    const oldest = [...st.sessions.values()].sort((a, b) => a.updatedAt - b.updatedAt)[0];
    st.sessions.delete(oldest.id);
  }
  if (st.timer) clearTimeout(st.timer);
  st.timer = setTimeout(flush, 400);
}

export function allSessions(): GwSession[] {
  load();
  return [...st.sessions.values()];
}

export function gwSummary() {
  const all = allSessions();
  const sum = { sessions: all.length, halted: 0, calls: 0, blocked: 0, costUsd: 0, masked: 0, tokens: 0 };
  for (const s of all) {
    if (s.status === "halted") sum.halted++;
    sum.calls += s.totals.calls;
    sum.blocked += s.totals.blocked;
    sum.costUsd += s.totals.costUsd;
    sum.masked += s.totals.masked;
    sum.tokens += s.totals.tokensIn + s.totals.tokensOut;
  }
  return sum;
}

export function clearGateway() {
  load();
  st.sessions.clear();
}
