import "dotenv/config";

const bcryptCost = Number(process.env["BCRYPT_COST"] ?? "12");

if (!Number.isInteger(bcryptCost) || bcryptCost < 10 || bcryptCost > 15) {
  throw new Error("BCRYPT_COST must be an integer between 10 and 15");
}

export const BCRYPT_COST = bcryptCost;
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const SESSION_COOKIE_NAME = "gezar.sid";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env["NODE_ENV"] === "production",
  path: "/api",
  maxAge: SESSION_TTL_MS,
};

export const CLEAR_SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env["NODE_ENV"] === "production",
  path: "/api",
};
