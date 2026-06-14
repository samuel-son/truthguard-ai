/**
 * AI Service - TruthGuard AI
 * Handles answer generation, claim extraction,
 * fact verification and summary using Groq API
 */

const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Best model for free tier — higher rate limits
const FAST_MODEL = "llama-3.3-70b-versatile";

/**
 * Wait for a given number of milliseconds
 * Used to avoid hitting Groq rate limits
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call Groq with automatic retry on rate limit errors
 * Retries up to 3 times with increasing wait time
 */
async function callWithRetry(params, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const completion = await groq.chat.completions.create(params);
      return completion;
    } catch (error) {
      const isRateLimit =
        error?.error?.code === "rate_limit_exceeded" || error?.status === 429;

      if (isRateLimit && attempt < retries) {
        const waitTime = attempt * 2000;
        console.log(
          `[Groq] Rate limit hit — waiting ${waitTime / 1000}s before retry ${attempt}/${retries}`,
        );
        await sleep(waitTime);
      } else {
        throw error;
      }
    }
  }
}

/**
 * Generate an AI answer for the given question
 */
async function generateAnswer(question) {
  const completion = await callWithRetry({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content: `You are a knowledgeable assistant. Answer questions factually 
and informatively in 100-300 words with specific facts, dates, 
names and figures where applicable. Be clear and direct.`,
      },
      {
        role: "user",
        content: question,
      },
    ],
    max_tokens: 500,
    temperature: 0.3,
  });

  return completion.choices[0].message.content;
}

/**
 * Extract individual factual claims from an AI response
 */
async function extractClaims(question, answer) {
  await sleep(500);

  const completion = await callWithRetry({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content: `You are a fact-checking assistant. Extract all distinct 
verifiable factual claims from the given text.

Rules:
- Each claim must be a single complete factual statement
- Claims must be independently verifiable
- Include specific facts: dates, names, numbers, events
- Do NOT include opinions or subjective statements

Return ONLY a valid JSON object. No markdown, no extra text.
Format: {"claims":[{"claim":"claim text here","type":"fact"}]}`,
      },
      {
        role: "user",
        content: `Question: "${question}"\nAnswer: "${answer}"\n\nExtract all factual claims:`,
      },
    ],
    max_tokens: 800,
    temperature: 0.1,
  });

  const raw = completion.choices[0].message.content;

  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    const arr = parsed.claims || parsed || [];
    return arr.map((item, i) => ({
      id: `claim_${i + 1}`,
      text: item.claim || item.text || String(item),
      type: item.type || "fact",
    }));
  } catch {
    // Fallback — split answer into sentences as rough claims
    const sentences = answer.match(/[^.!?]+[.!?]+/g) || [];
    return sentences.slice(0, 5).map((s, i) => ({
      id: `claim_${i + 1}`,
      text: s.trim(),
      type: "fact",
    }));
  }
}

/**
 * Verify a single claim using AI knowledge and optional web evidence
 */
async function verifyClaim(claim, searchEvidence) {
  await sleep(700);

  const completion = await callWithRetry({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content: `You are a professional fact-checker. Analyze the given 
claim carefully and return ONLY valid JSON.

Scoring guide:
- verified:            score 85-100 (strong supporting evidence)
- partially_verified:  score 55-84  (some evidence, not definitive)
- unverified:          score 30-54  (no clear evidence either way)
- hallucination:       score 0-29   (evidence contradicts the claim)

Return format:
{"status":"verified","confidenceScore":95,"explanation":"one sentence explanation","verdict":"brief verdict"}

Status must be exactly one of: verified, partially_verified, unverified, hallucination
confidenceScore must be an integer from 0 to 100.
No markdown. No extra text. JSON only.`,
      },
      {
        role: "user",
        content: `Claim: "${claim}"
${
  searchEvidence
    ? `Evidence from trusted sources:\n${searchEvidence}`
    : "No external evidence available. Use your knowledge to verify."
}`,
      },
    ],
    max_tokens: 300,
    temperature: 0.1,
  });

  const raw = completion.choices[0].message.content;

  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return {
      status: "unverified",
      confidenceScore: 40,
      explanation: "Unable to verify this claim with available evidence.",
      verdict: "Insufficient evidence",
    };
  }
}

/**
 * Generate a final analysis summary for all verified claims
 */
async function generateSummary(question, answer, verifiedClaims) {
  await sleep(500);

  const claimSummary = verifiedClaims
    .map((c) => `- "${c.text}" → ${c.status} (${c.confidenceScore}%)`)
    .join("\n");

  const completion = await callWithRetry({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content: `You are an AI reliability analyst. Generate a concise 
analysis summary for the given verification results.

Return ONLY valid JSON. No markdown. No extra text.
Format:
{
  "overallAssessment": "one paragraph summary",
  "keyFindings": ["finding 1", "finding 2", "finding 3"],
  "recommendations": ["recommendation 1", "recommendation 2"]
}`,
      },
      {
        role: "user",
        content: `Question: "${question}"\n\nClaim verification results:\n${claimSummary}\n\nGenerate analysis summary:`,
      },
    ],
    max_tokens: 400,
    temperature: 0.2,
  });

  const raw = completion.choices[0].message.content;

  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return {
      overallAssessment:
        "Analysis completed. Review individual claim results for details.",
      keyFindings: ["Some claims could not be fully verified"],
      recommendations: ["Cross-check important facts with primary sources"],
    };
  }
}

module.exports = {
  generateAnswer,
  extractClaims,
  verifyClaim,
  generateSummary,
};
