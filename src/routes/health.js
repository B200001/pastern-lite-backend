import express from "express";
import { redis } from "../redis.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    //checking
    await redis.set("healthcheck", "ok", { ex: 5 });
    const value = await redis.get("healthcheck");

    if (value !== "ok") {
      throw new Error("Redis read/write failed");
    }

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(500).json({ ok: false });
  }
});

export default router;
