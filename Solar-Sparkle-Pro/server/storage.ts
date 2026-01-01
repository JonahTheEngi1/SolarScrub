import { 
  leads, customers, jobs, invoices,
  type Lead, type InsertLead,
  type Customer, type InsertCustomer,
  type Job, type InsertJob,
  type Invoice, type InsertInvoice,
  type LeadStatus, type JobStatus
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Leads
  getLeads(): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | undefined>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;

  // Jobs
  getJobs(): Promise<Job[]>;
  getJob(id: string): Promise<Job | undefined>;
  getJobsByCustomer(customerId: string): Promise<Job[]>;
  createJob(job: InsertJob): Promise<Job>;
  updateJobStatus(id: string, status: JobStatus, notes?: string): Promise<Job | undefined>;
  addJobPhotos(id: string, type: "before" | "after", photos: string[]): Promise<Job | undefined>;
  completeJob(id: string, data: { notes?: string; beforePhotos: string[]; afterPhotos: string[] }): Promise<Job | undefined>;

  // Invoices
  getInvoices(): Promise<Invoice[]>;
  getInvoice(id: string): Promise<Invoice | undefined>;
  getInvoiceByJob(jobId: string): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  markInvoiceAsPaid(id: string): Promise<Invoice | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Leads
  async getLeads(): Promise<Lead[]> {
    return db.select().from(leads).orderBy(desc(leads.createdAt));
  }

  async getLead(id: string): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | undefined> {
    const [updated] = await db
      .update(leads)
      .set({ status, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return updated;
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  // Jobs
  async getJobs(): Promise<Job[]> {
    return db.select().from(jobs).orderBy(desc(jobs.createdAt));
  }

  async getJob(id: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
    return job;
  }

  async createJob(job: InsertJob): Promise<Job> {
    const [newJob] = await db.insert(jobs).values(job).returning();
    return newJob;
  }

  async updateJobStatus(id: string, status: JobStatus, notes?: string): Promise<Job | undefined> {
    const updateData: Partial<Job> = { 
      status, 
      updatedAt: new Date(),
    };
    
    if (status === "completed") {
      updateData.completedAt = new Date();
    }
    
    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const [updated] = await db
      .update(jobs)
      .set(updateData)
      .where(eq(jobs.id, id))
      .returning();
    return updated;
  }

  async getJobsByCustomer(customerId: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.customerId, customerId)).orderBy(desc(jobs.createdAt));
  }

  async addJobPhotos(id: string, type: "before" | "after", photos: string[]): Promise<Job | undefined> {
    const job = await this.getJob(id);
    if (!job) return undefined;

    const existingPhotos = type === "before" ? job.beforePhotos : job.afterPhotos;
    const updatedPhotos = [...existingPhotos, ...photos];

    const updateData = type === "before" 
      ? { beforePhotos: updatedPhotos, updatedAt: new Date() }
      : { afterPhotos: updatedPhotos, updatedAt: new Date() };

    const [updated] = await db
      .update(jobs)
      .set(updateData)
      .where(eq(jobs.id, id))
      .returning();
    return updated;
  }

  async completeJob(id: string, data: { notes?: string; beforePhotos: string[]; afterPhotos: string[] }): Promise<Job | undefined> {
    const job = await this.getJob(id);
    if (!job) return undefined;

    const [updated] = await db
      .update(jobs)
      .set({
        status: "completed" as JobStatus,
        completedAt: new Date(),
        updatedAt: new Date(),
        notes: data.notes !== undefined ? data.notes : job.notes,
        beforePhotos: data.beforePhotos.length > 0 ? data.beforePhotos : job.beforePhotos,
        afterPhotos: data.afterPhotos.length > 0 ? data.afterPhotos : job.afterPhotos,
      })
      .where(eq(jobs.id, id))
      .returning();
    return updated;
  }

  // Invoices
  async getInvoices(): Promise<Invoice[]> {
    return db.select().from(invoices).orderBy(desc(invoices.createdAt));
  }

  async getInvoice(id: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async getInvoiceByJob(jobId: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.jobId, jobId));
    return invoice;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async markInvoiceAsPaid(id: string): Promise<Invoice | undefined> {
    const [updated] = await db
      .update(invoices)
      .set({
        status: "paid",
        paidAt: new Date(),
      })
      .where(eq(invoices.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
