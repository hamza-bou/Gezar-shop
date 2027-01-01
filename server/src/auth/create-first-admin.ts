import { input, password } from "@inquirer/prompts";
import { prisma } from "../db/prisma.ts";
import {
  InitialAdminAlreadyExistsError,
  provisionInitialAdmin,
} from "./auth.service.ts";
import { isValidEmail } from "./auth.validation.ts";

async function main(): Promise<void> {
  const email = await input({
    message: "Admin email",
    validate: (value) =>
      isValidEmail(value.trim()) || "Enter a valid email address.",
  });
  const adminPassword = await password({
    message: "Admin password (12-72 UTF-8 bytes)",
    mask: "*",
    validate: (value) => {
      const length = Buffer.byteLength(value, "utf8");
      return (
        (length >= 12 && length <= 72) ||
        "Use a password between 12 and 72 UTF-8 bytes."
      );
    },
  });
  const confirmation = await password({
    message: "Confirm admin password",
    mask: "*",
    validate: (value) =>
      value === adminPassword || "Passwords do not match.",
  });

  if (confirmation !== adminPassword) {
    throw new Error("Passwords do not match");
  }

  const user = await provisionInitialAdmin(email, adminPassword);
  console.log(`Created the initial admin account for ${user.email}.`);
}

main()
  .catch((error: unknown) => {
    if (error instanceof InitialAdminAlreadyExistsError) {
      console.error("An admin account already exists; no account was created.");
    } else {
      console.error(
        "Could not create the initial admin account:",
        error instanceof Error ? error.message : error,
      );
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
