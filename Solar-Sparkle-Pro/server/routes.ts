import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertLeadSchema, ADDONS, PRICING, type AddonType } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const multerStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: multerStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INV-${year}${month}-${random}`;
}

function generateLineItems(job: { planType: string; price: string; addons: string[] }): string {
  const items: { description: string; amount: number }[] = [];
  
  const planNames: Record<string, string> = {
    basic: "Basic Clean",
    deep: "Deep Clean + Mineral Treatment",
    large: "Large Systems Cleaning",
    commercial: "Commercial Cleaning",
  };

  // Calculate addons total
  const addonsTotal = job.addons.reduce((sum, addon) => {
    return sum + (ADDONS[addon as AddonType]?.price ?? 0);
  }, 0);

  const basePrice = parseFloat(job.price) - addonsTotal;

  items.push({
    description: planNames[job.planType] || job.planType,
    amount: basePrice,
  });

  job.addons.forEach((addon) => {
    const addonInfo = ADDONS[addon as AddonType];
    if (addonInfo) {
      items.push({
        description: addonInfo.name,
        amount: addonInfo.price,
      });
    }
  });

  return JSON.stringify(items);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === LEADS ROUTES ===
  
  // Get all leads
  app.get("/api/leads", async (_req, res) => {
    try {
      const leads = await storage.getLeads();
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  // Create a new lead (public route for booking)
  app.post("/api/leads", async (req, res) => {
    try {
      const validatedData = insertLeadSchema.parse(req.body);
      const lead = await storage.createLead(validatedData);
      res.status(201).json(lead);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
        return;
      }
      console.error("Error creating lead:", error);
      res.status(500).json({ message: "Failed to create lead" });
    }
  });

  // Verify a lead - creates customer and job
  app.post("/api/leads/:id/verify", async (req, res) => {
    try {
      const { id } = req.params;
      const { scheduledDate, scheduledTime } = req.body;

      if (!scheduledDate || !scheduledTime) {
        res.status(400).json({ message: "scheduledDate and scheduledTime are required" });
        return;
      }

      const lead = await storage.getLead(id);
      if (!lead) {
        res.status(404).json({ message: "Lead not found" });
        return;
      }

      if (lead.status !== "unverified") {
        res.status(400).json({ message: "Lead is already processed" });
        return;
      }

      // Create customer from lead
      const customer = await storage.createCustomer({
        leadId: lead.id,
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email,
        phone: lead.phone,
        address: lead.address,
        city: lead.city,
        state: lead.state,
        zipCode: lead.zipCode,
        panelCount: lead.panelCount,
        notes: lead.notes,
      });

      // Create job
      const job = await storage.createJob({
        customerId: customer.id,
        planType: lead.planType,
        addons: lead.addons,
        scheduledDate,
        scheduledTime,
        price: lead.estimatedPrice,
        notes: lead.notes,
      });

      // Update lead status
      await storage.updateLeadStatus(id, "verified");

      res.json({ customer, job });
    } catch (error) {
      console.error("Error verifying lead:", error);
      res.status(500).json({ message: "Failed to verify lead" });
    }
  });

  // Reject a lead
  app.post("/api/leads/:id/reject", async (req, res) => {
    try {
      const { id } = req.params;
      const lead = await storage.updateLeadStatus(id, "rejected");
      if (!lead) {
        res.status(404).json({ message: "Lead not found" });
        return;
      }
      res.json(lead);
    } catch (error) {
      console.error("Error rejecting lead:", error);
      res.status(500).json({ message: "Failed to reject lead" });
    }
  });

  // === CUSTOMERS ROUTES ===

  app.get("/api/customers", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  // === JOBS ROUTES ===

  app.get("/api/jobs", async (_req, res) => {
    try {
      const jobs = await storage.getJobs();
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  // Start a job
  app.post("/api/jobs/:id/start", async (req, res) => {
    try {
      const { id } = req.params;
      const job = await storage.getJob(id);
      
      if (!job) {
        res.status(404).json({ message: "Job not found" });
        return;
      }

      if (job.status !== "scheduled") {
        res.status(400).json({ message: "Job cannot be started" });
        return;
      }

      const updated = await storage.updateJobStatus(id, "in_progress");
      res.json(updated);
    } catch (error) {
      console.error("Error starting job:", error);
      res.status(500).json({ message: "Failed to start job" });
    }
  });

  // Upload photos for a job
  app.post("/api/jobs/:id/photos", upload.array("photos", 20), async (req, res) => {
    try {
      const { id } = req.params;
      const { type } = req.body; // "before" or "after"
      
      if (!type || !["before", "after"].includes(type)) {
        res.status(400).json({ message: "Photo type must be 'before' or 'after'" });
        return;
      }

      const job = await storage.getJob(id);
      if (!job) {
        res.status(404).json({ message: "Job not found" });
        return;
      }

      const files = req.files as Express.Multer.File[];
      const photoUrls = files.map((file) => `/uploads/${file.filename}`);

      const updated = await storage.addJobPhotos(id, type as "before" | "after", photoUrls);
      res.json(updated);
    } catch (error) {
      console.error("Error uploading photos:", error);
      res.status(500).json({ message: "Failed to upload photos" });
    }
  });

  // Complete a job - generates invoice
  app.post("/api/jobs/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      const { notes, beforePhotos, afterPhotos } = req.body;

      const job = await storage.getJob(id);
      
      if (!job) {
        res.status(404).json({ message: "Job not found" });
        return;
      }

      if (job.status !== "in_progress") {
        res.status(400).json({ message: "Job cannot be completed" });
        return;
      }

      // Update job status and photos
      const updatedJob = await storage.completeJob(id, {
        notes,
        beforePhotos: beforePhotos || [],
        afterPhotos: afterPhotos || [],
      });

      // Generate invoice
      const invoice = await storage.createInvoice({
        jobId: job.id,
        customerId: job.customerId,
        invoiceNumber: generateInvoiceNumber(),
        amount: job.price,
        lineItems: generateLineItems(job),
        status: "pending",
      });

      res.json({ job: updatedJob, invoice });
    } catch (error) {
      console.error("Error completing job:", error);
      res.status(500).json({ message: "Failed to complete job" });
    }
  });

  // Get single job with full details
  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const job = await storage.getJob(id);
      if (!job) {
        res.status(404).json({ message: "Job not found" });
        return;
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  // Get jobs for a specific customer
  app.get("/api/customers/:id/jobs", async (req, res) => {
    try {
      const { id } = req.params;
      const jobs = await storage.getJobsByCustomer(id);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching customer jobs:", error);
      res.status(500).json({ message: "Failed to fetch customer jobs" });
    }
  });

  // === INVOICES ROUTES ===

  app.get("/api/invoices", async (_req, res) => {
    try {
      const invoices = await storage.getInvoices();
      res.json(invoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  // Get single invoice
  app.get("/api/invoices/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const invoice = await storage.getInvoice(id);
      if (!invoice) {
        res.status(404).json({ message: "Invoice not found" });
        return;
      }
      res.json(invoice);
    } catch (error) {
      console.error("Error fetching invoice:", error);
      res.status(500).json({ message: "Failed to fetch invoice" });
    }
  });

  // Get invoice by job ID
  app.get("/api/jobs/:id/invoice", async (req, res) => {
    try {
      const { id } = req.params;
      const invoice = await storage.getInvoiceByJob(id);
      if (!invoice) {
        res.status(404).json({ message: "Invoice not found" });
        return;
      }
      res.json(invoice);
    } catch (error) {
      console.error("Error fetching invoice:", error);
      res.status(500).json({ message: "Failed to fetch invoice" });
    }
  });

  // Generate PDF invoice (returns HTML for preview/printing)
  app.get("/api/invoices/:id/pdf", async (req, res) => {
    try {
      const { id } = req.params;
      const invoice = await storage.getInvoice(id);
      if (!invoice) {
        res.status(404).json({ message: "Invoice not found" });
        return;
      }

      const job = await storage.getJob(invoice.jobId);
      const customer = await storage.getCustomer(invoice.customerId);

      if (!job || !customer) {
        res.status(404).json({ message: "Job or customer not found" });
        return;
      }

      const lineItems = JSON.parse(invoice.lineItems) as { description: string; amount: number }[];

      const html = generateInvoicePDF({
        invoice,
        customer,
        job,
        lineItems,
      });

      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch (error) {
      console.error("Error generating invoice PDF:", error);
      res.status(500).json({ message: "Failed to generate invoice PDF" });
    }
  });

  // Mark invoice as paid
  app.post("/api/invoices/:id/pay", async (req, res) => {
    try {
      const { id } = req.params;
      const invoice = await storage.markInvoiceAsPaid(id);
      if (!invoice) {
        res.status(404).json({ message: "Invoice not found" });
        return;
      }
      res.json(invoice);
    } catch (error) {
      console.error("Error marking invoice as paid:", error);
      res.status(500).json({ message: "Failed to mark invoice as paid" });
    }
  });

  // Serve uploaded files using Express static middleware
  app.use("/uploads", express.static(uploadDir));

  return httpServer;
}

// Helper function to generate invoice PDF (HTML for printing)
function generateInvoicePDF(data: {
  invoice: { id: string; invoiceNumber: string; amount: string; createdAt: Date; status: string };
  customer: { firstName: string; lastName: string; email: string; phone: string; address: string; city: string; state: string; zipCode: string };
  job: { scheduledDate: string; planType: string; completedAt: Date | null };
  lineItems: { description: string; amount: number }[];
}): string {
  const { invoice, customer, job, lineItems } = data;
  const planNames: Record<string, string> = {
    basic: "Basic Clean",
    deep: "Deep Clean + Mineral Treatment",
    large: "Large Systems Cleaning",
    commercial: "Commercial Cleaning",
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${invoice.invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; padding: 20px; }
    .invoice { max-width: 800px; margin: 0 auto; background: white; padding: 40px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #22c55e; }
    .logo { font-size: 28px; font-weight: bold; color: #22c55e; }
    .logo span { color: #374151; }
    .invoice-info { text-align: right; }
    .invoice-info h2 { font-size: 24px; color: #374151; margin-bottom: 5px; }
    .invoice-info p { color: #6b7280; font-size: 14px; }
    .invoice-number { font-size: 16px; font-weight: 600; color: #22c55e; }
    .addresses { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .address-block h3 { font-size: 12px; text-transform: uppercase; color: #6b7280; margin-bottom: 10px; letter-spacing: 1px; }
    .address-block p { color: #374151; line-height: 1.6; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    .items-table th { background: #f9fafb; padding: 12px 15px; text-align: left; font-size: 12px; text-transform: uppercase; color: #6b7280; border-bottom: 2px solid #e5e7eb; }
    .items-table td { padding: 15px; border-bottom: 1px solid #e5e7eb; color: #374151; }
    .items-table .amount { text-align: right; font-weight: 500; }
    .totals { margin-left: auto; width: 300px; }
    .totals-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    .totals-row.total { font-size: 18px; font-weight: bold; color: #22c55e; border-bottom: none; border-top: 2px solid #22c55e; margin-top: 10px; padding-top: 15px; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
    .status.pending { background: #fef3c7; color: #d97706; }
    .status.paid { background: #d1fae5; color: #059669; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px; }
    .footer p { margin-bottom: 5px; }
    @media print { body { background: white; padding: 0; } .invoice { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="logo">Eco<span>Scrub</span></div>
      <div class="invoice-info">
        <h2>INVOICE</h2>
        <p class="invoice-number">${invoice.invoiceNumber}</p>
        <p>Date: ${new Date(invoice.createdAt).toLocaleDateString()}</p>
        <p>Status: <span class="status ${invoice.status}">${invoice.status}</span></p>
      </div>
    </div>
    
    <div class="addresses">
      <div class="address-block">
        <h3>Bill To</h3>
        <p><strong>${customer.firstName} ${customer.lastName}</strong></p>
        <p>${customer.address}</p>
        <p>${customer.city}, ${customer.state} ${customer.zipCode}</p>
        <p>${customer.email}</p>
        <p>${customer.phone}</p>
      </div>
      <div class="address-block">
        <h3>Service Details</h3>
        <p><strong>Service:</strong> ${planNames[job.planType] || job.planType}</p>
        <p><strong>Service Date:</strong> ${job.scheduledDate}</p>
        ${job.completedAt ? `<p><strong>Completed:</strong> ${new Date(job.completedAt).toLocaleDateString()}</p>` : ""}
      </div>
    </div>
    
    <table class="items-table">
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${lineItems.map(item => `
          <tr>
            <td>${item.description}</td>
            <td class="amount">$${item.amount.toFixed(2)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    
    <div class="totals">
      <div class="totals-row">
        <span>Subtotal</span>
        <span>$${parseFloat(invoice.amount).toFixed(2)}</span>
      </div>
      <div class="totals-row">
        <span>Tax</span>
        <span>$0.00</span>
      </div>
      <div class="totals-row total">
        <span>Total</span>
        <span>$${parseFloat(invoice.amount).toFixed(2)}</span>
      </div>
    </div>
    
    <div class="footer">
      <p><strong>Thank you for choosing EcoScrub!</strong></p>
      <p>Questions? Contact us at support@ecoscrub.com</p>
    </div>
  </div>
</body>
</html>`;
}
