import express, { type ErrorRequestHandler } from "express";
import { catalogRouter } from "./catalog/catalog.routes.ts";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use("/api/catalog", catalogRouter);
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
