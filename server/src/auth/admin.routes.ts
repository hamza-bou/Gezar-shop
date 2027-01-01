import { Router } from "express";
import { requireAdmin } from "./auth.middleware.ts";

export const adminRouter = Router();

adminRouter.get("/session", requireAdmin, (request, response) => {
  const authContext = request.authContext;
  if (!authContext) {
    throw new Error("Admin middleware did not attach a session");
  }

  response.json({ user: authContext.user });
});
