import type { Request, RequestHandler } from "express";
import {
  CLEAR_SESSION_COOKIE_OPTIONS,
  SESSION_COOKIE_NAME,
} from "./auth.config.ts";
import { resolveSession } from "./auth.service.ts";

async function getRequestAuthContext(request: Request) {
  const token: unknown = request.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token !== "string") {
    return null;
  }

  return resolveSession(token);
}

function respondUnauthenticated(
  response: Parameters<RequestHandler>[1],
): void {
  response.clearCookie(SESSION_COOKIE_NAME, CLEAR_SESSION_COOKIE_OPTIONS);
  response.status(401).json({
    error: {
      code: "UNAUTHENTICATED",
      message: "Authentication is required.",
    },
  });
}

export const requireAuthenticated: RequestHandler = async (
  request,
  response,
  next,
) => {
  const authContext = await getRequestAuthContext(request);
  if (!authContext) {
    respondUnauthenticated(response);
    return;
  }

  request.authContext = authContext;
  next();
};

export const requireAdmin: RequestHandler = async (
  request,
  response,
  next,
) => {
  const authContext = await getRequestAuthContext(request);
  if (!authContext) {
    respondUnauthenticated(response);
    return;
  }

  if (authContext.user.role !== "admin") {
    response.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "Admin access is required.",
      },
    });
    return;
  }

  request.authContext = authContext;
  next();
};
