import "dotenv/config";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import OpenAI from "openai";

// Load .env.local if present (dev environment)
const __dirname = dirname(fileURLToPath(import.meta.url));
const envLocalPath = resolve(__dirname, "../.env.local");
if (existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}

const app = express();
app.use(express.json());
app.use(cors());

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, 10 req / min / IP)
// ---------------------------------------------------------------------------
const rateLimitMap = new Map();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;

function rateLimit(req, res, next) {
  const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
  const now = Date.now();
  let record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + RATE_WINDOW_MS };
  }

  record.count++;
  rateLimitMap.set(ip, record);

  if (record.count > RATE_LIMIT) {
    return res.status(429).json({ error: "Rate limit exceeded. Try again later." });
  }
  next();
}

// Periodic cleanup of stale entries
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of rateLimitMap) {
    if (now > rec.resetAt) rateLimitMap.delete(ip);
  }
}, RATE_WINDOW_MS);

// ---------------------------------------------------------------------------
// POST /api/ai/summarize
// ---------------------------------------------------------------------------
app.post("/api/ai/summarize", rateLimit, async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "AI service not configured (missing OPENAI_API_KEY)" });
  }

  const { title, author, genre, description } = req.body || {};

  if (!title || !author) {
    return res.status(400).json({ error: "title and author are required" });
  }

  const openai = new OpenAI({ apiKey });
  const model = process.env.OPENAI_MODEL || "gpt-4.1";

  try {
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: [
            "You are a helpful librarian assistant. Given a book's metadata,",
            "produce a concise summary (2-3 sentences) and a list of 4-6 relevant tags.",
            "Respond ONLY with valid JSON in this exact format:",
            '{ "summary": "...", "tags": ["tag1", "tag2", ...] }',
            "Rules:",
            "- Summarize ONLY the information provided. Do not hallucinate plot details.",
            "- Do not include personal data or opinions.",
            "- Tags should be lowercase, single words or hyphenated phrases.",
          ].join(" "),
        },
        {
          role: "user",
          content: [
            `Title: ${title}`,
            `Author: ${author}`,
            genre ? `Genre: ${genre}` : "",
            description ? `Description: ${description}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 300,
      temperature: 0.4,
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      return res.status(502).json({ error: "Empty response from AI model" });
    }

    const parsed = JSON.parse(raw);

    // Validate shape
    const summary =
      typeof parsed.summary === "string" ? parsed.summary : "";
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.filter((t) => typeof t === "string").slice(0, 10)
      : [];

    if (!summary) {
      return res.status(502).json({ error: "AI returned invalid summary" });
    }

    return res.json({ summary, tags });
  } catch (err) {
    console.error("OpenAI error:", err.status, err.message, err.code);

    if (err.status === 401) {
      return res.status(503).json({ error: "Invalid OpenAI API key" });
    }
    if (err.status === 429) {
      const msg = err.code === "insufficient_quota"
        ? "OpenAI quota exceeded. Please add credits at platform.openai.com/billing."
        : "OpenAI rate limit reached. Try again later.";
      return res.status(429).json({ error: msg });
    }

    return res.status(500).json({ error: "AI generation failed" });
  }
});

// ---------------------------------------------------------------------------
// Static file serving (production only)
// ---------------------------------------------------------------------------
const distPath = resolve(__dirname, "../dist");
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(resolve(distPath, "index.html"));
  });
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`);
});
