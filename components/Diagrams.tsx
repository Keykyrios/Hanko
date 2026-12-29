/* Hand-built SVG diagrams. Colours follow the site palette. */
const F = { fontFamily: '"Zen Kaku Gothic New", sans-serif' } as const;

function Box({ x, y, w, h, title, sub, tone = "paper" }: { x: number; y: number; w: number; h: number; title: string; sub?: string; tone?: "paper" | "ink" | "seal" }) {
  const fill = tone === "ink" ? "#1C1A17" : tone === "seal" ? "#D2411B" : "#FAF6EC";
  const text = tone === "paper" ? "#1C1A17" : "#FAF6EC";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke="#1C1A17" strokeWidth="2" />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 4 : h / 2 + 6)} textAnchor="middle" fontSize="17" fontWeight="700" fill={text} style={F}>{title}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 18} textAnchor="middle" fontSize="13" fill={text} opacity="0.8" style={F}>{sub}</text>}
    </g>
  );
}
const Line = ({ d, dash }: { d: string; dash?: boolean }) => <path d={d} fill="none" stroke="#1C1A17" strokeWidth="2" strokeDasharray={dash ? "6 5" : undefined} markerEnd="url(#ah)" />;
const Defs = () => (
  <defs>
    <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 z" fill="#1C1A17" />
    </marker>
  </defs>
);

export function SystemDiagram() {
  return (
    <svg viewBox="0 0 1100 460" className="h-auto w-full" role="img" aria-label="System context: browser and agents call the Hanko runtime, which calls models and tools, and writes to the run store and metrics.">
      <Defs />
      <Box x={20} y={30} w={190} h={80} title="Browser" sub="Console, Operate, run pages" />
      <Box x={20} y={190} w={190} h={80} title="Agent scenarios" sub="planner, researcher, writer" />
      <Box x={20} y={350} w={190} h={80} title="Prometheus" sub="scrapes /api/metrics/prom" />

      <rect x={300} y={20} width={500} height={420} fill="none" stroke="#D2411B" strokeWidth="3" />
      <text x={320} y={50} fontSize="20" fontWeight="700" fill="#D2411B" style={F}>Hanko runtime (Next.js server)</text>
      <Box x={330} y={75} w={200} h={64} title="Meter" sub="tokens, cost, budget" />
      <Box x={570} y={75} w={200} h={64} title="Guard" sub="loop and step limits" />
      <Box x={330} y={165} w={200} h={64} title="Gate" sub="deny list, approval" />
      <Box x={570} y={165} w={200} h={64} title="Mask" sub="personal identifiers" />
      <Box x={330} y={255} w={200} h={64} title="Route and cache" sub="small or large model" />
      <Box x={570} y={255} w={200} h={64} title="Seal" sub="SHA-256 hash chain" tone="seal" />
      <Box x={450} y={350} w={220} h={70} title="API layer" sub="SSE stream, health, metrics" tone="ink" />

      <Box x={890} y={30} w={190} h={80} title="Models" sub="simulated, or live API" />
      <Box x={890} y={190} w={190} h={80} title="Tools" sub="docs, status, email" />
      <Box x={890} y={350} w={190} h={80} title="Run store" sub="sealed runs, JSON file" />

      <Line d="M210 70 L300 70" />
      <Line d="M210 230 L300 230" />
      <Line d="M300 390 L210 390" dash />
      <Line d="M800 70 L890 70" />
      <Line d="M800 230 L890 230" />
      <Line d="M800 390 L890 390" />
    </svg>
  );
}

export function LifecycleDiagram() {
  const lanes = ["Agent", "Meter and guard", "Gate", "Model or tool", "Seal"];
  const xs = [90, 300, 510, 720, 930];
  const msgs: [number, number, number, string][] = [
    [0, 1, 90, "1. call (model or tool)"],
    [1, 1, 130, "2. budget, steps, loop check"],
    [1, 2, 200, "3. policy and approval"],
    [2, 3, 245, "4. execute"],
    [3, 4, 290, "5. record the result"],
    [4, 4, 325, "6. mask, hash, link"],
    [4, 0, 395, "7. result and running totals"],
  ];
  return (
    <svg viewBox="0 0 1240 430" className="h-auto w-full" role="img" aria-label="Lifecycle of one call through meter, guard, gate, the model or tool, and the seal.">
      <Defs />
      {lanes.map((l, i) => (
        <g key={l}>
          <rect x={xs[i] - 80} y={10} width={160} height={36} fill="#1C1A17" />
          <text x={xs[i]} y={34} textAnchor="middle" fontSize="15" fontWeight="700" fill="#FAF6EC" style={F}>{l}</text>
          <line x1={xs[i]} y1={46} x2={xs[i]} y2={425} stroke="#8A847B" strokeWidth="1.5" strokeDasharray="4 5" />
        </g>
      ))}
      {msgs.map(([a, b, y, t]) =>
        a === b ? (
          <g key={t}>
            <path d={`M${xs[a]} ${y} h40 v26 h-40`} fill="none" stroke="#1C1A17" strokeWidth="2" markerEnd="url(#ah)" />
            <text x={xs[a] + 50} y={y + 18} fontSize="14" style={F}>{t}</text>
          </g>
        ) : (
          <g key={t}>
            <Line d={`M${xs[a]} ${y} L${xs[b]} ${y}`} />
            <text x={(xs[a] + xs[b]) / 2} y={y - 8} textAnchor="middle" fontSize="14" style={F}>{t}</text>
          </g>
        ),
      )}
    </svg>
  );
}

export function DeployDiagram() {
  return (
    <svg viewBox="0 0 1100 300" className="h-auto w-full" role="img" aria-label="Delivery: push to GitHub, CI runs checks, a container image is built and deployed, and Prometheus scrapes it.">
      <Defs />
      <Box x={10} y={100} w={150} h={80} title="Git push" />
      <Box x={210} y={100} w={190} h={80} title="CI" sub="types, tests, benchmark" />
      <Box x={450} y={100} w={190} h={80} title="Image" sub="multi-stage Dockerfile" />
      <Box x={690} y={100} w={190} h={80} title="Container" sub="Next.js, port 3000" tone="seal" />
      <Box x={930} y={30} w={160} h={70} title="Prometheus" sub="alerts.yml" />
      <Box x={930} y={190} w={160} h={70} title="Health check" sub="/api/health" />
      <Line d="M160 140 L210 140" />
      <Line d="M400 140 L450 140" />
      <Line d="M640 140 L690 140" />
      <Line d="M880 125 L930 70" dash />
      <Line d="M880 155 L930 215" dash />
    </svg>
  );
}
