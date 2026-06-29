import { Router } from "express";
import { eq, and, like, desc } from "drizzle-orm";
import { db } from "../index.js";
import { authMiddleware, type AuthRequest } from "../lib/auth.js";
import { companies, companyStatusEnum } from "@workspace/db/schema";

const router = Router();

// List companies
router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { status, search, industry } = req.query;

    let whereClause: any = eq(companies.userId, userId);

    if (status) {
      whereClause = and(whereClause, eq(companies.status, status as any));
    }

    if (industry) {
      whereClause = and(whereClause, eq(companies.industry, industry as string));
    }

    if (search) {
      whereClause = and(
        whereClause,
        like(companies.name, `%${search}%`)
      );
    }

    const result = await db.query.companies.findMany({
      where: whereClause,
      orderBy: [desc(companies.createdAt)],
    });

    res.json(result);
  } catch (error) {
    console.error("Get companies error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get company stats
router.get("/stats", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const result = await db.query.companies.findMany({
      where: eq(companies.userId, userId),
      columns: { status: true },
    });

    const stats = {
      pending: 0,
      sent: 0,
      failed: 0,
      unsubscribed: 0,
    };

    for (const company of result) {
      stats[company.status as keyof typeof stats]++;
    }

    res.json(stats);
  } catch (error) {
    console.error("Get company stats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create company
router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { name, email, contactPerson, industry, notes, status } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: "Name and email are required" });
    }

    const [newCompany] = await db.insert(companies).values({
      userId,
      name,
      email: email.toLowerCase(),
      contactPerson,
      industry,
      notes,
      status: status || "pending",
    }).returning();

    res.status(201).json(newCompany);
  } catch (error) {
    console.error("Create company error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Import companies (batch)
router.post("/import", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { companies: companiesData } = req.body;

    if (!Array.isArray(companiesData) || companiesData.length === 0) {
      return res.status(400).json({ error: "Companies array is required" });
    }

    const inserted = await db.insert(companies).values(
      companiesData.map((c: any) => ({
        userId,
        name: c.name,
        email: c.email?.toLowerCase(),
        contactPerson: c.contactPerson,
        industry: c.industry,
        notes: c.notes,
        status: c.status || "pending",
      }))
    ).returning();

    res.status(201).json(inserted);
  } catch (error) {
    console.error("Import companies error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single company
router.get("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    
    // Ensure id is a string
    const companyId = Array.isArray(id) ? id[0] : id;

    const company = await db.query.companies.findFirst({
      where: and(eq(companies.id, companyId), eq(companies.userId, userId)),
    });

    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }

    res.json(company);
  } catch (error) {
    console.error("Get company error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update company
router.patch("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { name, email, contactPerson, industry, notes, status } = req.body;
    
    // Ensure id is a string
    const companyId = Array.isArray(id) ? id[0] : id;

    const existing = await db.query.companies.findFirst({
      where: and(eq(companies.id, companyId), eq(companies.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Company not found" });
    }

    const [updated] = await db.update(companies).set({
      name,
      email: email?.toLowerCase(),
      contactPerson,
      industry,
      notes,
      status,
    }).where(and(eq(companies.id, companyId), eq(companies.userId, userId))).returning();

    res.json(updated);
  } catch (error) {
    console.error("Update company error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete company
router.delete("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    
    // Ensure id is a string
    const companyId = Array.isArray(id) ? id[0] : id;

    const existing = await db.query.companies.findFirst({
      where: and(eq(companies.id, companyId), eq(companies.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Company not found" });
    }

    await db.delete(companies).where(and(eq(companies.id, companyId), eq(companies.userId, userId)));

    res.status(204).send();
  } catch (error) {
    console.error("Delete company error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
