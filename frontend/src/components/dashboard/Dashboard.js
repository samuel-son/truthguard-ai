import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import './Dashboard.css';

function StatCard({ label, value, icon, color, subtitle }) {
  return (
    <div className="stat-card card">
      <div className="stat-icon" style={{ background: `${color}18`, color }}>
        <span>{icon}</span>
      </div>
      <div className="stat-body">
        <div className="stat-value" style={{ color }}>{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
        {subtitle && <div className="stat-subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}

function ScoreBadge({ score }) {
  if (score === undefined || score === null) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  const color = score >= 70 ? 'var(--verified)' : score >= 50 ? 'var(--partial)' : 'var(--hallucination)';
  return (
    <span style={{ color, fontWeight: 700, fontSize: 14 }}>{score}%</span>
  );
}

export default function Dashboard() {
  const { userProfile, currentUser } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const displayName = userProfile?.fullName || currentUser?.displayName || 'User';

  useEffect(() => {
    async function fetchRecent() {
      try {
        const res = await api.get('/history?limit=5');
        setHistory(res.data.history || []);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    }
    fetchRecent();
  }, []);

  const stats = {
    totalQuestions: userProfile?.totalQuestions || 0,
    totalVerifications: userProfile?.totalVerifications || 0,
    hallucinationsDetected: history.reduce((sum, h) =>
      sum + (h.response?.hallucinationsCount || 0), 0),
    avgScore: history.length
      ? Math.round(history.reduce((sum, h) =>
          sum + (h.response?.reliabilityScore || 0), 0) / history.length)
      : null
  };

  return (
    <div className="dashboard fade-in">
      {/* Welcome header */}
      <div className="page-header">
        <h1>Good day, {displayName.split(' ')[0]} 👋</h1>
        <p>Here's an overview of your verification activity</p>
      </div>

      {/* Quick Action */}
      <div className="dashboard-cta card">
        <div className="cta-content">
          <div className="cta-icon">🔍</div>
          <div>
            <h2>Detect AI Hallucinations</h2>
            <p>Enter any question to generate an AI answer and verify every factual claim against trusted sources.</p>
          </div>
        </div>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/analyze')}>
          Start Analysis →
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Questions Asked" value={stats.totalQuestions} icon="❓" color="var(--accent)" />
        <StatCard label="Answers Verified" value={stats.totalVerifications} icon="✅" color="var(--verified)" />
        <StatCard label="Hallucinations Found" value={stats.hallucinationsDetected} icon="⚠️" color="var(--hallucination)" />
        <StatCard
          label="Avg. Reliability"
          value={stats.avgScore !== null ? `${stats.avgScore}%` : '—'}
          icon="📊"
          color="var(--partial)"
          subtitle={stats.avgScore !== null
            ? stats.avgScore >= 70 ? 'Reliable' : stats.avgScore >= 50 ? 'Needs Review' : 'Low reliability'
            : 'No analyses yet'}
        />
      </div>

      {/* Recent Activity */}
      <div className="card" style={{ marginTop: 8 }}>
        <div className="flex justify-between items-center" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 16 }}>Recent Activity</h3>
          <Link to="/history" className="btn btn-ghost btn-sm">View all</Link>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3].map(i => (
              <div key={i} className="loading-pulse" style={{ height: 56, borderRadius: 8 }} />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📭</div>
            <h3>No analyses yet</h3>
            <p>Your verified questions will appear here</p>
            <Link to="/analyze" className="btn btn-primary btn-sm" style={{ marginTop: 16, display: 'inline-flex' }}>
              Run first analysis
            </Link>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Claims</th>
                <th>Hallucinations</th>
                <th>Score</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map(item => (
                <tr key={item.id}>
                  <td style={{ maxWidth: 280 }}>
                    <span style={{
                      display: 'block',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      color: 'var(--text-primary)',
                      fontSize: 13
                    }}>
                      {item.question}
                    </span>
                  </td>
                  <td>{item.response?.totalClaims ?? '—'}</td>
                  <td>
                    {item.response?.hallucinationsCount > 0
                      ? <span style={{ color: 'var(--hallucination)', fontWeight: 600 }}>
                          {item.response.hallucinationsCount}
                        </span>
                      : <span style={{ color: 'var(--verified)' }}>0</span>
                    }
                  </td>
                  <td><ScoreBadge score={item.response?.reliabilityScore} /></td>
                  <td>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {item.createdAt?.toDate
                        ? new Date(item.createdAt.toDate()).toLocaleDateString()
                        : 'Recently'}
                    </span>
                  </td>
                  <td>
                    <Link
                      to={`/result/${item.id}`}
                      className="btn btn-ghost btn-sm"
                      state={{ fromHistory: true }}
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
