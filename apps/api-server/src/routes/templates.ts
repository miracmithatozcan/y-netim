import { Router } from "express";
import { db } from "../index.js";
import { templates } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// Validation schemas
const createTemplateSchema = z.object({
  name: z.string().min(1, "Şablon adı zorunludur"),
  subject: z.string().min(1, "Konu zorunludur"),
  body: z.string().min(1, "İçerik zorunludur"),
});

const updateTemplateSchema = createTemplateSchema.partial();

// GET /api/templates - List all templates
router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const data = await db.query.templates.findMany({
      where: eq(templates.userId, userId),
      orderBy: [desc(templates.createdAt)],
    });

    res.json(data);
  } catch (error: any) {
    console.error("Error fetching templates:", error);
    res.status(500).json({ error: "Şablonlar yüklenirken hata oluştu" });
  }
});

// POST /api/templates - Create template
router.post("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validatedData = createTemplateSchema.parse(req.body);

    const [newTemplate] = await db.insert(templates).values({
      ...validatedData,
      userId,
    }).returning();

    res.status(201).json(newTemplate);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error creating template:", error);
    res.status(500).json({ error: "Şablon oluşturulurken hata oluştu" });
  }
});

// GET /api/templates/:id - Get single template
router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const template = await db.query.templates.findFirst({
      where: and(eq(templates.id, Array.isArray(id) ? id[0] : id), eq(templates.userId, userId)),
    });

    if (!template) {
      return res.status(404).json({ error: "Şablon bulunamadı" });
    }

    res.json(template);
  } catch (error: any) {
    console.error("Error fetching template:", error);
    res.status(500).json({ error: "Şablon yüklenirken hata oluştu" });
  }
});

// PATCH /api/templates/:id - Update template
router.patch("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const validatedData = updateTemplateSchema.parse(req.body);

    // Check if template exists and belongs to user
    const existing = await db.query.templates.findFirst({
      where: and(eq(templates.id, Array.isArray(id) ? id[0] : id), eq(templates.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Şablon bulunamadı" });
    }

    const [updated] = await db.update(templates)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(templates.id, Array.isArray(id) ? id[0] : id))
      .returning();

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error updating template:", error);
    res.status(500).json({ error: "Şablon güncellenirken hata oluştu" });
  }
});

// DELETE /api/templates/:id - Delete template
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    // Check if template exists and belongs to user
    const existing = await db.query.templates.findFirst({
      where: and(eq(templates.id, Array.isArray(id) ? id[0] : id), eq(templates.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Şablon bulunamadı" });
    }

    await db.delete(templates).where(eq(templates.id, Array.isArray(id) ? id[0] : id));

    res.status(204).send();
  } catch (error: any) {
    console.error("Error deleting template:", error);
    res.status(500).json({ error: "Şablon silinirken hata oluştu" });
  }
});

export default router;
