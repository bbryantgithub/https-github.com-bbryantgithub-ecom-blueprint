import bcrypt from "bcryptjs";
import { db } from "./storage";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USERS = [
  { username: "jaffstar", role: "admin" as const },
  { username: "harley@ecomplete.co.za", role: "admin" as const },
  { username: "bradley@ecomplete.co.za", role: "admin" as const },
];

const FALLBACK_HASH = "$2b$10$yQQfIbUZhjPA31LYiBwiQO8aCaeYtCi4.9ut3Jai5iKDysMLagy9m";

export async function seedAdminUsers() {
  const seedPassword = process.env.ADMIN_SEED_PASSWORD;
  let hashedPassword: string;

  if (seedPassword) {
    hashedPassword = await bcrypt.hash(seedPassword, 10);
    console.log("Using ADMIN_SEED_PASSWORD for admin users");
  } else {
    hashedPassword = FALLBACK_HASH;
    console.log("Using fallback password hash for admin users");
  }

  try {
    for (const adminUser of ADMIN_USERS) {
      const existing = await db.select().from(users).where(eq(users.username, adminUser.username));
      if (existing.length === 0) {
        await db.insert(users).values({
          username: adminUser.username,
          password: hashedPassword,
          role: adminUser.role,
        });
        console.log(`Seeded admin user: ${adminUser.username}`);
      } else {
        const currentHash = existing[0].password;
        const needsUpdate = !seedPassword && currentHash !== FALLBACK_HASH;
        const forceUpdate = !!seedPassword;
        if (needsUpdate || forceUpdate) {
          await db.update(users)
            .set({ password: hashedPassword, role: adminUser.role })
            .where(eq(users.username, adminUser.username));
          console.log(`Updated admin user password: ${adminUser.username}`);
        } else {
          console.log(`Admin user exists (no change needed): ${adminUser.username}`);
        }
      }
    }
  } catch (error) {
    console.error("Error seeding admin users:", error);
  }
}
