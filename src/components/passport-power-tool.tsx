"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe2 } from "lucide-react";
import { PassportSelector } from "@/components/passport-selector";
import { usePassport } from "@/components/providers/passport-provider";
import { useVisaRecords } from "@/components/use-visa-records";
import { countryName } from "@/lib/countries";
import type { VisaSummaryRecord } from "@/data/visa";
import { StatusPalette, ExpandableSearch } from "@/components/visa-status-ui";

type GroupKey = "visaFree" | "electronic" | "visaRequired" | "unknown";

function groupFor(status: VisaSummaryRecord["status"]): GroupKey {
  if (status === "visa_free" || status === "freedom_of_movement") return "visaFree";
  if (status === "evisa" || status === "eta" || status === "visa_on_arrival") return "electronic";
  if (status === "visa_required" || status === "travel_permit" || status === "not_admitted") return "visaRequired";
  return "unknown";
}

export function PassportPowerTool({
  initialPassport,
  initialRecords,
  totalDestinations,
}: {
  initialPassport: string;
  initialRecords: VisaSummaryRecord[];
  totalDestinations: number;
}) {
  const t = useTranslations("tools.passportPowerPage");
  const locale = useLocale();
  const { passport, setPassport } = usePassport();
  const records = useVisaRecords(passport, initialPassport, initialRecords);
  const [filter, setFilter] = useState<GroupKey>("visaFree");
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const g: Record<GroupKey, VisaSummaryRecord[]> = { visaFree: [], electronic: [], visaRequired: [], unknown: [] };
    for (const r of records) g[groupFor(r.status)].push(r);
    for (const k of Object.keys(g) as GroupKey[]) {
      g[k].sort((a, b) => countryName(a.destination, locale).localeCompare(countryName(b.destination, locale), locale));
    }
    return g;
  }, [records, locale]);

  const accessScore = groups.visaFree.length + groups.electronic.length;
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = groups[filter];
    if (!needle) return list;
    return list.filter((r) => countryName(r.destination, locale).toLowerCase().includes(needle) || r.destination.toLowerCase().includes(needle));
  }, [groups, filter, q, locale]);

  const stats = [
    { key: "visaFree" as const, value: groups.visaFree.length, color: "var(--status-ok)" },
    { key: "electronic" as const, value: groups.electronic.length, color: "var(--status-info)" },
    { key: "visaRequired" as const, value: groups.visaRequired.length, color: "var(--status-warn)" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <section className="h-fit rounded-3xl border border-[#0F2444]/10 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6D3F]" strokeWidth={1.75} />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#161B22] sm:text-2xl">{t("form.heading")}</h2>
            <p className="mt-1 font-body text-sm text-[#161B22]/65">{t("form.description")}</p>
          </div>
        </div>
        <div className="mt-6 rounded-2xl border border-[#0F2444]/10 bg-[#F5F6F4] p-1.5">
          <PassportSelector value={passport} onChange={setPassport} variant="field" />
        </div>
        <div className="mt-6 rounded-2xl bg-[#0F2444] p-5 text-[#F5F6F4]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#F5F6F4]/60">{t("score.label")}</p>
          <p className="mt-2 font-display text-4xl font-semibold">{accessScore}</p>
          <p className="mt-1 font-body text-sm text-[#F5F6F4]/70">{t("score.outOf", { total: totalDestinations })}</p>
          <p className="mt-3 font-body text-xs leading-relaxed text-[#F5F6F4]/55">{t("score.note")}</p>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.key} className="rounded-xl border border-[#0F2444]/10 p-3 text-center">
              <p className="font-display text-2xl font-semibold" style={{ color: s.color }}>{s.value}</p>
              <p className="mt-1 font-body text-[11px] leading-tight text-[#161B22]/60">{t(`groups.${s.key}`)}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 font-body text-xs leading-relaxed text-[#161B22]/55">{t("disclaimer")}</p>
      </section>

      <section className="rounded-3xl border border-[#0F2444]/10 bg-white p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-[#161B22] sm:text-2xl">{t("result.heading")}</h2>
        <p className="mt-1 font-body text-sm text-[#161B22]/65">{t("result.description")}</p>
        <div className="mt-4 flex items-center justify-between gap-3 border-b border-[#0F2444]/10 pb-4">
          <div className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <StatusPalette compact />
          </div>
          <div className="shrink-0">
            <ExpandableSearch value={q} onChange={setQ} placeholder="Search destinations" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(["visaFree", "electronic", "visaRequired", "unknown"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-full px-3.5 py-2 font-body text-xs font-semibold transition-colors ${
                filter === k ? "bg-[#0F2444] text-[#F5F6F4]" : "bg-[#0F2444]/5 text-[#161B22]/70 hover:bg-[#0F2444]/10"
              }`}
            >
              {t(`groups.${k}`)} ({groups[k].length})
            </button>
          ))}
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {shown.map((r) => (
            <li key={r.destination} className="flex items-center justify-between rounded-xl border border-[#0F2444]/8 px-3 py-2.5">
              <span className="font-body text-sm text-[#161B22]">{countryName(r.destination, locale)}</span>
              {r.maxStayDays ? (
                <span className="font-mono text-[11px] text-[#161B22]/50">{r.maxStayDays}d</span>
              ) : null}
            </li>
          ))}
        </ul>
        {shown.length === 0 && <p className="mt-6 font-body text-sm text-[#161B22]/60">{t("result.empty")}</p>}
      </section>
    </div>
  );
}
