/**
 * Analysis Routes
 * Core AI hallucination detection pipeline
 */

const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/auth");
const { analysisValidator } = require("../middleware/validation");
const {
  generateAnswer,
  extractClaims,
  verifyClaim,
  generateSummary,
} = require("../services/openaiService");
const { gatherEvidence } = require("../services/verificationService");
const {
  saveQuestion,
  saveResponse,
  saveClaims,
  getResponseByQuestionId,
  getClaimsByResponseId,
  updateUserStats,
} = require("../services/dbService");

/**
 * POST /api/analysis/analyze
 * Full analysis pipeline: generate → extract claims → verify → score
 */
// Development-only endpoint to reproduce analysis pipeline errors without auth
if (process.env.NODE_ENV === "development") {
  router.post("/dev-analyze", analysisValidator, async (req, res) => {
    const { question } = req.body;
    const userId = "dev_user";

    try {
      const questionId = await saveQuestion(userId, question);

      console.log(
        `[Dev Analysis] Generating answer for: "${question.substring(0, 60)}..."`,
      );
      const answer = await generateAnswer(question);

      console.log("[Dev Analysis] Extracting factual claims...");
      const rawClaims = await extractClaims(question, answer);

      if (!rawClaims || rawClaims.length === 0) {
        const responseId = await saveResponse(questionId, {
          response: answer,
          reliabilityScore: 50,
          totalClaims: 0,
          verifiedClaims: 0,
          hallucinationsCount: 0,
        });

        return res.json({
          questionId,
          responseId,
          question,
          answer,
          claims: [],
          reliabilityScore: 50,
          message: "No verifiable claims extracted",
        });
      }

      console.log(`[Dev Analysis] Verifying ${rawClaims.length} claims...`);

      const verifiedClaims = await Promise.all(
        rawClaims.map(async (claim) => {
          const { searchResults, evidenceText } = await gatherEvidence(
            claim.text,
          );
          const verification = await verifyClaim(claim.text, evidenceText);
          return {
            ...claim,
            status: verification.status,
            confidenceScore: verification.confidenceScore,
            explanation: verification.explanation,
            verdict: verification.verdict,
            sources: searchResults.slice(0, 3),
          };
        }),
      );

      const reliabilityScore = calculateReliabilityScore(verifiedClaims);
      const hallucinationsCount = verifiedClaims.filter(
        (c) => c.status === "hallucination",
      ).length;
      const verifiedCount = verifiedClaims.filter(
        (c) => c.status === "verified",
      ).length;

      const summary = await generateSummary(question, answer, verifiedClaims);

      const responseId = await saveResponse(questionId, {
        response: answer,
        reliabilityScore,
        totalClaims: verifiedClaims.length,
        verifiedClaims: verifiedCount,
        hallucinationsCount,
        summary,
      });

      await saveClaims(responseId, verifiedClaims);

      return res.json({
        questionId,
        responseId,
        question,
        answer,
        claims: verifiedClaims,
        reliabilityScore,
        hallucinationsCount,
        totalClaims: verifiedClaims.length,
        verifiedCount,
        summary,
      });
    } catch (error) {
      console.error("[Dev Analysis] Pipeline error:", error);
      return res
        .status(500)
        .json({
          error: `Dev analysis failed: ${error.message}`,
          details: error.stack,
        });
    }
  });
}

router.post("/analyze", verifyToken, analysisValidator, async (req, res) => {
  const { question } = req.body;
  const userId = req.user.uid;

  try {
    // ── Step 1: Save question ──────────────────────────────────────────────
    const questionId = await saveQuestion(userId, question);

    // ── Step 2: Generate AI answer ────────────────────────────────────────
    console.log(
      `[Analysis] Generating answer for: "${question.substring(0, 60)}..."`,
    );
    const answer = await generateAnswer(question);

    // ── Step 3: Extract claims ─────────────────────────────────────────────
    console.log("[Analysis] Extracting factual claims...");
    const rawClaims = await extractClaims(question, answer);

    if (!rawClaims || rawClaims.length === 0) {
      // No claims found — save basic response
      const responseId = await saveResponse(questionId, {
        response: answer,
        reliabilityScore: 50,
        totalClaims: 0,
        verifiedClaims: 0,
        hallucinationsCount: 0,
      });

      await updateUserStats(userId, "totalQuestions");

      return res.json({
        questionId,
        responseId,
        question,
        answer,
        claims: [],
        reliabilityScore: 50,
        message: "No verifiable claims extracted",
      });
    }

    // ── Step 4: Verify each claim (parallel) ─────────────────────────────
    console.log(`[Analysis] Verifying ${rawClaims.length} claims...`);

    const verifiedClaims = await Promise.all(
      rawClaims.map(async (claim) => {
        // Gather web evidence
        const { searchResults, evidenceText } = await gatherEvidence(
          claim.text,
        );

        // AI-powered verification against evidence
        const verification = await verifyClaim(claim.text, evidenceText);

        return {
          ...claim,
          status: verification.status,
          confidenceScore: verification.confidenceScore,
          explanation: verification.explanation,
          verdict: verification.verdict,
          sources: searchResults.slice(0, 3),
        };
      }),
    );

    // ── Step 5: Calculate reliability score ───────────────────────────────
    const reliabilityScore = calculateReliabilityScore(verifiedClaims);
    const hallucinationsCount = verifiedClaims.filter(
      (c) => c.status === "hallucination",
    ).length;
    const verifiedCount = verifiedClaims.filter(
      (c) => c.status === "verified",
    ).length;

    // ── Step 6: Generate summary ───────────────────────────────────────────
    const summary = await generateSummary(question, answer, verifiedClaims);

    // ── Step 7: Persist to Firestore ───────────────────────────────────────
    const responseId = await saveResponse(questionId, {
      response: answer,
      reliabilityScore,
      totalClaims: verifiedClaims.length,
      verifiedClaims: verifiedCount,
      hallucinationsCount,
      summary,
    });

    await saveClaims(responseId, verifiedClaims);
    await updateUserStats(userId, "totalQuestions");
    await updateUserStats(userId, "totalVerifications");

    console.log(
      `[Analysis] Complete. Score: ${reliabilityScore}%, Hallucinations: ${hallucinationsCount}`,
    );

    // ── Step 8: Return full result ─────────────────────────────────────────
    res.json({
      questionId,
      responseId,
      question,
      answer,
      claims: verifiedClaims,
      reliabilityScore,
      hallucinationsCount,
      totalClaims: verifiedClaims.length,
      verifiedCount,
      summary,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Analysis] Pipeline error:", error);

    if (error.code === "insufficient_quota") {
      return res
        .status(429)
        .json({ error: "AI API quota exceeded. Please try again later." });
    }

    res.status(500).json({
      error:
        process.env.NODE_ENV === "development"
          ? `Analysis failed: ${error.message}`
          : "Analysis failed. Please try again.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

/**
 * GET /api/analysis/result/:questionId
 * Fetch existing analysis result
 */
router.get("/result/:questionId", verifyToken, async (req, res) => {
  try {
    const response = await getResponseByQuestionId(req.params.questionId);
    if (!response) {
      return res.status(404).json({ error: "Analysis not found" });
    }

    const claims = await getClaimsByResponseId(response.id);

    res.json({ response, claims });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch result" });
  }
});

/**
 * Calculate overall reliability score from claims
 * Weighted average considering hallucinations heavily
 */
function calculateReliabilityScore(claims) {
  if (!claims.length) return 50;

  // Weight each claim by status
  const weights = {
    verified: 1.0,
    partially_verified: 0.6,
    unverified: 0.3,
    hallucination: 0.0,
  };

  const weightedSum = claims.reduce((sum, claim) => {
    const w = weights[claim.status] ?? 0.3;
    return sum + claim.confidenceScore * w;
  }, 0);

  const maxPossible = claims.reduce((sum, claim) => sum + 100, 0);
  const rawScore = (weightedSum / maxPossible) * 100;

  // Apply penalty for hallucinations
  const hallucinationPenalty =
    claims.filter((c) => c.status === "hallucination").length * 8;

  return Math.max(
    0,
    Math.min(100, Math.round(rawScore - hallucinationPenalty)),
  );
}

module.exports = router;
