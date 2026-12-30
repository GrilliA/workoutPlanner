export type MailContent = {
  subject: string;
  text: string;
  html: string;
};

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The Sole look of every email: warm background, white card. `bodyHtml` must already be escaped. */
export const solePage = (bodyHtml: string): string => `<!doctype html>
<html lang="it">
  <body style="margin:0;background:#FFF8F1;color:#231A14;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF8F1;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:24px;">
            <tr>
              <td style="padding:32px 28px;font-size:16px;line-height:1.5;color:#231A14;">
                ${bodyHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
