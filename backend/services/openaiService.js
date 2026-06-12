/**
 * OpenAI Service
 * Handles AI response generation and claim extraction using GPT-4
 */

const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate an AI answer for the given question
 * @param {string} question - User's question
 * @returns {Promise<string>} - AI-generated response
 */
async function generateAnswer(question) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a knowledgeable assistant. Answer the user's question factually and informatively. 
        Provide a clear, detailed response with specific facts, dates, names, and figures where applicable.
        Keep responses between 100-300 words. Be direct and informative.`
      },
      {
        role: 'user',
        content: question
      }
    ],
    max_tokens: 500,
    temperature: 0.3
  });

  return completion.choices[0].message.content;
}

/**
 * Extract individual factual claims from an AI response
 * @param {string} question - Original question
 * @param {string} answer - AI-generated answer
 * @returns {Promise<Array>} - Array of extracted claims
 */
async function extractClaims(question, answer) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a fact-checking assistant specializing in claim extraction.
        
Your task: Extract all distinct, verifiable factual claims from the given text.

Rules:
- Each claim must be a single, complete factual statement
- Claims must be independently verifiable
- Include specific facts: dates, names, numbers, events, statistics
- Do NOT include opinions or subjective statements
- Do NOT include questions
- Each claim should be self-contained (include necessary context)

Return ONLY a valid JSON array of objects. No markdown, no extra text.
Format: [{"claim": "claim text here", "type": "fact|date|statistic|event|definition"}]`
      },
      {
        role: 'user',
        content: `Question: "${question}"\n\nAnswer to analyze:\n"${answer}"\n\nExtract all factual claims:`
      }
    ],
    max_tokens: 800,
    temperature: 0.1,
    response_format: { type: 'json_object' }
  });

  try {
    const raw = completion.choices[0].message.content;
    const parsed = JSON.parse(raw);

    // Handle both {claims: [...]} and [...] formats
    const claimsArray = Array.isArray(parsed) ? parsed : (parsed.claims || parsed.data || []);

    return claimsArray.map((item, index) => ({
      id: `claim_${index + 1}`,
      text: item.claim || item.text || item,
      type: item.type || 'fact'
    }));
  } catch (err) {
    console.error('Claim parsing error:', err);
    // Fallback: split by sentences as rough claims
    const sentences = answer.match(/[^.!?]+[.!?]+/g) || [];
    return sentences.slice(0, 5).map((s, i) => ({
      id: `claim_${i + 1}`,
      text: s.trim(),
      type: 'fact'
    }));
  }
}

/**
 * Verify a single claim using AI + web search context
 * @param {string} claim - Claim to verify
 * @param {string} searchEvidence - Text snippets from web search
 * @returns {Promise<Object>} - Verification result
 */
async function verifyClaim(claim, searchEvidence) {
  const prompt = searchEvidence
    ? `Claim: "${claim}"\n\nEvidence from trusted sources:\n${searchEvidence}`
    : `Claim: "${claim}"\n\nNo external evidence available. Use your knowledge.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a professional fact-checker. Analyze the given claim against evidence.

Determine:
1. status: "verified" | "partially_verified" | "unverified" | "hallucination"
2. confidenceScore: 0-100 integer
3. explanation: 1-2 sentence explanation of your verdict
4. verdict: brief verdict (e.g., "Supported by evidence", "Contradicted by sources", "Insufficient evidence")

Scoring guide:
- verified: score 85-100 (strong supporting evidence)
- partially_verified: score 55-84 (some evidence, not definitive)
- unverified: score 30-54 (no clear evidence either way)
- hallucination: score 0-29 (evidence contradicts claim)

Return ONLY valid JSON. No markdown.
Format: {"status":"...","confidenceScore":0,"explanation":"...","verdict":"..."}`
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    max_tokens: 300,
    temperature: 0.1,
    response_format: { type: 'json_object' }
  });

  try {
    return JSON.parse(completion.choices[0].message.content);
  } catch {
    return {
      status: 'unverified',
      confidenceScore: 40,
      explanation: 'Unable to verify this claim with available evidence.',
      verdict: 'Insufficient evidence'
    };
  }
}

/**
 * Generate a final analysis summary for all verified claims
 * @param {string} question
 * @param {string} answer
 * @param {Array} verifiedClaims
 * @returns {Promise<Object>}
 */
async function generateSummary(question, answer, verifiedClaims) {
  const claimSummary = verifiedClaims.map(c =>
    `- "${c.text}" → ${c.status} (${c.confidenceScore}%)`
  ).join('\n');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are an AI reliability analyst. Generate a concise analysis summary.
        Return ONLY valid JSON with fields: overallAssessment (string), keyFindings (array of strings), recommendations (array of strings)`
      },
      {
        role: 'user',
        content: `Question: "${question}"\n\nClaim verification results:\n${claimSummary}\n\nGenerate analysis summary:`
      }
    ],
    max_tokens: 400,
    temperature: 0.2,
    response_format: { type: 'json_object' }
  });

  try {
    return JSON.parse(completion.choices[0].message.content);
  } catch {
    return {
      overallAssessment: 'Analysis completed with mixed results.',
      keyFindings: ['Some claims could not be fully verified'],
      recommendations: ['Cross-check with primary sources']
    };
  }
}

module.exports = { generateAnswer, extractClaims, verifyClaim, generateSummary };
