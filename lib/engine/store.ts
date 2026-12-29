import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import path from "node:path";
import type { Run } from "./types";
import { log } from "../log";

const MAX_RUNS = 300;
const dir = () => path.resolve(process.env.DATA_DIR || ".data");
const file = () => path.join(dir(), "runs.json");

interface State {
  runs: Run[];
  loaded: boolean;
  timer?: ReturnType<typeof setTimeout>;
}
const g = globalThis as unknown as { __hankoStore?: State };
const state = (g.__hankoStore ??= { runs: [], loaded: false });

function load() {
  if (state.loaded) return;
  state.loaded = true;
  try {
    if (existsSync(file())) {
      const parsed = JSON.parse(readFileSync(file(), "utf8")) as Run[];
      if (Array.isArray(parsed)) state.runs = parsed.slice(-MAX_RUNS);
    }
  } catch (err) {
    log("warn", "could not read run store, starting empty", { error: String(err) });
  }
}

function flush() {
  try {
    mkdirSync(dir(), { recursive: true });
    const tmp = file() + ".tmp";
    writeFileSync(tmp, JSON.stringify(state.runs));
    renameSync(tmp, file());
  } catch (err) {
    log("warn", "could not persist runs", { error: String(err) });
  }
}

export function addRun(run: Run) {
  load();
  state.runs.push(run);
  if (state.runs.length > MAX_RUNS) state.runs.splice(0, state.runs.length - MAX_RUNS);
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(flush, 400);
}

export function listRuns(): Run[] {
  load();
  return state.runs;
}

export function getRun(id: string): Run | undefined {
  load();
  return state.runs.find((r) => r.id === id);
}

export function clearRuns() {
  load();
  state.runs = [];
  flush();
}

export function storeWritable(): boolean {
  try {
    mkdirSync(dir(), { recursive: true });
    const probe = path.join(dir(), ".probe");
    writeFileSync(probe, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}
