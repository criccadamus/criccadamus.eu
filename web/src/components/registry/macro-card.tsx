import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { macroTokenColors } from "@/lib/macro-syntax";
import { cn } from "@/lib/utils";

interface MacroCardProps {
  name: string;
  spec?: string;
  macro: string;
}

type TokenParseResult = {
  nodes: Array<ReactNode>;
  consumed: number;
  keyIndex: number;
};

function parseNextToken(remaining: string, keyIndex: number): TokenParseResult {
  const showtooltipMatch = remaining.match(/^(#showtooltip)(\s+.+)?$/);
  if (showtooltipMatch) {
    let nextIndex = keyIndex;
    const nodes: Array<ReactNode> = [
      <span key={nextIndex++} className={macroTokenColors.showtooltip}>
        {showtooltipMatch[1]}
      </span>,
    ];
    if (showtooltipMatch[2]) {
      nodes.push(
        <span key={nextIndex++} className={macroTokenColors.spellName}>
          {showtooltipMatch[2]}
        </span>,
      );
    }
    return { nodes, consumed: remaining.length, keyIndex: nextIndex };
  }

  const showcooldownMatch = remaining.match(/^(#showcooldown)(\s+.+)?$/);
  if (showcooldownMatch) {
    let nextIndex = keyIndex;
    const nodes: Array<ReactNode> = [
      <span key={nextIndex++} className={macroTokenColors.showcooldown}>
        {showcooldownMatch[1]}
      </span>,
    ];
    if (showcooldownMatch[2]) {
      nodes.push(
        <span key={nextIndex++} className={macroTokenColors.spellName}>
          {showcooldownMatch[2]}
        </span>,
      );
    }
    return { nodes, consumed: remaining.length, keyIndex: nextIndex };
  }

  const commandMatch = remaining.match(/^(\/\w+)/);
  if (commandMatch) {
    let nextIndex = keyIndex;
    return {
      nodes: [
        <span key={nextIndex++} className={macroTokenColors.command}>
          {commandMatch[1]}
        </span>,
      ],
      consumed: commandMatch[0].length,
      keyIndex: nextIndex,
    };
  }

  const conditionalMatch = remaining.match(/^(\[[^\]]*\])/);
  if (conditionalMatch) {
    let nextIndex = keyIndex;
    return {
      nodes: [
        <span key={nextIndex++} className={macroTokenColors.conditional}>
          {conditionalMatch[1]}
        </span>,
      ],
      consumed: conditionalMatch[0].length,
      keyIndex: nextIndex,
    };
  }

  const toggleMatch = remaining.match(/^(!)/);
  if (toggleMatch) {
    let nextIndex = keyIndex;
    return {
      nodes: [
        <span key={nextIndex++} className={macroTokenColors.toggle}>
          {toggleMatch[1]}
        </span>,
      ],
      consumed: toggleMatch[0].length,
      keyIndex: nextIndex,
    };
  }

  const textMatch = remaining.match(/^([^#/[!]+)/);
  if (textMatch) {
    let nextIndex = keyIndex;
    return {
      nodes: [
        <span key={nextIndex++} className={macroTokenColors.text}>
          {textMatch[1]}
        </span>,
      ],
      consumed: textMatch[0].length,
      keyIndex: nextIndex,
    };
  }

  let nextIndex = keyIndex;
  return {
    nodes: [
      <span key={nextIndex++} className={macroTokenColors.fallback}>
        {remaining[0]}
      </span>,
    ],
    consumed: 1,
    keyIndex: nextIndex,
  };
}

function renderMacroLine(line: string, lineIndex: number) {
  const parts: Array<ReactNode> = [];
  let remaining = line;
  let keyIndex = 0;

  while (remaining.length > 0) {
    const result = parseNextToken(remaining, keyIndex);
    parts.push(...result.nodes);
    keyIndex = result.keyIndex;
    remaining = remaining.slice(result.consumed);
  }

  return (
    <div key={lineIndex} className="leading-relaxed">
      {parts.length > 0 ? parts : "\u00A0"}
    </div>
  );
}

function highlightMacroSyntax(macro: string): Array<ReactNode> {
  const lines = macro.split("\n");

  return lines.map((line, lineIndex) => renderMacroLine(line, lineIndex));
}

export function MacroCard({ name, spec, macro }: MacroCardProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timeout = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timeout);
  }, [copied]);

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg bg-card/60 p-4 ring-1 ring-border">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold tracking-tight text-foreground">
            {name}
          </h4>
          {spec && <p className="text-xs text-muted-foreground">{spec}</p>}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={() => {
            navigator.clipboard.writeText(macro).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        >
          {copied ? <IconCheck /> : <IconCopy />}
          {/* Both labels share one cell, so the button keeps the wider one's width */}
          <span className="grid justify-items-center">
            <span
              className={cn("col-start-1 row-start-1", copied && "invisible")}
            >
              Copy
            </span>
            <span
              className={cn("col-start-1 row-start-1", !copied && "invisible")}
            >
              Copied
            </span>
          </span>
        </Button>
      </div>

      <pre className="scrollbar-hidden min-w-0 overflow-x-auto rounded-md bg-muted/60 px-3 py-2 font-mono text-[0.8125rem] whitespace-pre text-foreground">
        {highlightMacroSyntax(macro)}
      </pre>
    </div>
  );
}
