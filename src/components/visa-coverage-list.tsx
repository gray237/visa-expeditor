"use client";

import { useMemo, useState } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { Link } from "@/i18n/navigation";
import { StatusBreakdownBar, StatusPalette, ExpandableSearch } from "@/components/visa-status-ui";

type Item = {
  destination: string;
  purpose: string;
  status: string;
  statusLabel: string;
  maxStayDays: number | null;
  maxStayLabel: string | null;
  visaTypeName: string | null;
  confidenceBadge: string;
  name: string;
  regionLabel: string;
  visaFree: number;
  electronic: number;
  voa: number;
  embassy: number;
  totalPassports: number;
};

type Group = { key: string; label: string; items: Item[] };

function ListFlagWatermark({ code }: { code: string }) {
  const Flag = Flags[code as keyof typeof Flags];
  if (!Flag) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-3 -right-3 z-[1] h-24 w-32 rotate-[-12deg] opacity-[0.10] dark:opacity-[0.14] [&>svg]:h-full [&>svg]:w-full [&>svg]:object-cover"
    >
      <Flag />
    </span>
  );
}

export function VisaCoverageList({
  groups,
  passport,
  heading,
  description,
  datasetBadge,
  noEntries,
}: {
  groups: Group[];
  passport: string;
  heading: string;
  description: string;
  datasetBadge: string;
  noEntries: string;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((i) => i.name.toLowerCase().includes(needle) || i.destination.toLowerCase().includes(needle) || i.regionLabel.toLowerCase().includes(needle)),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, q]);

  const totalShown = filtered.reduce((n, g) => n + g.items.length, 0);

  return (
    <section className="mt-12" aria-labelledby="visa-list-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="visa-list-heading" className="font-display text-2xl font-semibold text-[#161B22] dark:text-[#F5F6F4]">
            {heading}
          </h2>
          <p className="mt-1 text-sm text-[#161B22]/70 dark:text-[#F5F6F4]/60">{description}</p>
        </div>
        <span className="rounded-full bg-[#B8925A]/10 px-3 py-1 text-xs font-semibold text-[#72572F] dark:text-[#E2C58F]">
          {datasetBadge}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-b border-[#0F2444]/10 pb-4 dark:border-white/10">
        <div className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <StatusPalette compact />
        </div>
        <div className="shrink-0">
          <ExpandableSearch value={q} onChange={setQ} placeholder="Search destinations" />
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-6 space-y-7">
          {filtered.map((group) => (
            <section key={group.key} aria-labelledby={`bucket-${group.key}`}>
              <h3 id={`bucket-${group.key}`} className="font-display text-lg font-semibold text-[#161B22] dark:text-[#F5F6F4]">
                {group.label}
              </h3>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                {group.items.map((item, index) => (
                  <li key={`${item.destination}-${item.purpose}`} className="reveal-card" style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}>
                    <Link
                      href={`/tools/visa-checker?passport=${passport}&to=${item.destination}&purpose=${item.purpose}`}
                      className="group relative flex h-full min-h-44 flex-col justify-between overflow-hidden rounded-2xl border border-[#0F2444]/10 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#B8925A]/60 hover:shadow-md dark:border-white/10 dark:bg-[#1a1b20]"
                    >
                      <ListFlagWatermark code={item.destination} />
                      <div className="relative z-10">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {item.regionLabel && (
                              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8A6D3F]">{item.regionLabel}</p>
                            )}
                            <span className="font-display text-base font-semibold text-[#161B22] dark:text-[#F5F6F4]">{item.name}</span>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#0F2444]/6 px-2.5 py-1 text-xs font-medium text-[#0F2444] dark:bg-white/10 dark:text-[#F5F6F4]">
                            {item.statusLabel}
                          </span>
                        </div>
                        {item.maxStayLabel && (
                          <p className="mt-1 text-xs text-[#161B22]/65 dark:text-[#F5F6F4]/65">{item.maxStayLabel}</p>
                        )}
                        {item.visaTypeName && (
                          <p className="mt-1 line-clamp-1 text-xs text-[#161B22]/60 dark:text-[#F5F6F4]/60">{item.visaTypeName}</p>
                        )}
                        <div className="mt-3 border-t border-[#0F2444]/8 pt-1 dark:border-white/10">
                          <StatusBreakdownBar
                            counts={{ visaFree: item.visaFree, electronic: item.electronic, voa: item.voa, embassy: item.embassy }}
                            total={item.totalPassports || item.visaFree + item.electronic + item.voa + item.embassy}
                          />
                        </div>
                      </div>
                      <span className="relative z-10 mt-3 inline-block w-fit rounded-full bg-[#B8925A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#72572F] dark:text-[#E2C58F]">
                        {item.confidenceBadge}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-2xl border border-[#0F2444]/10 p-5 text-sm text-[#161B22]/70 dark:border-white/10 dark:text-[#F5F6F4]/65">
          {q ? `No destinations match “${q}”.` : noEntries}
        </p>
      )}
      {q && totalShown > 0 && <p className="mt-4 font-body text-xs text-[#161B22]/50 dark:text-[#F5F6F4]/45">{totalShown} result{totalShown === 1 ? "" : "s"}</p>}
    </section>
  );
}
