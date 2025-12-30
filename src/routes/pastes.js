import express from "express";
import { nanoid } from "nanoid";
import { redis } from "../redis.js";

const router = express.Router();

//getting the time
function nowMs(req) {
  if (
    process.env.TEST_MODE === "1" &&
    req.headers["x-test-now-ms"]
  ) {
    return Number(req.headers["x-test-now-ms"]);
  }
  return Date.now();
}

// creating paste
router.post("/", async (req, res) => {
  const { content, ttl_seconds, max_views } = req.body;

  // validating
  if (!content || typeof content !== "string" || content.trim() === "") {
    return res.status(400).json({ error: "Invalid content" });
  }

  if (
    ttl_seconds !== undefined &&
    (!Number.isInteger(ttl_seconds) || ttl_seconds < 1)
  ) {
    return res.status(400).json({ error: "Invalid ttl_seconds" });
  }

  if (
    max_views !== undefined &&
    (!Number.isInteger(max_views) || max_views < 1)
  ) {
    return res.status(400).json({ error: "Invalid max_views" });
  }

  const id = nanoid(10);
  const createdAt = Date.now();
  const expiresAt = ttl_seconds
    ? createdAt + ttl_seconds * 1000
    : null;

  const paste = {
    content,
    max_views: max_views ?? null,
    views: 0,
    expires_at: expiresAt,
  };

  await redis.set(`paste:${id}`, paste);

  res.status(201).json({
    id,
    url: `${req.protocol}://${req.get("host")}/p/${id}`,
  });
});

// paste fetching
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  const paste = await redis.get(`paste:${id}`);

  if (!paste) {
    return res.status(404).json({ error: "Not found" });
  }

  const currentTime = nowMs(req);

  // checking for time to leave
  if (paste.expires_at && currentTime >= paste.expires_at) {
    await redis.del(`paste:${id}`);
    return res.status(404).json({ error: "Expired" });
  }

  // checking for view count
  if (paste.max_views !== null && paste.views >= paste.max_views) {
    return res.status(404).json({ error: "View limit exceeded" });
  }

  paste.views += 1;
  await redis.set(`paste:${id}`, paste);

  res.status(200).json({
    content: paste.content,
    remaining_views:
      paste.max_views !== null
        ? Math.max(paste.max_views - paste.views, 0)
        : null,
    expires_at: paste.expires_at
      ? new Date(paste.expires_at).toISOString()
      : null,
  });
});

// rendering the html
export async function renderPasteHTML(req, res, id) {
  const paste = await redis.get(`paste:${id}`);

  if (!paste) {
    return res.status(404).send("Not Found");
  }

  const currentTime = nowMs(req);

  if (paste.expires_at && currentTime >= paste.expires_at) {
    await redis.del(`paste:${id}`);
    return res.status(404).send("Expired");
  }

  if (paste.max_views !== null && paste.views >= paste.max_views) {
    return res.status(404).send("View limit exceeded");
  }

  paste.views += 1;
  await redis.set(`paste:${id}`, paste);

  res.status(200).send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Paste</title>
      </head>
      <body>
        <pre>${escapeHtml(paste.content)}</pre>
      </body>
    </html>
  `);
}

// for protection
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default router;
