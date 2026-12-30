import { once } from "node:events";
import { createServer, type AddressInfo, type Socket } from "node:net";

export type ReceivedMail = {
  to: string;
  /** Headers and MIME parts, with quoted-printable decoded. */
  content: string;
};

const decodeQuotedPrintable = (raw: string): string => {
  const joinedLines = raw.replace(/=\r\n/g, "");
  const bytes = joinedLines.replace(/=([0-9A-F]{2})/g, (_match, hex: string) =>
    String.fromCharCode(parseInt(hex, 16)),
  );

  return Buffer.from(bytes, "latin1").toString("utf8");
};

/** A real SMTP server on a free local port: the e2e tests read what the API sends. */
export const startSmtpInbox = async () => {
  const mails: ReceivedMail[] = [];
  let rejectsRecipients = false;

  const handleConnection = (socket: Socket): void => {
    let buffered = "";
    let recipient = "";
    let isReadingContent = false;

    const reply = (line: string): void => {
      socket.write(`${line}\r\n`);
    };

    const handleCommand = (line: string): void => {
      const command = line.toUpperCase();

      if (command.startsWith("RCPT TO:")) {
        recipient = /<([^>]*)>/.exec(line)?.[1] ?? "";
        reply(rejectsRecipients ? `550 <${recipient}> mailbox unavailable` : "250 OK");
        return;
      }
      if (command === "DATA") {
        isReadingContent = true;
        reply("354 Go ahead");
        return;
      }
      if (command === "STARTTLS") {
        reply("502 No TLS here");
        return;
      }
      if (command === "QUIT") {
        reply("221 Bye");
        socket.end();
        return;
      }
      reply("250 OK");
    };

    const readContent = (): boolean => {
      const end = buffered.indexOf("\r\n.\r\n");
      if (end === -1) {
        return false;
      }
      mails.push({ to: recipient, content: decodeQuotedPrintable(buffered.slice(0, end)) });
      buffered = buffered.slice(end + 5);
      isReadingContent = false;
      reply("250 Queued");
      return true;
    };

    const readCommand = (): boolean => {
      const end = buffered.indexOf("\r\n");
      if (end === -1) {
        return false;
      }
      const line = buffered.slice(0, end);
      buffered = buffered.slice(end + 2);
      handleCommand(line);
      return true;
    };

    socket.setEncoding("latin1");
    socket.on("error", () => socket.destroy());
    socket.on("data", (chunk: string) => {
      buffered += chunk;
      let hasMore = true;
      while (hasMore) {
        hasMore = isReadingContent ? readContent() : readCommand();
      }
    });
    reply("220 localhost");
  };

  const server = createServer(handleConnection);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  return {
    port: (server.address() as AddressInfo).port,
    mailsTo: (email: string) => mails.filter((mail) => mail.to === email),
    setRejectsRecipients: (value: boolean) => {
      rejectsRecipients = value;
    },
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
};

export type SmtpInbox = Awaited<ReturnType<typeof startSmtpInbox>>;
