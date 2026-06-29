import { Router } from "express";
import { db } from "../index.js";
import { participants, participantStatusEnum } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// Validation schemas
const createParticipantSchema = z.object({
  name: z.string().min(1, "Ad soyad zorunludur"),
  email: z.string().email("Geçerli bir email giriniz"),
  phone: z.string().optional(),
  ticketType: z.string().min(1, "Bilet türü zorunludur"),
  notes: z.string().optional(),
  status: z.enum(["registered", "confirmed", "checked_in", "cancelled"]).optional(),
});

const updateParticipantSchema = createParticipantSchema.partial();

// GET /api/participants - List all participants
router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { status, search, ticketType } = req.query;
    
    let whereConditions = [eq(participants.userId, userId)];
    
    if (status && typeof status === "string") {
      whereConditions.push(eq(participants.status, status as any));
    }
    
    if (search && typeof search === "string") {
      whereConditions.push(
        eq(participants.name, search) || 
        eq(participants.email, search)
      );
    }
    
    if (ticketType && typeof ticketType === "string") {
      whereConditions.push(eq(participants.ticketType, ticketType));
    }

    const data = await db.query.participants.findMany({
      where: and(...whereConditions),
      orderBy: [desc(participants.createdAt)],
    });

    // Get stats
    const allParticipants = await db.query.participants.findMany({
      where: eq(participants.userId, userId),
    });
    
    const stats = {
      total: allParticipants.length,
      registered: allParticipants.filter((p: any) => p.status === "registered").length,
      confirmed: allParticipants.filter((p: any) => p.status === "confirmed").length,
      checkedIn: allParticipants.filter((p: any) => p.status === "checked_in").length,
      cancelled: allParticipants.filter((p: any) => p.status === "cancelled").length,
    };

    res.json({ data, stats });
  } catch (error: any) {
    console.error("Error fetching participants:", error);
    res.status(500).json({ error: "Katılımcılar yüklenirken hata oluştu" });
  }
});

// POST /api/participants - Create participant
router.post("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validatedData = createParticipantSchema.parse(req.body);

    const [newParticipant] = await db.insert(participants).values({
      ...validatedData,
      userId,
      status: validatedData.status || "registered",
    }).returning();

    res.status(201).json(newParticipant);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error creating participant:", error);
    res.status(500).json({ error: "Katılımcı oluşturulurken hata oluştu" });
  }
});

// GET /api/participants/stats - Get participant statistics
router.get("/stats", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const allParticipants = await db.query.participants.findMany({
      where: eq(participants.userId, userId),
    });
    
    const stats = {
      total: allParticipants.length,
      registered: allParticipants.filter((p: any) => p.status === "registered").length,
      confirmed: allParticipants.filter((p: any) => p.status === "confirmed").length,
      checkedIn: allParticipants.filter((p: any) => p.status === "checked_in").length,
      cancelled: allParticipants.filter((p: any) => p.status === "cancelled").length,
    };

    res.json(stats);
  } catch (error: any) {
    console.error("Error fetching participant stats:", error);
    res.status(500).json({ error: "İstatistikler yüklenirken hata oluştu" });
  }
});

// GET /api/participants/:id - Get single participant
router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const participant = await db.query.participants.findFirst({
      where: and(eq(participants.id, Array.isArray(id) ? id[0] : id), eq(participants.userId, userId)),
    });

    if (!participant) {
      return res.status(404).json({ error: "Katılımcı bulunamadı" });
    }

    res.json(participant);
  } catch (error: any) {
    console.error("Error fetching participant:", error);
    res.status(500).json({ error: "Katılımcı yüklenirken hata oluştu" });
  }
});

// PATCH /api/participants/:id - Update participant
router.patch("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const validatedData = updateParticipantSchema.parse(req.body);

    // Check if participant exists and belongs to user
    const existing = await db.query.participants.findFirst({
      where: and(eq(participants.id, Array.isArray(id) ? id[0] : id), eq(participants.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Katılımcı bulunamadı" });
    }

    const [updated] = await db.update(participants)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(participants.id, Array.isArray(id) ? id[0] : id))
      .returning();

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error updating participant:", error);
    res.status(500).json({ error: "Katılımcı güncellenirken hata oluştu" });
  }
});

// DELETE /api/participants/:id - Delete participant
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    // Check if participant exists and belongs to user
    const existing = await db.query.participants.findFirst({
      where: and(eq(participants.id, Array.isArray(id) ? id[0] : id), eq(participants.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Katılımcı bulunamadı" });
    }

    await db.delete(participants).where(eq(participants.id, Array.isArray(id) ? id[0] : id));

    res.status(204).send();
  } catch (error: any) {
    console.error("Error deleting participant:", error);
    res.status(500).json({ error: "Katılımcı silinirken hata oluştu" });
  }
});

// POST /api/participants/:id/checkin - Check-in participant
router.post("/:id/checkin", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    // Check if participant exists and belongs to user
    const existing = await db.query.participants.findFirst({
      where: and(eq(participants.id, Array.isArray(id) ? id[0] : id), eq(participants.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Katılımcı bulunamadı" });
    }

    const [updated] = await db.update(participants)
      .set({ 
        status: "checked_in", 
        checkedInAt: new Date(),
        updatedAt: new Date() 
      })
      .where(eq(participants.id, Array.isArray(id) ? id[0] : id))
      .returning();

    res.json(updated);
  } catch (error: any) {
    console.error("Error checking in participant:", error);
    res.status(500).json({ error: "Check-in işlemi başarısız oldu" });
  }
});

export default router;
