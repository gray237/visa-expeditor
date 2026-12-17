"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

export const STATUS_META = {
  visaFree: { label: "Visa-free", color: "var(--status-ok)", bg: "rgba(0,112,60,0.10)" },
  electronic: { label: "eVisa / ETA", color: "var(--status-info)", bg: "rgba(21,93,156,0.10)" },
  voa: { label: "Visa on arrival", color: "var(--status-warn)", bg: "var(--status-warn-bg)" },
  embassy: { label: "Embassy visa", color: "var(--status-warn)", bg: "var(--status-warn-bg)" },
} as const;

export type StatusKey = keyof typeof STATUS_META;

export function StatusPalette({ compact = false }: { compact?: boolean }) {
  const items = Object.entries(STATUS_META) as [StatusKey, (typeof STATUS_META)[StatusKey]][];
  return (
    <div className={`flex min-w-0 items-center gap-3 ${compact ? "gap-2" : ""}`} aria-label="Visa status legend">
      {items.map(([key, meta]) => (
        <span key={key} className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
          <span className={`font-body text-[#161B22]/75 ${compact ? "text-[11px]" : "text-xs"}`}>{meta.label}</span>
        </span>
      ))}
    </div>
  );
}

export function ExpandableSearch({
  value,
  onChange,
  placeholder = "Search destinations",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(Boolean(value));
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  return (
    <div className="flex items-center justify-end">
      <div
        className={`flex items-center overflow-hidden rounded-full border bg-white transition-all duration-200 ${
          open ? "w-44 border-[#0F2444]/15 px-2.5 sm:w-56" : "w-9 border-transparent"
        }`}
      >
        <button
          type="button"
          aria-label="Search"
          onClick={() => { if (open && !value) setOpen(false); else { setOpen(true); setTimeout(() => ref.current?.focus(), 0); } }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0F2444]/70 hover:bg-[#0F2444]/5 hover:text-[#0F2444]"
        >
          <Search className="h-4 w-4" />
        </button>
        <input
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`min-w-0 bg-transparent py-2 font-body text-sm text-[#161B22] outline-none placeholder:text-[#161B22]/40 ${open ? "w-full pr-1" : "w-0 p-0 opacity-0"}`}
          tabIndex={open ? 0 : -1}
          onBlur={() => { if (!value) setOpen(false); }}
        />
        {open && value && (
          <button type="button" aria-label="Clear" onClick={() => { onChange(""); ref.current?.focus(); }} className="shrink-0 p-1 text-[#161B22]/50 hover:text-[#161B22]">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function StatusBreakdownBar({
  counts,
  total,
}: {
  counts: { visaFree: number; electronic: number; voa: number; embassy: number };
  total: number;
}) {
  const [active, setActive] = useState<StatusKey | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setActive(null);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const items = (Object.keys(STATUS_META) as StatusKey[]).map((key) => {
    const count = counts[key] || 0;
    const pct = total > 0 ? (count / total) * 100 : 0;
    return { key, count, pct, meta: STATUS_META[key] };
  }).filter((i) => i.count > 0);

  return (
    <div ref={rootRef} className="relative mt-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#0F2444]/8">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-label={`${item.meta.label}: ${item.count} (${Math.round(item.pct)}%)`}
            onMouseEnter={() => setActive(item.key)}
            onFocus={() => setActive(item.key)}
            onClick={() => setActive((v) => (v === item.key ? null : item.key))}
            className="h-full min-w-[2px] transition-opacity hover:opacity-80 focus:outline-none"
            style={{ width: `${item.pct}%`, backgroundColor: item.meta.color }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-2 font-mono text-[10px] text-[#161B22]/45">
        <span>{total > 0 ? `${Math.round(((counts.visaFree || 0) / total) * 100)}% visa-free` : ""}</span>
        <span>{total > 0 ? `${Math.round(((counts.embassy || 0) / total) * 100)}% embassy` : ""}</span>
      </div>
      {active && (
        <div className="absolute left-0 top-full z-20 mt-2 w-max max-w-[220px] rounded-xl border border-[#0F2444]/10 bg-white p-3 shadow-lg">
          {(() => {
            const item = items.find((i) => i.key === active);
            if (!item) return null;
            return (
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.meta.color }} />
                  <span className="font-body text-xs font-semibold text-[#161B22]">{item.meta.label}</span>
                </div>
                <p className="mt-1 font-body text-xs text-[#161B22]/70">
                  {item.count} passports <span className="text-[#161B22]/45">({item.pct.toFixed(1)}%)</span>
                </p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
