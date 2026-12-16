"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Camera, Copy, Eraser, Loader2, Save, ScanLine } from "lucide-react";
import { parseMrz, extractPlaceOfBirthHeuristic, type MrzResult } from "@/lib/passport/mrz";
import { savePassportExtraction } from "@/lib/admin/actions";

type FieldKey =
  | "documentType" | "issuingCountry" | "surname" | "givenNames" | "passportNumber"
  | "nationality" | "dateOfBirth" | "sex" | "expiryDate" | "personalNumber" | "placeOfBirth";

const EMPTY: Record<FieldKey, string> = {
  documentType: "", issuingCountry: "", surname: "", givenNames: "", passportNumber: "",
  nationality: "", dateOfBirth: "", sex: "", expiryDate: "", personalNumber: "", placeOfBirth: "",
};

export function PassportExtractor() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [rawMrz, setRawMrz] = useState("");
  const [result, setResult] = useState<MrzResult | null>(null);
  const [fields, setFields] = useState<Record<FieldKey, string>>(EMPTY);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const warnings = result?.warnings ?? [];

  function setField(key: FieldKey, value: string) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  async function onFile(file: File) {
    setBusy(true);
    setSavedMsg("");
    setStatus("Loading OCR engine...");
    setImageUrl(URL.createObjectURL(file));
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status) setStatus(`${m.status}${typeof m.progress === "number" ? ` (${Math.round(m.progress * 100)}%)` : ""}`);
        },
      });
      await worker.setParameters({
        tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
      } as never);
      setStatus("Reading MRZ...");
      const mrzPass = await worker.recognize(file);
      const mrzText = mrzPass.data.text || "";
      await worker.setParameters({ tessedit_char_whitelist: "" } as never);
      setStatus("Reading visual zone...");
      const fullPass = await worker.recognize(file);
      await worker.terminate();

      const parsed = parseMrz(mrzText);
      const pob = extractPlaceOfBirthHeuristic(fullPass.data.text || "") ?? parsed.placeOfBirth;
      const merged: MrzResult = { ...parsed, placeOfBirth: pob ?? parsed.placeOfBirth, rawText: [mrzText, "\n---\n", fullPass.data.text].join("") };
      setResult(merged);
      setRawMrz(merged.mrzLines.join("\n") || mrzText.trim());
      setFields({
        documentType: merged.documentType ?? "",
        issuingCountry: merged.issuingCountry ?? "",
        surname: merged.surname ?? "",
        givenNames: merged.givenNames ?? "",
        passportNumber: merged.passportNumber ?? "",
        nationality: merged.nationality ?? "",
        dateOfBirth: merged.dateOfBirth ?? "",
        sex: merged.sex ?? "",
        expiryDate: merged.expiryDate ?? "",
        personalNumber: merged.personalNumber ?? "",
        placeOfBirth: merged.placeOfBirth ?? "",
      });
      setStatus(parsed.format === "UNKNOWN" ? "No MRZ detected. You can paste MRZ manually below." : `Extracted ${parsed.format} MRZ. Verify fields before use.`);
    } catch (e) {
      setStatus(`Extraction failed: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setBusy(false);
    }
  }

  function onManualMrzParse() {
    const parsed = parseMrz(rawMrz);
    setResult(parsed);
    setFields((f) => ({
      ...f,
      documentType: parsed.documentType ?? f.documentType,
      issuingCountry: parsed.issuingCountry ?? f.issuingCountry,
      surname: parsed.surname ?? f.surname,
      givenNames: parsed.givenNames ?? f.givenNames,
      passportNumber: parsed.passportNumber ?? f.passportNumber,
      nationality: parsed.nationality ?? f.nationality,
      dateOfBirth: parsed.dateOfBirth ?? f.dateOfBirth,
      sex: parsed.sex ?? f.sex,
      expiryDate: parsed.expiryDate ?? f.expiryDate,
      personalNumber: parsed.personalNumber ?? f.personalNumber,
      placeOfBirth: parsed.placeOfBirth ?? f.placeOfBirth,
    }));
    setStatus(parsed.format === "UNKNOWN" ? "No valid MRZ detected." : `Parsed ${parsed.format} MRZ.`);
  }

  function clearAll() {
    setResult(null);
    setRawMrz("");
    setFields(EMPTY);
    setImageUrl(null);
    setStatus("");
    setSavedMsg("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function copyJson() {
    const payload = { ...fields, mrzLines: result?.mrzLines ?? rawMrz.split("\n").filter(Boolean), warnings };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setSavedMsg("Copied JSON.");
  }

  const canSave = useMemo(() => Boolean(fields.passportNumber || fields.surname || rawMrz.trim()), [fields, rawMrz]);

  return (
    <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8925A]">Admin tool</p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#161B22]">Passport data extractor</h2>
          <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed text-[#161B22]/65">
            Upload a passport image (MRZ zone). One click extracts MRZ fields and attempts place of birth from the visual zone. Verify manually before use. No document image is stored.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
          <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-[#0F2444] px-4 py-2.5 font-body text-sm font-semibold text-[#F5F6F4] disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {busy ? "Extracting..." : "Upload & extract"}
          </button>
          <button type="button" onClick={clearAll} className="inline-flex items-center gap-2 rounded-xl border border-[#0F2444]/15 px-4 py-2.5 font-body text-sm font-semibold text-[#0F2444]">
            <Eraser className="h-4 w-4" /> Clear
          </button>
        </div>
      </div>

      {status && <p className="mt-4 rounded-xl bg-[#0F2444]/[0.03] px-4 py-3 font-body text-sm text-[#161B22]/75">{status}</p>}
      {warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#B8925A]/30 bg-[#B8925A]/[0.06] px-4 py-3">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-[#8A6328]">Warnings</p>
          <ul className="mt-2 list-disc pl-5 font-body text-sm text-[#161B22]/75">
            {warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <label className="block font-body text-xs font-semibold uppercase tracking-wide text-[#161B22]/55">Preview</label>
          <div className="mt-2 flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#0F2444]/20 bg-[#F5F6F4]">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob URL preview; next/image does not optimize local object URLs.
              <img src={imageUrl} alt="Passport preview" className="max-h-72 w-full object-contain" />
            ) : <div className="p-6 text-center font-body text-sm text-[#161B22]/45"><ScanLine className="mx-auto mb-2 h-8 w-8" />Upload passport image</div>}
          </div>

          <label className="mt-4 block font-body text-xs font-semibold uppercase tracking-wide text-[#161B22]/55">MRZ (editable)</label>
          <textarea value={rawMrz} onChange={(e) => setRawMrz(e.target.value)} rows={4} className="mt-2 w-full rounded-xl border border-[#0F2444]/15 bg-white px-3 py-2 font-mono text-xs text-[#161B22] outline-none focus:border-[#0F2444]" placeholder={"P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10"} />
          <button type="button" onClick={onManualMrzParse} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#0F2444]/15 px-3 py-2 font-body text-sm font-semibold text-[#0F2444]">
            <ScanLine className="h-4 w-4" /> Parse MRZ text
          </button>
        </div>

        <div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {([
              ["surname", "Surname"],
              ["givenNames", "Given names"],
              ["passportNumber", "Passport number"],
              ["nationality", "Nationality (ISO3)"],
              ["issuingCountry", "Issuing country (ISO3)"],
              ["dateOfBirth", "Date of birth (YYYY-MM-DD)"],
              ["sex", "Sex"],
              ["expiryDate", "Expiry date (YYYY-MM-DD)"],
              ["placeOfBirth", "Place of birth (verify)"],
              ["personalNumber", "Personal/optional number"],
              ["documentType", "Document type"],
            ] as [FieldKey, string][]).map(([key, label]) => (
              <label key={key} className={key === "placeOfBirth" || key === "givenNames" ? "sm:col-span-2" : ""}>
                <span className="block font-body text-xs font-semibold uppercase tracking-wide text-[#161B22]/55">{label}</span>
                <input value={fields[key]} onChange={(e) => setField(key, e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#0F2444]/15 bg-white px-3 py-2.5 font-body text-sm text-[#161B22] outline-none focus:border-[#0F2444]" />
              </label>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <form action={(fd) => { startTransition(async () => { await savePassportExtraction(fd); setSavedMsg("Saved extraction record."); }); }}>
              {(Object.keys(fields) as FieldKey[]).map((k) => <input key={k} type="hidden" name={k} value={fields[k]} />)}
              <input type="hidden" name="mrzLine1" value={result?.mrzLines[0] ?? ""} />
              <input type="hidden" name="mrzLine2" value={result?.mrzLines[1] ?? ""} />
              <input type="hidden" name="mrzLine3" value={result?.mrzLines[2] ?? ""} />
              <input type="hidden" name="rawMrzText" value={rawMrz.slice(0, 5000)} />
              <input type="hidden" name="extractionMethod" value="tesseract-mrz-v1" />
              <button type="submit" disabled={!canSave || isPending} className="inline-flex items-center gap-2 rounded-xl bg-[#1E5A3A] px-4 py-2.5 font-body text-sm font-semibold text-white disabled:opacity-50">
                <Save className="h-4 w-4" /> {isPending ? "Saving..." : "Save extraction"}
              </button>
            </form>
            <button type="button" onClick={() => void copyJson()} className="inline-flex items-center gap-2 rounded-xl border border-[#0F2444]/15 px-4 py-2.5 font-body text-sm font-semibold text-[#0F2444]">
              <Copy className="h-4 w-4" /> Copy JSON
            </button>
          </div>
          {savedMsg && <p className="mt-3 font-body text-sm text-[#1E5A3A]">{savedMsg}</p>}
        </div>
      </div>
    </div>
  );
}
