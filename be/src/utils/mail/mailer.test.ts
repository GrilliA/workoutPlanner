import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type AddressInfo, type Socket } from "node:net";
import { describe, it } from "node:test";
import { startSmtpInbox } from "../../e2e/smtpInbox";
import { sendMail } from "./mailer";
import type { SmtpConfig } from "./smtp";

const mail = { to: "someone@example.com", subject: "Hello", text: "Hello", html: "<p>Hello</p>" };

const localConfig = (port: number): SmtpConfig => ({
  host: "127.0.0.1",
  port,
  user: null,
  password: null,
  from: "traccia@example.com",
  notifyTo: null,
});

describe("sendMail", () => {
  it("gives up on a server that accepts the connection and never answers", { timeout: 3000 }, async (context) => {
    const sockets: Socket[] = [];
    const silentServer = createServer((socket) => {
      sockets.push(socket);
    });
    silentServer.listen(0, "127.0.0.1");
    await once(silentServer, "listening");
    context.after(() => {
      sockets.forEach((socket) => socket.destroy());
      silentServer.close();
    });

    const { port } = silentServer.address() as AddressInfo;
    await assert.rejects(sendMail(localConfig(port), mail, 100), { code: "ETIMEDOUT" });
  });

  it("does not sign in or send without TLS when there is an SMTP user", async (context) => {
    const inbox = await startSmtpInbox();
    context.after(() => inbox.close());
    const config = { ...localConfig(inbox.port), user: "traccia", password: "secret" };

    await assert.rejects(sendMail(config, mail), { code: "ETLS" });
    assert.equal(inbox.mailsTo(mail.to).length, 0);
  });

  it("sends without TLS to a server that needs no user", async (context) => {
    const inbox = await startSmtpInbox();
    context.after(() => inbox.close());

    await sendMail(localConfig(inbox.port), mail);
    assert.equal(inbox.mailsTo(mail.to).length, 1);
  });
});
