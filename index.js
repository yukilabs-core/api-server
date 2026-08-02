import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import requestLogger from "./src/middleware/requestLogger.js";
import errorHandler from "./src/middleware/errorHandler.js";
import { metricsMiddleware } from "./src/middleware/metricsMiddleware.js";
import APIResponse from "./src/utils/response.js";

import taskRoutes from "./src/routes/tasks.js";
import authRoutes from "./src/routes/auth.js";
import dashboardRoutes from "./src/routes/dashboard.js";
import monitoringRoutes from "./src/routes/monitoring.js";
import authMiddleware from "./src/middleware/auth.middleware.js";
import requireRole from "./src/middleware/roleMiddleware.js";

const app = express();
const __dirname = dirname(fileURLToPath(import.meta.url));

app.use(helmet());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: "TOO_MANY_REQUESTS",
    message: "Too many requests, please try again later.",
  },
});

app.use(express.json());
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:4321",
      "https://portfolio.pages.dev",
      "https://yukilabs-core.pages.dev",
      "https://dainty-toffee-00e8a2.netlify.app",
      "https://knowledge-db-web.vercel.app",
      /^https:\/\/knowledge-db-web-[a-z0-9-]+-yukilabs\.vercel\.app$/, // Vercel preview
    ],
    credentials: true,
  }),
);

app.use(requestLogger);
app.use(metricsMiddleware);

app.use("/api/tasks", taskRoutes);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use(
  "/api/monitoring",
  authMiddleware,
  requireRole("admin"),
  monitoringRoutes,
);

const swaggerDocument = JSON.parse(
  readFileSync(join(__dirname, "swagger.json"), "utf-8"),
);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  process.stdout.write(`Server running on port ${PORT}\n`);
  process.stdout.write(`Swagger UI: http://localhost:${PORT}/api-docs\n`);
});
