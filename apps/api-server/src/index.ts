import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import pino from "pino";
import * as schema from "@workspace/db/schema";

// Routes
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import companiesRoutes from "./routes/companies.js";
// More routes will be added: participants, finance, templates, campaigns

dotenv.config();

const logger = pino({
  transport: process.env.NODE_ENV === "production" ? undefined : {
    target: "pino-pretty",
    options: { colorize: true },
  },
});

const PORT = process.env.PORT || 8080;
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  logger.error("DATABASE_URL is required");
  process.exit(1);
}

const client = postgres(DATABASE_URL);
export const db = drizzle(client, { schema });

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/companies", companiesRoutes);
// app.use("/api/participants", participantsRoutes);
// app.use("/api/finance", financeRoutes);
// app.use("/api/templates", templatesRoutes);
// app.use("/api/campaigns", campaignsRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  logger.info(`NEXUS API server running on port ${PORT}`);
});

export default app;
