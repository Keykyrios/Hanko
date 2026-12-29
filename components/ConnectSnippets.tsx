"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export default function ConnectSnippets() {
  const [origin, setOrigin] = useState("https://YOUR-HANKO-HOST");
  const [tab, setTab] = useState<"curl" | "python" | "node">("curl");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const base = `${origin}/api/gateway`;
  const code = {
    curl: `curl ${base}/v1/messages \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "content-type: application/json" \\
  -H "x-hanko-run: my-agent-run-1" \\
  -H "x-hanko-budget: 0.50" \\
  -d '{"model":"claude-haiku-5-5","max_tokens":256,
       "messages":[{"role":"user","content":"Hello"}]}'`,
    python: `from anthropic import Anthropic

client = Anthropic(
    base_url="${base}",
    default_headers={"x-hanko-run": "my-agent-run-1", "x-hanko-budget": "0.50"},
)
reply = client.messages.create(
    model="claude-haiku-5-5", max_tokens=256,
    messages=[{"role": "user", "content": "Hello"}],
)`,
    node: `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  baseURL: "${base}",
  defaultHeaders: { "x-hanko-run": "my-agent-run-1", "x-hanko-budget": "0.50" },
});
const reply = await client.messages.create({
  model: "claude-haiku-5-5", max_tokens: 256,
  messages: [{ role: "user", content: "Hello" }],
});`,
  }[tab];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="tablist">
        {(["curl", "python", "node"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("min-h-[44px] border-2 border-sumi px-5 font-bold", tab === t ? "bg-sumi text-washi" : "bg-gofun hover:bg-washi")}>
            {t === "node" ? "TypeScript" : t === "python" ? "Python" : "curl"}
          </button>
        ))}
        <button
          className="btn btn-ghost !min-h-[44px] ml-auto"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto bg-sumi p-5 font-mono text-[13px] leading-relaxed text-washi md:text-sm">{code}</pre>
      <p className="mt-3 text-sm text-sumi-soft">
        Your agent keeps its own code. Only the base URL and two headers change. Streaming is not supported yet, so send <code className="font-mono">stream: false</code>. Every response carries <code className="font-mono">x-hanko-cost</code>, <code className="font-mono">x-hanko-spent</code> and <code className="font-mono">x-hanko-remaining</code>.
      </p>
    </div>
  );
}
