import { Router } from "express";
import { eq, desc, and, sql, gte, lte } from "drizzle-orm";
import { db } from "../index.js";
import { authMiddleware, type AuthRequest } from "../lib/auth.js";
import {
  companies,
  participants,
  financeEntries,
  campaigns,
  campaignRecipients,
} from "@workspace/db/schema";

const router = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;

    // Get all counts in parallel
    const [
      companyStats,
      participantStats,
      financeSummary,
      campaignStats,
    ] = await Promise.all([
      // Company stats
      db.select({
        status: companies.status,
        count: sql<number>`count(*)`.mapWith(Number),
      })
        .from(companies)
        .where(eq(companies.userId, userId))
        .groupBy(companies.status),

      // Participant stats
      db.select({
        status: participants.status,
        count: sql<number>`count(*)`.mapWith(Number),
      })
        .from(participants)
        .where(eq(participants.userId, userId))
        .groupBy(participants.status),

      // Finance summary
      db.select({
        totalIncome: sql<string>`COALESCE(SUM(CASE WHEN ${financeEntries.type} = 'income' THEN ${financeEntries.amount} ELSE 0 END), '0')`,
        totalExpense: sql<string>`COALESCE(SUM(CASE WHEN ${financeEntries.type} = 'expense' THEN ${financeEntries.amount} ELSE 0 END), '0')`,
      })
        .from(financeEntries)
        .where(eq(financeEntries.userId, userId)),

      // Campaign stats - total
      db.select({
        count: sql<number>`count(*)`.mapWith(Number),
      })
        .from(campaigns)
        .where(eq(campaigns.userId, userId)),

      // Active campaigns (separate query)
      db.select({
        count: sql<number>`count(*)`.mapWith(Number),
      })
        .from(campaigns)
        .where(and(eq(campaigns.userId, userId), eq(campaigns.status, "sending"))),
    ]);

    // Process company stats
    const companiesByStatus = {
      pending: 0,
      sent: 0,
      failed: 0,
      unsubscribed: 0,
    };
    let totalCompanies = 0;
    for (const stat of companyStats) {
      companiesByStatus[stat.status as keyof typeof companiesByStatus] = stat.count;
      totalCompanies += stat.count;
    }

    // Process participant stats
    const participantsByStatus = {
      registered: 0,
      confirmed: 0,
      checkedIn: 0,
      cancelled: 0,
    };
    let totalParticipants = 0;
    for (const stat of participantStats) {
      participantsByStatus[stat.status as keyof typeof participantsByStatus] = stat.count;
      totalParticipants += stat.count;
    }

    // Process finance summary
    const financeData = financeSummary[0];
    const totalIncome = parseFloat(financeData.totalIncome);
    const totalExpense = parseFloat(financeData.totalExpense);
    const netBalance = totalIncome - totalExpense;

    // Process campaign stats
    const totalCampaignsData = campaignStats[0];
    const activeCampaignsData = campaignStats[1];

    res.json({
      totalCompanies,
      companiesByStatus,
      totalParticipants,
      participantsByStatus,
      financeSummary: {
        totalIncome: totalIncome.toString(),
        totalExpense: totalExpense.toString(),
        netBalance: netBalance.toString(),
      },
      totalCampaigns: totalCampaignsData.count,
      activeCampaigns: activeCampaignsData.count,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
