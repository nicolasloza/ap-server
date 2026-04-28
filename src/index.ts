import "dotenv/config";
import express from "express";
import cors from "cors";
import { healthRouter } from "./routes/health.routes.js";
import { propertiesRouter } from "./routes/properties.routes.js";
import { contactRouter } from "./routes/contact.routes.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

const origins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins,
    methods: ["GET", "HEAD", "OPTIONS", "POST"],
  })
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ name: "armandopepe-api", docs: "Ver README para rutas" });
});

app.use("/api/health", healthRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/contact", contactRouter);

app.listen(port, () => {
  console.log(`API en http://localhost:${port}`);
});
