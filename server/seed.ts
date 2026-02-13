import bcrypt from "bcryptjs";
import { db } from "./storage";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USERS = [
  { username: "jaffstar", role: "admin" as const },
  { username: "harley@ecomplete.co.za", role: "admin" as const },
  { username: "bradley@ecomplete.co.za", role: "admin" as const },
];

export async function seedAdminUsers() {
  const seedPassword = process.env.ADMIN_SEED_PASSWORD;
  if (!seedPassword) {
    console.log("ADMIN_SEED_PASSWORD not set, skipping admin seed");
    return;
  }

  try {
    const hashedPassword = await bcrypt.hash(seedPassword, 10);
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
        await db.update(users)
          .set({ password: hashedPassword, role: adminUser.role })
          .where(eq(users.username, adminUser.username));
        console.log(`Updated admin user password: ${adminUser.username}`);
      }
    }
  } catch (error) {
    console.error("Error seeding admin users:", error);
  }
}
