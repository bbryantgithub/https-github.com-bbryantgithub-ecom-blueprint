import bcrypt from "bcryptjs";
import { db } from "./storage";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USERS = [
  { id: "6bf849ba-e826-469e-b0aa-59ea6289b6be", username: "jaffstar", role: "admin" as const },
  { id: "8b44403f-aff1-4417-9acd-ecd07c696931", username: "harley@ecomplete.co.za", role: "admin" as const },
  { id: "bradley-ecomplete", username: "bradley@ecomplete.co.za", role: "admin" as const },
];

export async function seedAdminUsers() {
  const seedPassword = process.env.ADMIN_SEED_PASSWORD;
  if (!seedPassword) {
    return;
  }

  try {
    for (const adminUser of ADMIN_USERS) {
      const existing = await db.select().from(users).where(eq(users.username, adminUser.username));
      if (existing.length === 0) {
        const hashedPassword = await bcrypt.hash(seedPassword, 10);
        await db.insert(users).values({
          id: adminUser.id,
          username: adminUser.username,
          password: hashedPassword,
          role: adminUser.role,
        });
        console.log(`Seeded admin user: ${adminUser.username}`);
      }
    }
  } catch (error) {
    console.error("Error seeding admin users:", error);
  }
}
