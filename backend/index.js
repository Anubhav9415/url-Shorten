const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");
const { connectToMongoDB } = require("./connect");
const urlRoute = require("./routes/url");
const URL = require("./models/url");

const app = express();
const PORT = process.env.PORT || 8001;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/url";

// Attempt MongoDB connection; falls back cleanly to persistent JSON store if MongoDB is down
connectToMongoDB(MONGO_URI);

// Security and middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  // If a user opens /health directly in a web browser, redirect them to the visual UI
  if (req.accepts("html") && req.headers["sec-ch-ua"]) {
    return res.redirect("/");
  }
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: Date.now(),
  });
});

// Explicit favicon handler
app.get("/favicon.ico", (req, res) => {
  const faviconSvg = path.join(__dirname, "../frontend/public/favicon.svg");
  if (fs.existsSync(faviconSvg)) {
    res.setHeader("Content-Type", "image/svg+xml");
    return res.sendFile(faviconSvg);
  }
  return res.status(204).end();
});

// Rate limiting for URL shorten API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per 15 minutes
});
app.use("/url", limiter);
app.use("/url", urlRoute);

// Serve frontend static build if it exists
const frontendDistPath = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
}

// Redirect endpoint for shortened URLs
app.get("/:shortId", async (req, res) => {
  const shortId = req.params.shortId;

  // Ignore system files
  if (shortId === "robots.txt" || shortId === "sitemap.xml") {
    return res.status(404).end();
  }

  try {
    const entry = await URL.findOneAndUpdate(
      { shortId },
      { $push: { visitHistory: { timestamp: Date.now() } } }
    );

    if (!entry) {
      if (fs.existsSync(frontendDistPath)) {
        return res.status(404).sendFile(path.join(frontendDistPath, "index.html"));
      }
      return res.status(404).json({ error: "Short URL not found" });
    }

    return res.redirect(entry.redirectUrl);
  } catch (err) {
    console.error("Redirect error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Express 5 compatible SPA fallback
if (fs.existsSync(frontendDistPath)) {
  app.use((req, res, next) => {
    if (req.method === "GET" && req.accepts("html")) {
      return res.sendFile(path.join(frontendDistPath, "index.html"));
    }
    next();
  });
}

const server = app.listen(PORT, () => {
  console.log(`Server started successfully on port ${PORT}`);
  console.log(`Live URL: http://localhost:${PORT}`);
});

module.exports = { app, server };
