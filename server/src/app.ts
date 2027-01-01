import "dotenv/config";
import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import { adminRouter } from "./auth/admin.routes.ts";
import { authRouter } from "./auth/auth.routes.ts";
import { adminManagementRouter } from "./admin/admin.routes.ts";
import { catalogRouter } from "./catalog/catalog.routes.ts";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/catalog", catalogRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/admin/manage", adminManagementRouter);
  app.use(((error, _request, response, _next) => {
    console.error("Unhandled API request error:", error);
    response.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }) satisfies ErrorRequestHandler);

  return app;
}
