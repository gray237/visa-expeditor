"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { requireDb } from "@/lib/db";
import { getAdminSessionEmail } from "@/lib/auth/isAdmin";

async function requireAdmin() {
  const { email, isAdmin } = await getAdminSessionEmail();
  if (!isAdmin || !email) throw new Error("Unauthorized");
  return email;
}

const APP_STATUSES = ["received", "in_review", "submitted", "decision", "delivered", "closed"] as const;
const CONTACT_STATUSES = ["new", "in_review", "replied", "closed", "spam"] as const;

export async function updateApplicationStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("adminNote") ?? "").trim().slice(0, 5000);
  if (!id || !APP_STATUSES.includes(status as (typeof APP_STATUSES)[number])) return;
  const sql = requireDb();
  await sql`
    UPDATE visa_applications
    SET status = ${status}, admin_note = ${adminNote || null}, updated_at = NOW()
    WHERE id = ${id}::uuid
  `;
  const locale = await getLocale();
  revalidatePath(`/${locale}/admin`);
}

export async function updateContactStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("adminNote") ?? "").trim().slice(0, 5000);
  if (!id || !CONTACT_STATUSES.includes(status as (typeof CONTACT_STATUSES)[number])) return;
  const sql = requireDb();
  await sql`
    UPDATE contact_messages
    SET status = ${status}, admin_note = ${adminNote || null}, updated_at = NOW()
    WHERE id = ${id}::uuid
  `;
  const locale = await getLocale();
  revalidatePath(`/${locale}/admin`);
}

export async function savePassportExtraction(formData: FormData) {
  const adminEmail = await requireAdmin();
  const sql = requireDb();
  const v = (k: string) => {
    const val = String(formData.get(k) ?? "").trim();
    return val || null;
  };
  await sql`
    INSERT INTO passport_extractions (
      extracted_by_email, document_type, issuing_country, surname, given_names,
      passport_number, nationality, date_of_birth, sex, expiry_date,
      personal_number, place_of_birth, mrz_line_1, mrz_line_2, mrz_line_3,
      extraction_method, raw_mrz_text
    ) VALUES (
      ${adminEmail}, ${v("documentType")}, ${v("issuingCountry")}, ${v("surname")}, ${v("givenNames")},
      ${v("passportNumber")}, ${v("nationality")}, ${v("dateOfBirth")}, ${v("sex")}, ${v("expiryDate")},
      ${v("personalNumber")}, ${v("placeOfBirth")}, ${v("mrzLine1")}, ${v("mrzLine2")}, ${v("mrzLine3")},
      ${v("extractionMethod") ?? "mrz-ocr"}, ${v("rawMrzText")}
    )
  `;
  const locale = await getLocale();
  revalidatePath(`/${locale}/admin`);
}
