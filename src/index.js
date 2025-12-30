import dotenv from "dotenv";
dotenv.config(); 

import express from "express";
import ServerlessHttp from "serverless-http";
import cors from "cors";

import healthRouter from "./routes/health.js";
import pastesRouter from "./routes/pastes.js";


import "./redis.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json());

// health and paste api

app.use("/api/healthz", healthRouter);
app.use("/api/pastes", pastesRouter);

// paste view api
app.get("/p/:id", async (req, res) => {
  const { id } = req.params;
  const pastesModule = await import("./routes/pastes.js");
  return pastesModule.renderPasteHTML(req, res, id);
});


if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// for vercel
export default ServerlessHttp(app);
