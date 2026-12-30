import nodemailer from "nodemailer";
import type { SmtpConfig } from "./smtp";

export type OutboundMail = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

const SERVER_TIMEOUT_MS = 15 * 1000;
const IMPLICIT_TLS_PORT = 465;

export const sendMail = async (
  config: SmtpConfig,
  mail: OutboundMail,
  timeoutMs = SERVER_TIMEOUT_MS,
): Promise<void> => {
  const auth =
    config.user === null
      ? undefined
      : { user: config.user, pass: config.password ?? "" };
  const usesImplicitTls = config.port === IMPLICIT_TLS_PORT;
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: usesImplicitTls,
    // Never send the password in clear, even to a server that offers no TLS.
    requireTLS: auth !== undefined && !usesImplicitTls,
    auth,
    connectionTimeout: timeoutMs,
    greetingTimeout: timeoutMs,
    socketTimeout: timeoutMs,
  });
  await transport.sendMail({
    from: config.from,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
};
