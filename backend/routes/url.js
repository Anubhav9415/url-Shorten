const express = require("express");
const router = express.Router();
const {
  handleGenerateNewShortUrl,
  handleAiAnalyzeUrl,
  handleGetAnalytics,
  handleGetBatchAnalytics,
} = require("../controllers/url");

router.post("/", handleGenerateNewShortUrl);
router.post("/ai-analyze", handleAiAnalyzeUrl);
router.post("/batch", handleGetBatchAnalytics);
router.get("/analytics/:shortId", handleGetAnalytics);

module.exports = router;
