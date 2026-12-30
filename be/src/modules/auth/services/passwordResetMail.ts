import { escapeHtml, solePage, type MailContent } from "../../../utils/mail/layout";

export const buildResetLink = (linkBase: string, token: string): string => {
  const link = new URL(linkBase);
  link.searchParams.set("token", token);

  return link.toString();
};

const formatHours = (hours: number): string => (hours === 1 ? "1 ora" : `${hours} ore`);

export const buildPasswordResetMail = (resetLink: string, expiresHours: number): MailContent => {
  const request = "Abbiamo ricevuto una richiesta per reimpostare la password del tuo account Traccia.";
  const validity = `Il link vale per ${formatHours(expiresHours)} e si può usare una volta sola.`;
  const notRequested = "Se non l'hai chiesto tu, ignora questa email: la password resta quella di prima.";
  const text = [request, "", "Scegli una nuova password:", resetLink, "", validity, notRequested].join("\n");
  const html = solePage(`
    <p style="margin:0 0 18px;font-size:22px;font-weight:800;letter-spacing:-0.03em;">tracci<span style="color:#A33A12;">a</span></p>
    <h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;">Reimposta la password</h1>
    <p style="margin:0 0 20px;">${request}</p>
    <p style="margin:0 0 20px;"><a href="${escapeHtml(resetLink)}" style="display:inline-block;padding:14px 22px;border-radius:999px;background:#A33A12;color:#FFFFFF;font-weight:700;text-decoration:none;">Scegli una nuova password</a></p>
    <p style="margin:0 0 8px;">${validity}</p>
    <p style="margin:0;">${notRequested}</p>
  `);

  return { subject: "Reimposta la password di Traccia", text, html };
};
