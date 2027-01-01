import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import {
  CLEAR_SESSION_COOKIE_OPTIONS,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
} from "./auth.config.ts";
import { requireAuthenticated } from "./auth.middleware.ts";
import { login, logout } from "./auth.service.ts";
import { parseLoginInput } from "./auth.validation.ts";

const trustedOrigins = new Set(
  (
    process.env["AUTH_ALLOWED_ORIGINS"] ??
    "http://localhost:5173,http://localhost:5174"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

const requireTrustedOrigin: RequestHandler = (request, response, next) => {
  const origin = request.get("origin");
  if (!origin || !trustedOrigins.has(origin)) {
    response.status(403).json({
      error: {
        code: "UNTRUSTED_ORIGIN",
        message: "This request origin is not allowed.",
      },
    });
    return;
  }

  next();
};

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: "TOO_MANY_LOGIN_ATTEMPTS",
        message: "Too many login attempts. Try again later.",
      },
    });
  },
});

export const authRouter = Router();

authRouter.post(
  "/login",
  requireTrustedOrigin,
  loginRateLimit,
  async (request, response) => {
    const input = parseLoginInput(request.body);
    if (!input) {
      response.status(400).json({
        error: {
          code: "INVALID_REQUEST",
          message: "A valid email, password, and login context are required.",
        },
      });
      return;
    }

    const result = await login(input);
    if (result.kind === "invalid-credentials") {
      response.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Email or password is incorrect.",
        },
      });
      return;
    }

    if (result.kind === "forbidden") {
      response.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "Admin access is required.",
        },
      });
      return;
    }

    response.cookie(SESSION_COOKIE_NAME, result.token, SESSION_COOKIE_OPTIONS);
    response.status(200).json({ user: result.user });
  },
);

authRouter.get("/me", requireAuthenticated, (request, response) => {
  const authContext = request.authContext;
  if (!authContext) {
    throw new Error("Authentication middleware did not attach a session");
  }

  response.json({ user: authContext.user });
});

authRouter.post(
  "/logout",
  requireTrustedOrigin,
  async (request, response) => {
    const token: unknown = request.cookies?.[SESSION_COOKIE_NAME];
    if (typeof token === "string") {
      await logout(token);
    }

    response.clearCookie(SESSION_COOKIE_NAME, CLEAR_SESSION_COOKIE_OPTIONS);
    response.status(204).end();
  },
);
