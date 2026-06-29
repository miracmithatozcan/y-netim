import { db } from "../index.js";
import { campaigns, campaignRecipients, companies, templates } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { sendEmail, renderTemplate } from "./mailer.js";

/**
 * Batch email job processor
 * Processes pending recipients with 2 second delays between emails
 * Updates campaign status when complete
 */
export async function startBatchEmailJob(campaignId: string, userId: string): Promise<void> {
  try {
    // Get campaign with template
    const campaign = await db.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.userId, userId)),
      with: {
        template: true,
      },
    });

    if (!campaign || !campaign.template) {
      console.error(`Campaign ${campaignId} not found`);
      return;
    }

    // Get all pending recipients
    const pendingRecipients = await db.query.campaignRecipients.findMany({
      where: and(
        eq(campaignRecipients.campaignId, campaignId),
        eq(campaignRecipients.status, "pending")
      ),
      with: {
        company: true,
      },
      orderBy: [campaignRecipients.createdAt],
    });

    if (pendingRecipients.length === 0) {
      console.log(`No pending recipients for campaign ${campaignId}`);
      await markCampaignComplete(campaignId);
      return;
    }

    console.log(`Starting batch job for campaign ${campaignId}, ${pendingRecipients.length} recipients`);

    // Process each recipient with delay
    for (const recipient of pendingRecipients) {
      try {
        // Render personalized email
        const variables = {
          company_name: recipient.company.name,
          contact_person: recipient.company.contactPerson ?? recipient.company.name,
          email: recipient.company.email,
          industry: recipient.company.industry ?? "",
        };

        const subject = renderTemplate(campaign.template.subject, variables);
        const html = renderTemplate(campaign.template.body, variables);

        // Send email
        await sendEmail(recipient.company.email, subject, html);

        // Mark as success
        await db.update(campaignRecipients)
          .set({
            status: "success",
            sentAt: new Date(),
          })
          .where(eq(campaignRecipients.id, recipient.id));

        // Update campaign sent count
        const sentCountResult = await db.select({ count: sql<number>`count(*)` }).from(campaignRecipients).where(and(eq(campaignRecipients.campaignId, campaignId), eq(campaignRecipients.status, "success")));
        const sentCount = Number(sentCountResult[0]?.count ?? 0);
        
        await db.update(campaigns)
          .set({ sentCount })
          .where(eq(campaigns.id, campaignId));

        console.log(`Email sent to ${recipient.company.email}`);

        // Delay between emails (2 seconds to avoid spam limits)
        await new Promise(resolve => setTimeout(resolve, 2000));

      } catch (error: any) {
        console.error(`Failed to send to ${recipient.company.email}:`, error.message);

        // Mark as failed
        await db.update(campaignRecipients)
          .set({
            status: "failed",
            errorMessage: error.message,
          })
          .where(eq(campaignRecipients.id, recipient.id));

        // Update company status
        await db.update(companies)
          .set({ status: "failed" })
          .where(eq(companies.id, recipient.companyId));

        // Update campaign failed count
        const failedCountResult = await db.select({ count: sql<number>`count(*)` }).from(campaignRecipients).where(and(eq(campaignRecipients.campaignId, campaignId), eq(campaignRecipients.status, "failed")));
        const failedCount = Number(failedCountResult[0]?.count ?? 0);
        
        await db.update(campaigns)
          .set({ failedCount })
          .where(eq(campaigns.id, campaignId));

        // Continue with next recipient even if one fails
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // Mark campaign as complete
    await markCampaignComplete(campaignId);

  } catch (error: any) {
    console.error(`Batch job error for campaign ${campaignId}:`, error.message);
    // Mark campaign as paused on critical error
    await db.update(campaigns)
      .set({ status: "paused" })
      .where(eq(campaigns.id, campaignId));
  }
}

async function markCampaignComplete(campaignId: string): Promise<void> {
  await db.update(campaigns)
    .set({
      status: "completed",
      completedAt: new Date(),
    })
    .where(eq(campaigns.id, campaignId));
  
  console.log(`Campaign ${campaignId} completed`);
}
