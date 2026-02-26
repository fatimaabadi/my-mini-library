import OpenAI from "openai";

// In-memory rate limiting (per Lambda instance)
const rateLimitMap = new Map();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(ip) {
  const now = Date.now();
  let record = rateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + RATE_WINDOW_MS };
  }
  record.count++;
  rateLimitMap.set(ip, record);
  // Cleanup stale
  for (const [k, v] of rateLimitMap) {
    if (now > v.resetAt) rateLimitMap.delete(k);
  }
  return record.count <= RATE_LIMIT;
}

export async function handler(event) {
  // CORS headers
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  // Handle preflight
  if (event.requestContext?.http?.method === "OPTIONS" || event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  // Rate limit
  const ip = event.requestContext?.http?.sourceIp || event.requestContext?.identity?.sourceIp || "unknown";
  if (!checkRateLimit(ip)) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: "Rate limit exceeded. Try again later." }) };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: "AI service not configured" }) };
  }

  let body;
  try {
    body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const { title, author, genre, description } = body || {};
  if (!title || !author) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "title and author are required" }) };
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
      return { statusCode: 502, headers, body: JSON.stringify({ error: "Empty response from AI model" }) };
    }

    const parsed = JSON.parse(raw);
    const summary = typeof parsed.summary === "string" ? parsed.summary : "";
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.filter((t) => typeof t === "string").slice(0, 10)
      : [];

    if (!summary) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: "AI returned invalid summary" }) };
    }

    return { statusCode: 200, headers, body: JSON.stringify({ summary, tags }) };
  } catch (err) {
    console.error("OpenAI error:", err.status, err.message, err.code);
    if (err.status === 401) {
      return { statusCode: 503, headers, body: JSON.stringify({ error: "Invalid OpenAI API key" }) };
    }
    if (err.status === 429) {
      const msg = err.code === "insufficient_quota"
        ? "OpenAI quota exceeded."
        : "OpenAI rate limit reached. Try again later.";
      return { statusCode: 429, headers, body: JSON.stringify({ error: msg }) };
    }
    return { statusCode: 500, headers, body: JSON.stringify({ error: "AI generation failed" }) };
  }
}
