"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYWORD_RE =
  /\b(const|let|var|function|async|await|return|if|else|for|while|try|catch|throw|new|import|export|from|type|interface|class|extends|implements|SELECT|FROM|WHERE|JOIN|CREATE|INDEX|def|fn|pub|struct|match)\b/g;

function highlightLine(line: string): Array<{ text: string; kind: "plain" | "kw" | "comment" | "string" }> {
  const trimmed = line.trimStart();
  if (trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("--")) {
    return [{ text: line, kind: "comment" }];
  }

  const parts: Array<{ text: string; kind: "plain" | "kw" | "comment" | "string" }> = [];
  let lastIndex = 0;
  for (const match of line.matchAll(KEYWORD_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push({ text: line.slice(lastIndex, idx), kind: "plain" });
    }
    parts.push({ text: match[0], kind: "kw" });
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex), kind: "plain" });
  }
  return parts.length > 0 ? parts : [{ text: line, kind: "plain" }];
}

export function CodeBlock({
  code,
  language = "ts",
  className,
}: {
  code: string;
  language?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  const lines = code.replace(/\r\n/g, "\n").split("\n");

  return (
    <div
      dir="ltr"
      className={cn(
        "code-ltr overflow-hidden rounded-xl border border-code-border bg-code-bg text-slate-100",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-code-border px-3.5 py-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-xs leading-relaxed">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-3">
              <span className="w-6 shrink-0 select-none text-right text-slate-600">
                {idx + 1}
              </span>
              <span className="flex-1 whitespace-pre">
                {highlightLine(line).map((seg, sIdx) => (
                  <span
                    key={sIdx}
                    className={cn(
                      seg.kind === "kw" && "text-emerald-400 font-semibold",
                      seg.kind === "comment" && "text-slate-500 italic",
                      seg.kind === "plain" && "text-slate-100",
                    )}
                  >
                    {seg.text}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
