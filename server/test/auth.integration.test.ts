import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import bcrypt from "bcrypt";
import { after, test } from "node:test";
import { prisma } from "../src/db/prisma.ts";

process.env["AUTH_ALLOWED_ORIGINS"] = "http://localhost:5174";

const { createApp } = await import("../src/app.ts");
const {
  InitialAdminAlreadyExistsError,
  provisionInitialAdmin,
} = await import("../src/auth/auth.service.ts");

const suffix = randomUUID();
const createdUserIds: string[] = [];
let server: Server | undefined;

after(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
  }

  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }

  await prisma.$disconnect();
});

test("authentication persists, authorizes, expires, and revokes sessions", async () => {
  const adminEmail = `t06-admin-${suffix}@gezar.test`;
  const customerEmail = `t06-customer-${suffix}@gezar.test`;
  const adminPassword = "valid-admin-password";
  const existingAdmin = await prisma.user.findFirst({
    where: { role: "admin" },
    select: { id: true },
  });
  let adminId: string;
  if (existingAdmin) {
    const testAdmin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        role: "admin",
      },
      select: { id: true },
    });
    adminId = testAdmin.id;
  } else {
    const provisionedAdmin = await provisionInitialAdmin(
      adminEmail,
      adminPassword,
    );
    adminId = provisionedAdmin.id;
  }
  createdUserIds.push(adminId);

  const customerPassword = "valid-customer-password";
  const customer = await prisma.user.create({
    data: {
      email: customerEmail,
      passwordHash: await bcrypt.hash(customerPassword, 10),
      role: "customer",
    },
    select: { id: true },
  });
  createdUserIds.push(customer.id);

  await assert.rejects(
    provisionInitialAdmin(`t06-second-admin-${suffix}@gezar.test`, "a-secure-test-password"),
    (error: unknown) => error instanceof InitialAdminAlreadyExistsError,
  );
  assert.equal(
    await prisma.user.findUnique({
      where: { email: `t06-second-admin-${suffix}@gezar.test` },
      select: { id: true },
    }),
    null,
  );

  server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server?.once("error", reject);
    server?.once("listening", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const trustedHeaders = {
    Origin: "http://localhost:5174",
    "Content-Type": "application/json",
  };

  const missingOriginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: customerEmail,
      password: customerPassword,
      context: "store",
    }),
  });
  assert.equal(missingOriginResponse.status, 403);
  assert.deepEqual(await missingOriginResponse.json(), {
    error: {
      code: "UNTRUSTED_ORIGIN",
      message: "This request origin is not allowed.",
    },
  });

  const invalidCredentialsResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: trustedHeaders,
    body: JSON.stringify({
      email: `unknown-${suffix}@gezar.test`,
      password: "wrong-password",
      context: "store",
    }),
  });
  assert.equal(invalidCredentialsResponse.status, 401);
  assert.deepEqual(await invalidCredentialsResponse.json(), {
    error: {
      code: "INVALID_CREDENTIALS",
      message: "Email or password is incorrect.",
    },
  });

  const customerAdminLoginResponse = await fetch(
    `${baseUrl}/api/auth/login`,
    {
      method: "POST",
      headers: trustedHeaders,
      body: JSON.stringify({
        email: customerEmail,
        password: customerPassword,
        context: "admin",
      }),
    },
  );
  assert.equal(customerAdminLoginResponse.status, 403);
  assert.equal(customerAdminLoginResponse.headers.get("set-cookie"), null);

  const adminLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: trustedHeaders,
    body: JSON.stringify({
      email: adminEmail,
      password: adminPassword,
      context: "admin",
    }),
  });
  assert.equal(adminLoginResponse.status, 200);
  const adminSetCookie = adminLoginResponse.headers.get("set-cookie");
  assert.ok(adminSetCookie);
  const adminTokenMatch = adminSetCookie.match(/gezar\.sid=([^;]+)/);
  assert.ok(adminTokenMatch);
  const adminToken = adminTokenMatch[1];
  assert.ok(adminToken);
  const authorizedAdminSession = await fetch(
    `${baseUrl}/api/admin/session`,
    {
      headers: { Cookie: `gezar.sid=${adminToken}` },
    },
  );
  assert.equal(authorizedAdminSession.status, 200);
  assert.deepEqual(await authorizedAdminSession.json(), {
    user: {
      id: adminId,
      email: adminEmail,
      role: "admin",
    },
  });

  const adminStoreLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: trustedHeaders,
    body: JSON.stringify({
      email: adminEmail,
      password: adminPassword,
      context: "store",
    }),
  });
  assert.equal(adminStoreLoginResponse.status, 200);
  assert.deepEqual(await adminStoreLoginResponse.json(), {
    user: {
      id: adminId,
      email: adminEmail,
      role: "admin",
    },
  });

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: trustedHeaders,
    body: JSON.stringify({
      email: customerEmail.toUpperCase(),
      password: customerPassword,
      context: "store",
    }),
  });
  assert.equal(loginResponse.status, 200);
  assert.deepEqual(await loginResponse.json(), {
    user: {
      id: customer.id,
      email: customerEmail,
      role: "customer",
    },
  });

  const setCookie = loginResponse.headers.get("set-cookie");
  assert.ok(setCookie);
  assert.match(setCookie, /gezar\.sid=/);
  assert.match(setCookie, /Path=\/api/i);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.match(setCookie, /Max-Age=28800/i);
  if (process.env["NODE_ENV"] === "production") {
    assert.match(setCookie, /; Secure/i);
  }

  const tokenMatch = setCookie.match(/gezar\.sid=([^;]+)/);
  assert.ok(tokenMatch);
  const token = tokenMatch[1];
  assert.ok(token);
  const cookie = `gezar.sid=${token}`;
  const storedSession = await prisma.authSession.findUniqueOrThrow({
    where: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
    },
  });
  assert.notEqual(storedSession.tokenHash, token);
  assert.ok(storedSession.expiresAt.getTime() > Date.now());
  const createdSessionId = storedSession.id;

  const currentSessionResponse = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  });
  assert.equal(currentSessionResponse.status, 200);
  assert.deepEqual(await currentSessionResponse.json(), {
    user: {
      id: customer.id,
      email: customerEmail,
      role: "customer",
    },
  });

  const adminSessionResponse = await fetch(`${baseUrl}/api/admin/session`, {
    headers: { Cookie: cookie },
  });
  assert.equal(adminSessionResponse.status, 403);
  const missingSessionResponse = await fetch(`${baseUrl}/api/admin/session`);
  assert.equal(missingSessionResponse.status, 401);

  const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Origin: "http://localhost:5174", Cookie: cookie },
  });
  assert.equal(logoutResponse.status, 204);
  const revokedSession = await prisma.authSession.findUniqueOrThrow({
    where: { id: createdSessionId },
  });
  assert.ok(revokedSession.revokedAt);

  const loggedOutSessionResponse = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  });
  assert.equal(loggedOutSessionResponse.status, 401);
  const revokedAdminRequest = await fetch(`${baseUrl}/api/admin/session`, {
    headers: { Cookie: cookie },
  });
  assert.equal(revokedAdminRequest.status, 401);

  const expiredToken = randomBytes(32).toString("base64url");
  const expiredTokenHash = createHash("sha256")
    .update(expiredToken)
    .digest("hex");
  const expiredSession = await prisma.authSession.create({
    data: {
      userId: customer.id,
      tokenHash: expiredTokenHash,
      expiresAt: new Date(Date.now() - 1000),
    },
    select: { id: true },
  });
  const expiredResponse = await fetch(`${baseUrl}/api/admin/session`, {
    headers: { Cookie: `gezar.sid=${expiredToken}` },
  });
  assert.equal(expiredResponse.status, 401);
  const expiredSessionAfterRequest =
    await prisma.authSession.findUniqueOrThrow({
      where: { id: expiredSession.id },
    });
  assert.ok(expiredSessionAfterRequest.revokedAt);

  const rateLimitedResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: trustedHeaders,
    body: JSON.stringify({
      email: customerEmail,
      password: "wrong-password",
      context: "store",
    }),
  });
  assert.equal(rateLimitedResponse.status, 429);
});
