import type { LoginContext } from "./auth.types.ts";

export interface LoginInput {
  email: string;
  password: string;
  context: LoginContext;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return (
    email.length <= 320 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function parseLoginInput(value: unknown): LoginInput | null {
  if (!isRecord(value)) {
    return null;
  }

  const { email, password, context } = value;
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    (context !== "store" && context !== "admin")
  ) {
    return null;
  }

  const normalizedEmail = normalizeEmail(email);
  if (
    !isValidEmail(normalizedEmail) ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return null;
  }

  return {
    email: normalizedEmail,
    password,
    context,
  };
}
