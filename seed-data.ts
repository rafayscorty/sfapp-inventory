/**
 * Fictional sample data. All company, vendor and product names are invented.
 * Idempotent: departments/categories upsert by normalized name and
 * applications upsert by fixed IDs, so re-running the seed is safe.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { applicationNameKey, taxonomyKey, vendorKey } from "../src/lib/normalize";

export const SEED_DEPARTMENTS = [
  "Engineering",
  "Finance",
  "People Operations",
  "Marketing",
  "Sales",
  "Customer Support",
  "Legal",
  "IT",
  "Design",
  "Operations",
] as const;

export const SEED_CATEGORIES = [
  "Communication & Collaboration",
  "Engineering & Developer Tools",
  "Design & Creative",
  "Finance & Accounting",
  "HR & People",
  "Sales & CRM",
  "Marketing",
  "Security & Identity",
  "Productivity & Knowledge",
  "Customer Support",
  "Analytics & BI",
] as const;

type Dept = (typeof SEED_DEPARTMENTS)[number];
type Cat = (typeof SEED_CATEGORIES)[number];

type SeedApp = {
  id: string;
  name: string;
  vendor: string;
  description: string;
  websiteUrl?: string;
  category: Cat;
  owner: Dept;
  usedBy: Dept[];
  status?: "ACTIVE" | "UNDER_REVIEW" | "RETIRED";
  licenseModel: "SEAT_BASED" | "UNLIMITED" | "UNKNOWN";
  purchased?: number | null;
  assigned?: number | null;
  confirmedDaysAgo?: number | null;
  archived?: boolean;
};

const ALL: Dept[] = [...SEED_DEPARTMENTS];

export const SEED_APPS: SeedApp[] = [
  {
    // Shared app used by every department.
    id: "seed-chatterbox",
    name: "ChatterBox",
    vendor: "Parlance Labs",
    description: "Company-wide chat, channels and huddles for day-to-day communication.",
    websiteUrl: "https://chatterbox.example.com",
    category: "Communication & Collaboration",
    owner: "IT",
    usedBy: ALL,
    licenseModel: "SEAT_BASED",
    purchased: 250,
    assigned: 231,
    confirmedDaysAgo: 12,
  },
  {
    // Fully allocated: 25 of 25 assigned.
    id: "seed-ledgerly",
    name: "Ledgerly",
    vendor: "Northwind Fiscal Inc.",
    description: "General ledger, accounts payable and month-end close.",
    websiteUrl: "https://ledgerly.example.com",
    category: "Finance & Accounting",
    owner: "Finance",
    usedBy: ["Finance", "Legal"],
    licenseModel: "SEAT_BASED",
    purchased: 25,
    assigned: 25,
    confirmedDaysAgo: 30,
  },
  {
    // Over capacity: 27 assigned against 25 purchased.
    id: "seed-sketchpad",
    name: "Sketchpad Pro",
    vendor: "Inkwell Studios",
    description: "Vector design and prototyping for product and brand work.",
    websiteUrl: "https://sketchpad.example.com",
    category: "Design & Creative",
    owner: "Design",
    usedBy: ["Design", "Marketing", "Engineering"],
    licenseModel: "SEAT_BASED",
    purchased: 25,
    assigned: 27,
    confirmedDaysAgo: 3,
  },
  {
    // Unlimited license.
    id: "seed-docuvault",
    name: "DocuVault Wiki",
    vendor: "Brightleaf Software",
    description: "Internal wiki and knowledge base for policies, runbooks and team pages.",
    websiteUrl: "https://docuvault.example.com",
    category: "Productivity & Knowledge",
    owner: "IT",
    usedBy: ALL,
    licenseModel: "UNLIMITED",
  },
  {
    // Seat-based with both counts unknown.
    id: "seed-pipelinepro",
    name: "PipelinePro CRM",
    vendor: "Summit Ridge Software",
    description: "Customer relationship management for pipeline, accounts and forecasting.",
    websiteUrl: "https://pipelinepro.example.com",
    category: "Sales & CRM",
    owner: "Sales",
    usedBy: ["Sales", "Marketing", "Customer Support"],
    licenseModel: "SEAT_BASED",
    purchased: null,
    assigned: null,
    confirmedDaysAgo: null,
  },
  {
    id: "seed-codeharbor",
    name: "CodeHarbor",
    vendor: "Harborlight Systems",
    description: "Source control, code review and CI pipelines.",
    websiteUrl: "https://codeharbor.example.com",
    category: "Engineering & Developer Tools",
    owner: "Engineering",
    usedBy: ["Engineering", "IT"],
    licenseModel: "SEAT_BASED",
    purchased: 120,
    assigned: 98,
    confirmedDaysAgo: 45,
  },
  {
    // Purchased known, assigned unknown.
    id: "seed-peoplepulse",
    name: "PeoplePulse HRIS",
    vendor: "Meadowbrook HR Ltd.",
    description: "HR information system for employee records, time off and onboarding.",
    category: "HR & People",
    owner: "People Operations",
    usedBy: ["People Operations", "Finance"],
    licenseModel: "SEAT_BASED",
    purchased: 40,
    assigned: null,
    confirmedDaysAgo: 90,
  },
  {
    // Zero assigned (distinct from unknown); under review.
    id: "seed-helpdeskhub",
    name: "Helpdesk Hub",
    vendor: "Bluefin Support Co.",
    description: "Ticketing and live chat for customer support. Being evaluated as a replacement for email support.",
    websiteUrl: "https://helpdeskhub.example.com",
    category: "Customer Support",
    owner: "Customer Support",
    usedBy: ["Customer Support"],
    status: "UNDER_REVIEW",
    licenseModel: "SEAT_BASED",
    purchased: 30,
    assigned: 0,
    confirmedDaysAgo: 5,
  },
  {
    // License model unknown.
    id: "seed-insightful",
    name: "Insightful BI",
    vendor: "Quarry Analytics",
    description: "Dashboards and reporting on finance, sales and operations data.",
    category: "Analytics & BI",
    owner: "Finance",
    usedBy: ["Finance", "Sales", "Operations"],
    licenseModel: "UNKNOWN",
  },
  {
    // Retired but still discoverable.
    id: "seed-oldfax",
    name: "OldFax Gateway",
    vendor: "Telepath Legacy Corp",
    description: "Legacy e-fax service kept for a small number of regulatory filings. No longer used for new work.",
    category: "Communication & Collaboration",
    owner: "Legal",
    usedBy: ["Legal"],
    status: "RETIRED",
    licenseModel: "SEAT_BASED",
    purchased: 10,
    assigned: 2,
    confirmedDaysAgo: 200,
  },
  {
    id: "seed-keykeeper",
    name: "KeyKeeper",
    vendor: "Ironclad Identity",
    description: "Password manager and shared vaults for teams.",
    websiteUrl: "https://keykeeper.example.com",
    category: "Security & Identity",
    owner: "IT",
    usedBy: ALL,
    licenseModel: "SEAT_BASED",
    purchased: 500,
    assigned: 412,
    confirmedDaysAgo: 20,
  },
  {
    id: "seed-campaigncanvas",
    name: "Campaign Canvas",
    vendor: "Lumen Marketing Tech",
    description: "Email campaigns, landing pages and marketing automation.",
    websiteUrl: "https://campaigncanvas.example.com",
    category: "Marketing",
    owner: "Marketing",
    usedBy: ["Marketing", "Sales"],
    status: "UNDER_REVIEW",
    licenseModel: "UNLIMITED",
  },
  {
    // Archived: hidden from the inventory, restorable by admins.
    id: "seed-pollster",
    name: "Pollster Lite",
    vendor: "Ballot Box Apps",
    description: "Quick internal polls and surveys. Replaced by forms in DocuVault Wiki.",
    category: "Productivity & Knowledge",
    owner: "Marketing",
    usedBy: ["Marketing", "People Operations"],
    status: "RETIRED",
    licenseModel: "UNKNOWN",
    archived: true,
  },
];

const SEED_ACTOR = "seed@example.test";

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function seed(db: PrismaClient, options: { applications?: boolean } = {}) {
  const departmentIds = new Map<string, string>();
  for (const name of SEED_DEPARTMENTS) {
    const d = await db.department.upsert({
      where: { nameKey: taxonomyKey(name) },
      update: {},
      create: { name, nameKey: taxonomyKey(name) },
    });
    departmentIds.set(name, d.id);
  }
  const categoryIds = new Map<string, string>();
  for (const name of SEED_CATEGORIES) {
    const c = await db.category.upsert({
      where: { nameKey: taxonomyKey(name) },
      update: {},
      create: { name, nameKey: taxonomyKey(name) },
    });
    categoryIds.set(name, c.id);
  }

  if (options.applications === false) return;

  for (const app of SEED_APPS) {
    const seatBased = app.licenseModel === "SEAT_BASED";
    const usedBy = [...new Set([app.owner, ...app.usedBy])];
    const data = {
      name: app.name,
      vendor: app.vendor,
      description: app.description,
      websiteUrl: app.websiteUrl ?? null,
      nameKey: applicationNameKey(app.name),
      vendorKey: vendorKey(app.vendor),
      categoryId: categoryIds.get(app.category)!,
      owningDepartmentId: departmentIds.get(app.owner)!,
      status: app.status ?? "ACTIVE",
      licenseModel: app.licenseModel,
      purchasedSeats: seatBased ? (app.purchased ?? null) : null,
      assignedSeats: seatBased ? (app.assigned ?? null) : null,
      seatsConfirmedAt: seatBased && app.confirmedDaysAgo != null ? daysAgo(app.confirmedDaysAgo) : null,
      seatsConfirmedBy: seatBased && app.confirmedDaysAgo != null ? SEED_ACTOR : null,
      archivedAt: app.archived ? daysAgo(14) : null,
      archivedBy: app.archived ? SEED_ACTOR : null,
      updatedBy: SEED_ACTOR,
    };
    await db.$transaction(async (tx) => {
      await tx.application.upsert({
        where: { id: app.id },
        update: data,
        create: { id: app.id, ...data, createdBy: SEED_ACTOR },
      });
      await tx.applicationDepartment.deleteMany({ where: { applicationId: app.id } });
      await tx.applicationDepartment.createMany({
        data: usedBy.map((d) => ({ applicationId: app.id, departmentId: departmentIds.get(d)! })),
      });
    });
  }
}
