/**
 * Fact Verification Service
 * Searches trusted sources to verify factual claims
 * Uses Google Custom Search API focused on reliable domains
 */

const axios = require('axios');

// Trusted source domains for fact verification
const TRUSTED_DOMAINS = [
  'wikipedia.org',
  'britannica.com',
  'reuters.com',
  'bbc.com',
  'apnews.com',
  'nationalgeographic.com',
  'who.int',
  'un.org',
  'worldbank.org',
  'gov.gh',
  'gov.uk',
  'gov.us',
  'edu',
  'nature.com',
  'sciencedirect.com',
  'pubmed.ncbi.nlm.nih.gov',
  'smithsonianmag.com',
  'history.com',
  'economist.com',
  'ft.com',
  'nytimes.com',
  'theguardian.com',
  'pbs.org',
  'npr.org'
];

/**
 * Search Google for evidence related to a claim
 * @param {string} claim - Factual claim to search
 * @returns {Promise<Array>} - Search result snippets
 */
async function searchForEvidence(claim) {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const engineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

  if (!apiKey || !engineId) {
    console.warn('Google Search API not configured — using AI-only verification');
    return [];
  }

  try {
    // Build a site-restricted query for trusted sources
    const siteFilter = TRUSTED_DOMAINS.slice(0, 5)
      .map(d => `site:${d}`)
      .join(' OR ');

    const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
      params: {
        key: apiKey,
        cx: engineId,
        q: `${claim}`,
        num: 5,
        safe: 'active'
      },
      timeout: 8000
    });

    const items = response.data.items || [];

    return items.map(item => ({
      title: item.title,
      snippet: item.snippet,
      link: item.link,
      source: extractDomain(item.link),
      isTrusted: isTrustedSource(item.link)
    }));
  } catch (error) {
    if (error.response?.status === 429) {
      console.warn('Search API quota exceeded');
    } else {
      console.error('Search error:', error.message);
    }
    return [];
  }
}

/**
 * Extract domain from URL
 */
function extractDomain(url) {
  try {
    const { hostname } = new URL(url);
    return hostname.replace('www.', '');
  } catch {
    return url;
  }
}

/**
 * Check if a URL is from a trusted source
 */
function isTrustedSource(url) {
  const domain = extractDomain(url).toLowerCase();
  return TRUSTED_DOMAINS.some(trusted => domain.includes(trusted));
}

/**
 * Format search results into a text summary for AI verification
 * @param {Array} results - Search results
 * @returns {string} - Formatted evidence text
 */
function formatEvidenceForAI(results) {
  if (!results.length) return '';

  return results
    .filter(r => r.isTrusted || results.length < 3)
    .slice(0, 4)
    .map((r, i) => `[Source ${i + 1}] ${r.source}\n${r.title}\n${r.snippet}`)
    .join('\n\n');
}

/**
 * Full verification pipeline for a single claim
 * @param {string} claimText
 * @returns {Promise<Object>} - { searchResults, evidenceText }
 */
async function gatherEvidence(claimText) {
  const searchResults = await searchForEvidence(claimText);
  const evidenceText = formatEvidenceForAI(searchResults);
  return { searchResults, evidenceText };
}

module.exports = { gatherEvidence, isTrustedSource, extractDomain };
