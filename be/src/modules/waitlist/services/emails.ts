import type { WaitlistRole } from "../../../db/schema";
import { escapeHtml, solePage, type MailContent } from "../../../utils/mail/layout";

export type WaitlistNotice = {
  email: string;
  role: WaitlistRole;
  ref: string | null;
  consentedAt: Date;
};

const roleLabel = (role: WaitlistRole): string => {
  if (role === "coach") {
    return "Coach o PT";
  }
  return "Atleta";
};

export const buildNoticeMail = (notice: WaitlistNotice): MailContent => {
  const referral = notice.ref ?? "nessuno";
  const role = roleLabel(notice.role);
  const subject = "Nuova iscrizione alla lista d'attesa";
  const text = [
    "Nuova iscrizione alla lista d'attesa.",
    "",
    `Email: ${notice.email}`,
    `Ruolo: ${role}`,
    `Codice invito: ${referral}`,
    `Consenso: ${notice.consentedAt.toISOString()}`,
  ].join("\n");
  const html = solePage(`
    <p style="margin:0 0 18px;font-size:22px;font-weight:800;letter-spacing:-0.03em;">tracci<span style="color:#A33A12;">a</span></p>
    <h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;">Nuova iscrizione</h1>
    <p style="margin:0 0 8px;"><b>Email</b><br>${escapeHtml(notice.email)}</p>
    <p style="margin:0 0 8px;"><b>Ruolo</b><br>${escapeHtml(role)}</p>
    <p style="margin:0 0 8px;"><b>Codice invito</b><br>${escapeHtml(referral)}</p>
    <p style="margin:0;"><b>Consenso</b><br>${escapeHtml(notice.consentedAt.toISOString())}</p>
  `);
  return { subject, text, html };
};
