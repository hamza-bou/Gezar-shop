import type { UserRole } from "../generated/prisma/client.ts";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthContext {
  sessionId: string;
  user: AuthenticatedUser;
}

export type LoginContext = "store" | "admin";

declare global {
  namespace Express {
    interface Request {
      authContext?: AuthContext;
    }
  }
}
