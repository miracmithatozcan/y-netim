import { Router } from "express";
import { db } from "../index.js";
import { campaigns, campaignRecipients, companies, templates } from "@workspace/db/schema";
import { eq, and, desc, inArray } from "drizzle-orm";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";
import { startBatchEmailJob } from "../lib/batchMailer.js";

const router = Router();

// Validation schemas
const createCampaignSchema = z.object({
  name: z.string().min(1, "Kampanya adı zorunludur"),
  templateId: z.string().uuid("Geçerli şablon ID giriniz"),
});

// GET /api/campaigns - List all campaigns
router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const data = await db.query.campaigns.findMany({
      where: eq(campaigns.userId, userId),
      orderBy: [desc(campaigns.createdAt)],
      with: {
        template: true,
      },
    });

    res.json(data);
  } catch (error: any) {
    console.error("Error fetching campaigns:", error);
    res.status(500).json({ error: "Kampanyalar yüklenirken hata oluştu" });
  }
});

// POST /api/campaigns - Create campaign
router.post("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const validatedData = createCampaignSchema.parse(req.body);

    // Verify template exists and belongs to user
    const template = await db.query.templates.findFirst({
      where: and(eq(templates.id, validatedData.templateId), eq(templates.userId, userId)),
    });

    if (!template) {
      return res.status(404).json({ error: "Şablon bulunamadı" });
    }

    const [newCampaign] = await db.insert(campaigns).values({
      name: validatedData.name,
      templateId: validatedData.templateId,
      userId,
      status: "draft",
    }).returning();

    res.status(201).json(newCampaign);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Doğrulama hatası", details: error.errors });
    }
    console.error("Error creating campaign:", error);
    res.status(500).json({ error: "Kampanya oluşturulurken hata oluştu" });
  }
});

// GET /api/campaigns/:id - Get single campaign
router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const campaignId = Array.isArray(id) ? id[0] : id;
    
    const campaign = await db.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.userId, userId)),
      with: {
        template: true,
        recipients: {
          with: {
            company: true,
          },
        },
      },
    });

    if (!campaign) {
      return res.status(404).json({ error: "Kampanya bulunamadı" });
    }

    res.json(campaign);
  } catch (error: any) {
    console.error("Error fetching campaign:", error);
    res.status(500).json({ error: "Kampanya yüklenirken hata oluştu" });
  }
});

// DELETE /api/campaigns/:id - Delete campaign
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const campaignId = Array.isArray(id) ? id[0] : id;

    // Check if campaign exists and belongs to user
    const existing = await db.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.userId, userId)),
    });

    if (!existing) {
      return res.status(404).json({ error: "Kampanya bulunamadı" });
    }

    // Don't allow deleting active campaigns
    if (existing.status === "sending") {
      return res.status(400).json({ error: "Aktif kampanya silinemez" });
    }

    await db.delete(campaigns).where(eq(campaigns.id, campaignId));

    res.status(204).send();
  } catch (error: any) {
    console.error("Error deleting campaign:", error);
    res.status(500).json({ error: "Kampanya silinirken hata oluştu" });
  }
});

// POST /api/campaigns/:id/send - Start batch email sending
router.post("/:id/send", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const campaignId = Array.isArray(id) ? id[0] : id;
    const { companyIds } = req.body as { companyIds?: string[] };

    if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
      return res.status(400).json({ error: "En az bir şirket seçilmelidir" });
    }

    // Check if campaign exists and belongs to user
    const campaign = await db.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.userId, userId)),
      with: {
        template: true,
      },
    });

    if (!campaign) {
      return res.status(404).json({ error: "Kampanya bulunamadı" });
    }

    if (campaign.status !== "draft") {
      return res.status(400).json({ error: "Kampanya zaten başlatılmış" });
    }

    // Verify all companies exist and belong to user
    const validCompanies = await db.query.companies.findMany({
      where: and(
        eq(companies.userId, userId),
        inArray(companies.id, companyIds)
      ),
    });

    if (validCompanies.length !== companyIds.length) {
      return res.status(400).json({ error: "Bazı şirketler bulunamadı veya size ait değil" });
    }

    // Create recipients
    const recipientsData = companyIds.map(companyId => ({
      campaignId: campaignId,
      companyId: companyId,
      status: "pending" as const,
    }));

    await db.insert(campaignRecipients).values(recipientsData);

    // Update campaign status
    const [updatedCampaign] = await db.update(campaigns)
      .set({
        status: "sending",
        totalRecipients: companyIds.length,
        startedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId))
      .returning();

    // Start batch email job (async, non-blocking)
    startBatchEmailJob(campaignId, userId);

    res.json({
      message: "Kampanya başlatıldı",
      campaign: updatedCampaign,
      recipientCount: companyIds.length,
    });
  } catch (error: any) {
    console.error("Error starting campaign:", error);
    res.status(500).json({ error: "Kampanya başlatılırken hata oluştu" });
  }
});

// GET /api/campaigns/:id/logs - Get send logs for campaign
router.get("/:id/logs", async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const campaignId = Array.isArray(id) ? id[0] : id;

    // Check if campaign exists and belongs to user
    const campaign = await db.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.userId, userId)),
    });

    if (!campaign) {
      return res.status(404).json({ error: "Kampanya bulunamadı" });
    }

    const logs = await db.query.campaignRecipients.findMany({
      where: eq(campaignRecipients.campaignId, campaignId),
      with: {
        company: true,
      },
      orderBy: [desc(campaignRecipients.createdAt)],
    });

    res.json(logs);
  } catch (error: any) {
    console.error("Error fetching campaign logs:", error);
    res.status(500).json({ error: "Gönderim logları yüklenirken hata oluştu" });
  }
});

export default router;
