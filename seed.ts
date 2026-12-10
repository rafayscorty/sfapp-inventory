import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seed } from "./seed-data";

async function main() {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const withApps = process.env.SEED_APPLICATIONS !== "false";
    await seed(db, { applications: withApps });
    const [apps, depts, cats] = await Promise.all([db.application.count(), db.department.count(), db.category.count()]);
    console.log(`Seeded: ${depts} departments, ${cats} categories, ${apps} applications.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
