import { Router } from "express";
import { db } from "../index.js";
import { financeEntries, financeTypeEnum } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// Validation schemas
const createFinanceSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().min(1, "Kategori zorunludur"),
  amount: z.number().positive("Tutar pozitif olmalıdır"),
  description: z.string().min(1, "Açıklama zorunludur"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-MM-DD formatında olmalıdır"),
  notes: z.string().optional(),
});

const updateFinanceSchema = createFinanceSchema.partial();

// GET /api/finance - List all finance entries
router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { type, category } = req.query;
    
    let whereConditions = [eq(financeEntries.userId, userId)];
    
    if (type && typeof type === "string") {
      whereConditions.push(eq(financeEntries.type, type as any));
    }
    
    if (category && typeof category === "string") {
      whereConditions.push(eq(financeEntries.category, category));
    }

    const data = await db.query.financeEntries.findMany({
      where: and(...whereConditions),
      orderBy: [desc(financeEntries.date), desc(financeEntries.createdAt)],
    });

    res.json(data);
  } catch (error: any) {
    console.error("Error fetching finance entries:", error);
    res.status(500).json({ error: "Finans kayıtları yüklenirken hata oluştu" });
  }
});

// POST /api/finance - Create finance entry
router.post("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validatedData = createFinanceSchema.parse(req.body);

    const [newEntry] = await db.insert(financeEntries).values({
      ...validatedData,
      userId,
      amount: validatedData.amount.toString(),
    }).returning();

    res.status(201).json(newEntry);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error creating finance entry:", error);
    res.status(500).json({ error: "Finans kaydı oluşturulurken hata oluştu" });
  }
});

// GET /api/finance/summary - Get finance summary
router.get("/summary", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const entries = await db.query.financeEntries.findMany({
      where: eq(financeEntries.userId, userId),
    });
    
    const totalIncome = entries
      .filter((e: any) => e.type === "income")
      .reduce((sum: number, e: any) => sum + parseFloat(e.amount), 0);
    
    const totalExpense = entries
      .filter((e: any) => e.type === "expense")
      .reduce((sum: number, e: any) => sum + parseFloat(e.amount), 0);
    
    const balance = totalIncome - totalExpense;

    res.json({
      totalIncome,
      totalExpense,
      balance,
      count: entries.length,
    });
  } catch (error: any) {
    console.error("Error fetching finance summary:", error);
    res.status(500).json({ error: "Finans özeti yüklenirken hata oluştu" });
  }
});

// GET /api/finance/:id - Get single finance entry
router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const entryId = Array.isArray(id) ? id[0] : id;
    
    const entry = await db.query.financeEntries.findFirst({
      where: and(eq(financeEntries.id, entryId), eq(financeEntries.userId, userId)),
    });

    if (!entry) {
      return res.status(404).json({ error: "Finans kaydı bulunamadı" });
    }

    res.json(entry);
  } catch (error: any) {
    console.error("Error fetching finance entry:", error);
    res.status(500).json({ error: "Finans kaydı yüklenirken hata oluştu" });
  }
});

// PATCH /api/finance/:id - Update finance entry
router.patch("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const entryId = Array.isArray(id) ? id[0] : id;
    
    const validatedData = updateFinanceSchema.parse(req.body);

    // Check if entry exists and belongs to user
    const existing = await db.query.financeEntries.findFirst({
      where: and(eq(financeEntries.id, entryId), eq(financeEntries.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Finans kaydı bulunamadı" });
    }

    const [updated] = await db.update(financeEntries)
      .set({ ...validatedData, amount: validatedData.amount?.toString(), updatedAt: new Date() })
      .where(eq(financeEntries.id, entryId))
      .returning();

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error updating finance entry:", error);
    res.status(500).json({ error: "Finans kaydı güncellenirken hata oluştu" });
  }
});

// DELETE /api/finance/:id - Delete finance entry
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const entryId = Array.isArray(id) ? id[0] : id;

    // Check if entry exists and belongs to user
    const existing = await db.query.financeEntries.findFirst({
      where: and(eq(financeEntries.id, entryId), eq(financeEntries.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Finans kaydı bulunamadı" });
    }

    await db.delete(financeEntries).where(eq(financeEntries.id, entryId));

    res.status(204).send();
  } catch (error: any) {
    console.error("Error deleting finance entry:", error);
    res.status(500).json({ error: "Finans kaydı silinirken hata oluştu" });
  }
});

export default router;
