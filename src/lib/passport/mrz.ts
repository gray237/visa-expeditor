export type MrzResult = {
  format: "TD3" | "TD1" | "UNKNOWN";
  documentType?: string;
  issuingCountry?: string;
  surname?: string;
  givenNames?: string;
  passportNumber?: string;
  passportNumberCheckDigit?: string;
  nationality?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  dateOfBirthCheckDigit?: string;
  sex?: string;
  expiryDate?: string; // YYYY-MM-DD
  expiryDateCheckDigit?: string;
  personalNumber?: string;
  personalNumberCheckDigit?: string;
  compositeCheckDigit?: string;
  placeOfBirth?: string; // heuristic / from MRZ optional data when present
  mrzLines: string[];
  rawText: string;
  warnings: string[];
};

const WEIGHTS = [7, 3, 1];

function charValue(ch: string): number {
  if (ch >= "0" && ch <= "9") return ch.charCodeAt(0) - 48;
  if (ch >= "A" && ch <= "Z") return ch.charCodeAt(0) - 55;
  if (ch === "<") return 0;
  return 0;
}

export function checkDigit(value: string): string {
  let sum = 0;
  for (let i = 0; i < value.length; i++) {
    sum += charValue(value[i]!) * WEIGHTS[i % 3]!;
  }
  return String(sum % 10);
}

function cleanMrzText(text: string): string[] {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9<\n\r ]/g, " ")
    .split(/[\n\r]+/)
    .map((l) => l.replace(/\s+/g, "").trim())
    .filter((l) => l.length >= 30 && /[<0-9]/.test(l));
}

function formatDate(value: string, kind: "dob" | "expiry"): string | undefined {
  if (!/^\d{6}$/.test(value)) return undefined;
  const yy = Number(value.slice(0, 2));
  const mm = value.slice(2, 4);
  const dd = value.slice(4, 6);
  const m = Number(mm);
  const d = Number(dd);
  if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
  const currentYY = new Date().getFullYear() % 100;
  let century = 1900;
  if (kind === "expiry") {
    century = yy <= currentYY + 25 ? 2000 : 1900;
  } else {
    century = yy > currentYY ? 1900 : 2000;
  }
  const year = century + yy;
  return `${year}-${mm}-${dd}`;
}

function parseNames(field: string): { surname?: string; givenNames?: string } {
  const [surnameRaw, givenRaw] = field.split("<<");
  const surname = surnameRaw?.replace(/<+/g, " ").trim() || undefined;
  const givenNames = givenRaw?.replace(/<+/g, " ").trim() || undefined;
  return { surname, givenNames };
}

function validCheck(value: string, digit: string | undefined) {
  if (!digit || !/^\d$/.test(digit)) return undefined;
  return checkDigit(value) === digit;
}

function parseTD3(lines: string[], rawText: string): MrzResult {
  const [l1, l2] = lines.map((l) => l.padEnd(44, "<").slice(0, 44)) as [string, string];
  const warnings: string[] = [];
  const documentType = l1.slice(0, 2).replace(/</g, "").trim() || undefined;
  const issuingCountry = l1.slice(2, 5).replace(/</g, "") || undefined;
  const names = parseNames(l1.slice(5));
  const passportNumber = l2.slice(0, 9).replace(/</g, "") || undefined;
  const passportNumberCheckDigit = l2.slice(9, 10);
  const nationality = l2.slice(10, 13).replace(/</g, "") || undefined;
  const dobRaw = l2.slice(13, 19);
  const dobCheck = l2.slice(19, 20);
  const sex = l2.slice(20, 21).replace(/</g, "") || undefined;
  const expRaw = l2.slice(21, 27);
  const expCheck = l2.slice(27, 28);
  const personalNumberRaw = l2.slice(28, 42);
  const personalNumber = personalNumberRaw.replace(/<+$/g, "").replace(/</g, "") || undefined;
  const personalNumberCheckDigit = l2.slice(42, 43);
  const compositeCheckDigit = l2.slice(43, 44);

  const dateOfBirth = formatDate(dobRaw, "dob");
  const expiryDate = formatDate(expRaw, "expiry");

  if (validCheck(l2.slice(0, 9), passportNumberCheckDigit) === false) warnings.push("Passport number check digit mismatch.");
  if (validCheck(dobRaw, dobCheck) === false) warnings.push("Date of birth check digit mismatch.");
  if (validCheck(expRaw, expCheck) === false) warnings.push("Expiry date check digit mismatch.");
  if (personalNumber && validCheck(personalNumberRaw, personalNumberCheckDigit) === false) warnings.push("Personal number check digit mismatch.");
  const composite = l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43);
  if (validCheck(composite, compositeCheckDigit) === false) warnings.push("Composite check digit mismatch.");

  const placeOfBirth = personalNumber && /[A-Z]{3,}/.test(personalNumber) ? personalNumber : undefined;
  if (!placeOfBirth) warnings.push("Place of birth is not encoded in standard passport MRZ; enter/verify manually if needed.");

  return {
    format: "TD3",
    documentType,
    issuingCountry,
    ...names,
    passportNumber,
    passportNumberCheckDigit,
    nationality,
    dateOfBirth,
    dateOfBirthCheckDigit: dobCheck,
    sex,
    expiryDate,
    expiryDateCheckDigit: expCheck,
    personalNumber,
    personalNumberCheckDigit,
    compositeCheckDigit,
    placeOfBirth,
    mrzLines: lines,
    rawText,
    warnings,
  };
}

function parseTD1(lines: string[], rawText: string): MrzResult {
  const [l1, l2, l3] = lines.map((l) => l.padEnd(30, "<").slice(0, 30)) as [string, string, string];
  const warnings: string[] = [];
  const documentType = l1.slice(0, 2).replace(/</g, "").trim() || undefined;
  const issuingCountry = l1.slice(2, 5).replace(/</g, "") || undefined;
  const passportNumber = l1.slice(5, 14).replace(/</g, "") || undefined;
  const passportNumberCheckDigit = l1.slice(14, 15);
  const personalNumber = l1.slice(15, 30).replace(/<+$/g, "").replace(/</g, "") || undefined;
  const dobRaw = l2.slice(0, 6);
  const dobCheck = l2.slice(6, 7);
  const sex = l2.slice(7, 8).replace(/</g, "") || undefined;
  const expRaw = l2.slice(8, 14);
  const expCheck = l2.slice(14, 15);
  const nationality = l2.slice(15, 18).replace(/</g, "") || undefined;
  const compositeCheckDigit = l2.slice(29, 30);
  const names = parseNames(l3);
  const dateOfBirth = formatDate(dobRaw, "dob");
  const expiryDate = formatDate(expRaw, "expiry");

  if (validCheck(l1.slice(5, 14), passportNumberCheckDigit) === false) warnings.push("Document number check digit mismatch.");
  if (validCheck(dobRaw, dobCheck) === false) warnings.push("Date of birth check digit mismatch.");
  if (validCheck(expRaw, expCheck) === false) warnings.push("Expiry date check digit mismatch.");
  const composite = l1.slice(5, 30) + l2.slice(0, 7) + l2.slice(8, 15) + l2.slice(18, 29);
  if (validCheck(composite, compositeCheckDigit) === false) warnings.push("Composite check digit mismatch.");

  const placeOfBirth = personalNumber && /[A-Z]{3,}/.test(personalNumber) ? personalNumber : undefined;
  if (!placeOfBirth) warnings.push("Place of birth is not encoded in standard MRZ; enter/verify manually if needed.");

  return {
    format: "TD1",
    documentType,
    issuingCountry,
    ...names,
    passportNumber,
    passportNumberCheckDigit,
    nationality,
    dateOfBirth,
    dateOfBirthCheckDigit: dobCheck,
    sex,
    expiryDate,
    expiryDateCheckDigit: expCheck,
    personalNumber,
    compositeCheckDigit,
    placeOfBirth,
    mrzLines: lines,
    rawText,
    warnings,
  };
}

export function parseMrz(text: string): MrzResult {
  const rawText = text;
  const lines = cleanMrzText(text);
  const td3 = lines.filter((l) => l.length >= 40 && l.length <= 46).map((l) => l.padEnd(44, "<").slice(0, 44));
  if (td3.length >= 2) {
    let pair: [string, string] = [td3[0]!, td3[1]!];
    for (let i = 0; i < td3.length - 1; i++) {
      const a = td3[i]!;
      const b = td3[i + 1]!;
      if (a.startsWith("P") || a.startsWith("V") || /</.test(a)) { pair = [a, b]; break; }
    }
    return parseTD3(pair, rawText);
  }
  const td1 = lines.filter((l) => l.length >= 28 && l.length <= 32).map((l) => l.padEnd(30, "<").slice(0, 30));
  if (td1.length >= 3) {
    return parseTD1(td1.slice(0, 3), rawText);
  }
  return { format: "UNKNOWN", mrzLines: lines, rawText, warnings: ["No valid MRZ lines detected. Try a clearer image of the passport MRZ zone."] };
}

export function extractPlaceOfBirthHeuristic(text: string): string | undefined {
  const lines = text.split(/[\n\r]+/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const m = line.match(/(?:place of birth|lieu de naissance|lugar de nacimiento)[:\s]+(.+)/i);
    if (m?.[1]) return m[1].trim().replace(/\s{2,}/g, " ").slice(0, 120);
    if (/place of birth|lieu de naissance|lugar de nacimiento/i.test(line) && lines[i + 1]) {
      return lines[i + 1]!.replace(/\s{2,}/g, " ").slice(0, 120);
    }
  }
  return undefined;
}
