import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './AnalysisResult.css';

// ─── Score Helpers ────────────────────────────────────────────────────────────
function getScoreColor(score) {
  if (score >= 90) return 'var(--verified)';
  if (score >= 70) return '#34d399';
  if (score >= 50) return 'var(--partial)';
  if (score >= 30) return 'var(--unverified)';
  return 'var(--hallucination)';
}

function getScoreLabel(score) {
  if (score >= 90) return 'Highly Reliable';
  if (score >= 70) return 'Reliable';
  if (score >= 50) return 'Needs Review';
  if (score >= 30) return 'Low Reliability';
  return 'Possible Hallucination';
}

// ─── Claim Card Component ─────────────────────────────────────────────────────
function ClaimCard({ claim, index }) {
  const [expanded, setExpanded] = useState(false);

  const statusConfig = {
    verified: { label: 'Verified', color: 'var(--verified)', bgClass: 'badge-verified', icon: '✓' },
    partially_verified: { label: 'Partially Verified', color: 'var(--partial)', bgClass: 'badge-partial', icon: '◑' },
    unverified: { label: 'Unverified', color: 'var(--unverified)', bgClass: 'badge-unverified', icon: '?' },
    hallucination: { label: 'Hallucination Detected', color: 'var(--hallucination)', bgClass: 'badge-hallucination', icon: '✗' }
  };

  const config = statusConfig[claim.status] || statusConfig.unverified;
  const scoreColor = getScoreColor(claim.confidenceScore);

  return (
    <div className={`claim-card ${claim.status}`}>
      <div className="claim-header" onClick={() => setExpanded(!expanded)}>
        <div className="claim-number">
          <span style={{ color: config.color }}>{config.icon}</span>
        </div>
        <div className="claim-main">
          <div className="claim-text">
            Claim {index + 1}: <span>"{claim.claimText || claim.text}"</span>
          </div>
          <div className="claim-meta">
            <span className={`badge ${config.bgClass}`}>{config.label}</span>
            <div className="confidence-inline">
              <div className="progress-bar" style={{ width: 80, display: 'inline-flex' }}>
                <div className="progress-fill" style={{
                  width: `${claim.confidenceScore}%`,
                  background: scoreColor
                }} />
              </div>
              <span style={{ color: scoreColor, fontSize: 13, fontWeight: 700 }}>
                {claim.confidenceScore}%
              </span>
            </div>
          </div>
        </div>
        <button className="claim-expand">{expanded ? '▲' : '▼'}</button>
      </div>

      {expanded && (
        <div className="claim-details fade-in">
          {/* Verdict */}
          {claim.verdict && (
            <div className="claim-verdict" style={{ borderLeft: `3px solid ${config.color}` }}>
              <strong>Verdict:</strong> {claim.verdict}
            </div>
          )}

          {/* Explanation */}
          {claim.explanation && (
            <div className="claim-explanation">
              <div className="detail-label">Explanation</div>
              <p>{claim.explanation}</p>
            </div>
          )}

          {/* Confidence breakdown */}
          <div className="confidence-full">
            <div className="detail-label">Confidence Score</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <div className="progress-bar" style={{ flex: 1 }}>
                <div className="progress-fill" style={{
                  width: `${claim.confidenceScore}%`,
                  background: `linear-gradient(90deg, ${scoreColor}80, ${scoreColor})`
                }} />
              </div>
              <span style={{ color: scoreColor, fontWeight: 700, fontSize: 18 }}>
                {claim.confidenceScore}%
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                {getScoreLabel(claim.confidenceScore)}
              </span>
            </div>
          </div>

          {/* Sources */}
          {claim.sources && claim.sources.length > 0 && (
            <div className="claim-sources">
              <div className="detail-label">Supporting Evidence</div>
              {claim.sources.map((src, i) => (
                <div key={i} className="source-item">
                  <div className="source-header">
                    <span className="source-badge">
                      {src.isTrusted ? '✓ Trusted Source' : '⚠ Source'}
                    </span>
                    <span className="source-domain">{src.source}</span>
                  </div>
                  <div className="source-title">{src.title}</div>
                  <p className="source-snippet">{src.snippet}</p>
                  {src.link && (
                    <a href={src.link} target="_blank" rel="noopener noreferrer" className="source-link">
                      View source →
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {(!claim.sources || claim.sources.length === 0) && (
            <div className="no-sources">
              <span>ℹ️</span> No external sources found — verified using AI knowledge base
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Result Page ─────────────────────────────────────────────────────────
export default function AnalysisResult() {
  const { questionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState(location.state?.result || null);
  const [loading, setLoading] = useState(!result);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!result) {
      api.get(`/analysis/result/${questionId}`)
        .then(res => {
          const { response, claims } = res.data;
          setResult({
            questionId,
            answer: response.response,
            claims,
            reliabilityScore: response.reliabilityScore,
            totalClaims: response.totalClaims,
            verifiedCount: response.verifiedClaims,
            hallucinationsCount: response.hallucinationsCount,
            summary: response.summary,
            timestamp: response.createdAt
          });
        })
        .catch(() => toast.error('Failed to load result'))
        .finally(() => setLoading(false));
    }
  }, [questionId]);

  async function handleDownloadPDF() {
    setDownloading(true);
    try {
      const res = await api.post(
        `/reports/generate/${questionId}`,
        { question: result.question },
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `truthguard_report_${questionId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch {
      toast.error('Failed to generate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="result-page fade-in">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1,2,3,4].map(i => (
            <div key={i} className="loading-pulse" style={{ height: 80, borderRadius: 12 }} />
          ))}
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="result-page">
        <div className="empty-state">
          <div className="icon">⚠️</div>
          <h3>Result not found</h3>
          <button className="btn btn-primary" onClick={() => navigate('/analyze')}>
            Run New Analysis
          </button>
        </div>
      </div>
    );
  }

  const { answer, claims = [], reliabilityScore, summary, hallucinationsCount } = result;
  const scoreColor = getScoreColor(reliabilityScore);

  const verifiedCount = claims.filter(c => c.status === 'verified').length;
  const partialCount = claims.filter(c => c.status === 'partially_verified').length;
  const unverifiedCount = claims.filter(c => c.status === 'unverified').length;
  const hallCount = claims.filter(c => c.status === 'hallucination').length;

  return (
    <div className="result-page fade-in">
      {/* Header */}
      <div className="result-header">
        <div>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <h1>Verification Report</h1>
            <p>Analysis complete — {claims.length} claim{claims.length !== 1 ? 's' : ''} verified</p>
          </div>
        </div>
        <div className="result-actions">
          <button className="btn btn-ghost" onClick={() => navigate('/analyze')}>
            New Analysis
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleDownloadPDF}
            disabled={downloading}
          >
            {downloading ? <><span className="spinner" />Generating...</> : '⬇ Export PDF'}
          </button>
        </div>
      </div>

      {/* Score Banner */}
      <div className="score-banner card" style={{ borderColor: `${scoreColor}40` }}>
        <div className="score-left">
          <div className="score-circle" style={{ borderColor: scoreColor, boxShadow: `0 0 24px ${scoreColor}30` }}>
            <span style={{ color: scoreColor }}>{reliabilityScore}%</span>
          </div>
          <div>
            <div className="score-title" style={{ color: scoreColor }}>{getScoreLabel(reliabilityScore)}</div>
            <div className="score-subtitle">Overall Reliability Score</div>
            <div className="progress-bar" style={{ width: 200, marginTop: 8 }}>
              <div className="progress-fill" style={{
                width: `${reliabilityScore}%`,
                background: `linear-gradient(90deg, ${scoreColor}80, ${scoreColor})`
              }} />
            </div>
          </div>
        </div>

        <div className="score-stats">
          {[
            { label: 'Verified', count: verifiedCount, color: 'var(--verified)' },
            { label: 'Partial', count: partialCount, color: 'var(--partial)' },
            { label: 'Unverified', count: unverifiedCount, color: 'var(--unverified)' },
            { label: 'Hallucinations', count: hallCount, color: 'var(--hallucination)' },
          ].map(s => (
            <div key={s.label} className="score-stat">
              <span style={{ color: s.color, fontSize: 24, fontWeight: 800 }}>{s.count}</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Hallucination Alert */}
      {hallCount > 0 && (
        <div className="hallucination-alert fade-in">
          <span className="alert-icon">⚠️</span>
          <div>
            <strong>{hallCount} hallucination{hallCount > 1 ? 's' : ''} detected</strong>
            <span> — Claims marked in red were contradicted by trusted sources. Treat this AI response with caution.</span>
          </div>
        </div>
      )}

      {/* AI Response */}
      <div className="card response-card">
        <div className="section-header">
          <div>
            <h2>AI-Generated Response</h2>
            <p>Original answer analyzed for factual accuracy</p>
          </div>
        </div>
        <div className="response-text">{answer}</div>
      </div>

      {/* Claims */}
      <div className="claims-section">
        <div className="section-header">
          <div>
            <h2>Claim-by-Claim Verification</h2>
            <p>Each factual statement was individually verified against trusted sources</p>
          </div>
        </div>

        {claims.length === 0 ? (
          <div className="card empty-state">
            <div className="icon">📄</div>
            <h3>No verifiable claims extracted</h3>
            <p>The response may not contain specific factual statements</p>
          </div>
        ) : (
          <div className="claims-list">
            {claims.map((claim, i) => (
              <ClaimCard key={claim.id || i} claim={claim} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Summary */}
      {summary && (
        <div className="card summary-card">
          <h2 style={{ marginBottom: 16 }}>Analysis Summary</h2>

          {summary.overallAssessment && (
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.7 }}>
              {summary.overallAssessment}
            </p>
          )}

          <div className="summary-grid">
            {summary.keyFindings?.length > 0 && (
              <div>
                <div className="detail-label" style={{ marginBottom: 12 }}>Key Findings</div>
                {summary.keyFindings.map((f, i) => (
                  <div key={i} className="finding-item">
                    <span className="finding-dot" style={{ background: 'var(--accent)' }}></span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            )}

            {summary.recommendations?.length > 0 && (
              <div>
                <div className="detail-label" style={{ marginBottom: 12 }}>Recommendations</div>
                {summary.recommendations.map((r, i) => (
                  <div key={i} className="finding-item">
                    <span className="finding-dot" style={{ background: 'var(--partial)' }}></span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="result-footer">
        <button className="btn btn-ghost" onClick={() => navigate('/history')}>
          View History
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/analyze')}>
          Analyze Another Question →
        </button>
      </div>
    </div>
  );
}
