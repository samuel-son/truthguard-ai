const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

async function generateAnswer(question) {
  const prompt = `Answer this question factually and informatively in 100-300 words with specific facts, dates, names and figures where applicable: ${question}`;
  const result = await model.generateContent(prompt);
  return result.response.text();
}

async function extractClaims(question, answer) {
  const prompt = `Extract all distinct verifiable factual claims from this text.
Return ONLY a valid JSON object like this: {"claims":[{"claim":"claim text","type":"fact"}]}
No markdown, no extra text.

Question: "${question}"
Answer: "${answer}"`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text();

  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    const arr = parsed.claims || parsed || [];
    return arr.map((item, i) => ({
      id: `claim_${i + 1}`,
      text: item.claim || item.text || item,
      type: item.type || "fact",
    }));
  } catch {
    const sentences = answer.match(/[^.!?]+[.!?]+/g) || [];
    return sentences.slice(0, 5).map((s, i) => ({
      id: `claim_${i + 1}`,
      text: s.trim(),
      type: "fact",
    }));
  }
}

async function verifyClaim(claim, searchEvidence) {
  const prompt = `You are a fact-checker. Analyze this claim against the evidence provided.

Claim: "${claim}"
${searchEvidence ? `Evidence:\n${searchEvidence}` : "No external evidence. Use your knowledge."}

Return ONLY valid JSON like this:
{"status":"verified","confidenceScore":95,"explanation":"one sentence explanation","verdict":"brief verdict"}

Status must be one of: verified, partially_verified, unverified, hallucination
confidenceScore must be 0-100`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text();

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

async function generateSummary(question, answer, verifiedClaims) {
  const claimSummary = verifiedClaims
    .map((c) => `- "${c.text}" → ${c.status} (${c.confidenceScore}%)`)
    .join("\n");

  const prompt = `Generate a brief analysis summary for these verification results.
Return ONLY valid JSON like this:
{"overallAssessment":"one paragraph","keyFindings":["finding1","finding2"],"recommendations":["rec1","rec2"]}

Question: "${question}"
Results:
${claimSummary}`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text();

  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return {
      overallAssessment: "Analysis completed with mixed results.",
      keyFindings: ["Some claims could not be fully verified"],
      recommendations: ["Cross-check with primary sources"],
    };
  }
}

module.exports = {
  generateAnswer,
  extractClaims,
  verifyClaim,
  generateSummary,
};