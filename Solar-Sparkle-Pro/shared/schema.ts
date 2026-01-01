import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// Pricing constants
export const PRICING = {
  basic: { price: 129, name: "Basic Clean", description: "Perfect for routine maintenance" },
  deep: { 
    name: "Deep Clean + Mineral Treatment", 
    description: "Complete restoration with inspection",
    tiers: [
      { minPanels: 1, maxPanels: 10, price: 159 },
      { minPanels: 11, maxPanels: 20, price: 179 },
      { minPanels: 21, maxPanels: 35, price: 199 },
    ]
  },
  large: { 
    name: "Large Systems", 
    description: "For 35-60 panel systems",
    tiers: [
      { minPanels: 35, maxPanels: 45, price: 199 },
      { minPanels: 46, maxPanels: 55, price: 249 },
      { minPanels: 56, maxPanels: 60, price: 289 },
    ]
  },
  commercial: { 
    name: "Commercial", 
    description: "For commercial installations",
    tiers: [
      { minPanels: 60, maxPanels: 100, price: 289 },
      { minPanels: 101, maxPanels: 200, price: 349 },
      { minPanels: 201, maxPanels: 999, price: 399 },
    ]
  },
} as const;

export const ADDONS = {
  birdProofing: { name: "Bird Proofing", price: 75, description: "Prevent birds from nesting under panels" },
  debrisCleaning: { name: "Debris Cleaning", price: 45, description: "Remove leaves, branches, and debris" },
} as const;

export const PLAN_TYPES = ["basic", "deep", "large", "commercial"] as const;
export type PlanType = typeof PLAN_TYPES[number];

export const LEAD_STATUSES = ["unverified", "verified", "rejected"] as const;
export type LeadStatus = typeof LEAD_STATUSES[number];

export const JOB_STATUSES = ["scheduled", "in_progress", "completed", "cancelled"] as const;
export type JobStatus = typeof JOB_STATUSES[number];

export const ADDON_TYPES = ["birdProofing", "debrisCleaning"] as const;
export type AddonType = typeof ADDON_TYPES[number];

// Leads table - initial customer submissions
export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  panelCount: integer("panel_count").notNull(),
  planType: text("plan_type").notNull().$type<PlanType>(),
  addons: text("addons").array().notNull().default(sql`'{}'::text[]`),
  preferredDate: text("preferred_date"),
  preferredTime: text("preferred_time"),
  notes: text("notes"),
  status: text("status").notNull().default("unverified").$type<LeadStatus>(),
  estimatedPrice: decimal("estimated_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Customers table - verified leads
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: varchar("lead_id").references(() => leads.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  panelCount: integer("panel_count").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Jobs table - scheduled cleanings
export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  planType: text("plan_type").notNull().$type<PlanType>(),
  addons: text("addons").array().notNull().default(sql`'{}'::text[]`),
  scheduledDate: text("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time").notNull(),
  status: text("status").notNull().default("scheduled").$type<JobStatus>(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  beforePhotos: text("before_photos").array().notNull().default(sql`'{}'::text[]`),
  afterPhotos: text("after_photos").array().notNull().default(sql`'{}'::text[]`),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Invoices table - generated after job completion
export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  lineItems: text("line_items").notNull(), // JSON string of line items
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const leadsRelations = relations(leads, ({ one }) => ({
  customer: one(customers, {
    fields: [leads.id],
    references: [customers.leadId],
  }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  lead: one(leads, {
    fields: [customers.leadId],
    references: [leads.id],
  }),
  jobs: many(jobs),
  invoices: many(invoices),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  customer: one(customers, {
    fields: [jobs.customerId],
    references: [customers.id],
  }),
  invoices: many(invoices),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  job: one(jobs, {
    fields: [invoices.jobId],
    references: [jobs.id],
  }),
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
}));

// Zod schemas for validation
export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
}).extend({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().min(5, "Valid zip code is required"),
  panelCount: z.coerce.number().min(1, "At least 1 panel required"),
  planType: z.enum(PLAN_TYPES),
  addons: z.array(z.enum(ADDON_TYPES)).default([]),
  estimatedPrice: z.string(),
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
  status: true,
  beforePhotos: true,
  afterPhotos: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  paidAt: true,
});

// Types
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobs.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;

// Helper function to calculate price
export function calculatePrice(planType: PlanType, panelCount: number, addons: AddonType[]): number {
  let basePrice = 0;
  
  if (planType === "basic") {
    basePrice = PRICING.basic.price;
  } else if (planType === "deep") {
    const tier = PRICING.deep.tiers.find(t => panelCount >= t.minPanels && panelCount <= t.maxPanels);
    basePrice = tier?.price ?? PRICING.deep.tiers[PRICING.deep.tiers.length - 1].price;
  } else if (planType === "large") {
    const tier = PRICING.large.tiers.find(t => panelCount >= t.minPanels && panelCount <= t.maxPanels);
    basePrice = tier?.price ?? PRICING.large.tiers[PRICING.large.tiers.length - 1].price;
  } else if (planType === "commercial") {
    const tier = PRICING.commercial.tiers.find(t => panelCount >= t.minPanels && panelCount <= t.maxPanels);
    basePrice = tier?.price ?? PRICING.commercial.tiers[PRICING.commercial.tiers.length - 1].price;
  }
  
  const addonsPrice = addons.reduce((sum, addon) => {
    return sum + (ADDONS[addon]?.price ?? 0);
  }, 0);
  
  return basePrice + addonsPrice;
}
