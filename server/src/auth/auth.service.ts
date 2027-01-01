import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import {
  BCRYPT_COST,
  SESSION_TTL_MS,
} from "./auth.config.ts";
import {
  createAuthSession,
  createInitialAdmin,
  findAuthSession,
  findUserForLogin,
  revokeAuthSession,
  revokeAuthSessionByHash,
} from "./auth.repository.ts";
import type {
  AuthContext,
  AuthenticatedUser,
} from "./auth.types.ts";
import {
  isValidEmail,
  normalizeEmail,
  type LoginInput,
} from "./auth.validation.ts";

const dummyPasswordHash = await bcrypt.hash(
  randomBytes(32).toString("hex"),
  BCRYPT_COST,
);

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toAuthenticatedUser(user: {
  id: string;
  email: string;
  role: AuthenticatedUser["role"];
}): AuthenticatedUser {
  return { id: user.id, email: user.email, role: user.role };
}

export type LoginResult =
  | { kind: "invalid-credentials" }
  | { kind: "forbidden" }
  | {
      kind: "authenticated";
      token: string;
      user: AuthenticatedUser;
    };

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await findUserForLogin(input.email);
  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? dummyPasswordHash,
  );

  if (!user || !user.isActive || !passwordMatches) {
    return { kind: "invalid-credentials" };
  }

  if (input.context === "admin" && user.role !== "admin") {
    return { kind: "forbidden" };
  }

  const token = randomBytes(32).toString("base64url");
  await createAuthSession(
    user.id,
    hashSessionToken(token),
    new Date(Date.now() + SESSION_TTL_MS),
  );

  return {
    kind: "authenticated",
    token,
    user: toAuthenticatedUser(user),
  };
}

export async function resolveSession(token: string): Promise<AuthContext | null> {
  const session = await findAuthSession(hashSessionToken(token));
  if (!session) {
    return null;
  }

  if (
    session.revokedAt ||
    session.expiresAt.getTime() <= Date.now() ||
    !session.user.isActive
  ) {
    await revokeAuthSession(session.id);
    return null;
  }

  return {
    sessionId: session.id,
    user: toAuthenticatedUser(session.user),
  };
}

export async function logout(token: string): Promise<void> {
  await revokeAuthSessionByHash(hashSessionToken(token));
}

export class InitialAdminAlreadyExistsError extends Error {
  constructor() {
    super("An admin account already exists");
    this.name = "InitialAdminAlreadyExistsError";
  }
}

export async function provisionInitialAdmin(
  email: string,
  password: string,
): Promise<AuthenticatedUser> {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new Error("A valid email address is required");
  }

  const passwordLength = Buffer.byteLength(password, "utf8");
  if (passwordLength < 12 || passwordLength > 72) {
    throw new Error("The password must be between 12 and 72 UTF-8 bytes");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await createInitialAdmin(normalizedEmail, passwordHash);
  if (!user) {
    throw new InitialAdminAlreadyExistsError();
  }

  return toAuthenticatedUser(user);
}
