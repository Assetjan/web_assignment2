import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

import { buildProfilePayload } from "./services/profileService.js";

dotenv.config();

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/api/profile", async (req, res) => {
  try {
    const payload = await buildProfilePayload();
    res.json(payload);
  } catch (err) {
    const message = err?.message || "Unknown server error";
    res.status(500).json({ error: true, message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
