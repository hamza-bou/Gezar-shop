import { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";

export function findUserForLogin(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      role: true,
      isActive: true,
    },
  });
}

export function createAuthSession(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
) {
  return prisma.authSession.create({
    data: { userId, tokenHash, expiresAt },
    select: { id: true },
  });
}

export function findAuthSession(tokenHash: string) {
  return prisma.authSession.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
    },
  });
}

export async function revokeAuthSession(sessionId: string): Promise<void> {
  await prisma.authSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAuthSessionByHash(
  tokenHash: string,
): Promise<void> {
  await prisma.authSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function createInitialAdmin(email: string, passwordHash: string) {
  return prisma.$transaction(
    async (transaction) => {
      const existingAdmin = await transaction.user.findFirst({
        where: { role: "admin" },
        select: { id: true },
      });

      if (existingAdmin) {
        return null;
      }

      return transaction.user.create({
        data: { email, passwordHash, role: "admin", isActive: true },
        select: { id: true, email: true, role: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}
