import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { healthRouter } from "./routes/health.routes.js";
import { propertiesRouter } from "./routes/properties.routes.js";
import { contactRouter } from "./routes/contact.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { adminUploadsRouter } from "./routes/admin/uploads.routes.js";
import { adminPropertiesRouter } from "./routes/admin/properties.routes.js";
import { adminUsersRouter } from "./routes/admin/users.routes.js";
import { requireAuth } from "./middleware/requireAuth.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

const origins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins,
    credentials: true,
    methods: ["GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE"],
  })
);
app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({ name: "armandopepe-api", docs: "Ver README para rutas" });
});

app.use("/api/health", healthRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/contact", contactRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin/uploads", requireAuth, adminUploadsRouter);
app.use("/api/admin/properties", requireAuth, adminPropertiesRouter);
app.use("/api/admin/users", requireAuth, adminUsersRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled API error", err);
  const message = err instanceof Error ? err.message : "Error interno del servidor";
  res.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`API en http://localhost:${port}`);
});
