import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import express, { type RequestHandler } from "express";
import { authRateLimit } from "./authRateLimit";

const MAX_ATTEMPTS = 10;

describe("authRateLimit", () => {
  let server: Server;
  let baseUrl = "";

  const asSignedInUser: RequestHandler = (req, _res, next) => {
    Object.assign(req, { user: { id: 7 } });
    next();
  };
  const accept: RequestHandler = (_req, res) => {
    res.status(204).end();
  };

  const statusesOf = async (method: string, paths: string[]): Promise<number[]> => {
    const statuses: number[] = [];
    for (const path of paths) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "same@example.com" }),
      });
      statuses.push(response.status);
    }
    return statuses;
  };

  before(async () => {
    const router = express.Router();
    router.post("/login", authRateLimit, accept);
    router.post("/register", authRateLimit, accept);
    router.delete("/account", asSignedInUser, authRateLimit, accept);

    server = express().use(express.json()).use("/api/auth", router).listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/auth`;
  });

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  for (const { method, name } of [
    { method: "POST", name: "login" },
    { method: "DELETE", name: "account" },
  ]) {
    it(`counts every spelling of /${name} together`, async () => {
      const spellings = [`/${name}`, `/${name}/`, `/${name.toUpperCase()}`, `/${name.toUpperCase()}/`];
      const paths = Array.from({ length: MAX_ATTEMPTS }, (_, index) => spellings[index % spellings.length]);

      assert.deepEqual(await statusesOf(method, paths), Array(MAX_ATTEMPTS).fill(204));
      assert.deepEqual(await statusesOf(method, spellings), Array(spellings.length).fill(429));
    });
  }

  it("counts each route apart", async () => {
    assert.deepEqual(await statusesOf("POST", ["/register"]), [204]);
  });
});
