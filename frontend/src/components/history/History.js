import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import './History.css';

function ScorePill({ score }) {
  if (score === undefined || score === null) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  const color = score >= 70 ? 'var(--verified)' : score >= 50 ? 'var(--partial)' : 'var(--hallucination)';
  const bg = score >= 70 ? 'var(--verified-bg)' : score >= 50 ? 'var(--partial-bg)' : 'var(--hallucination-bg)';
  return (
    <span style={{
      color, background: bg,
      padding: '3px 10px', borderRadius: 12,
      fontSize: 12, fontWeight: 700
    }}>
      {score}%
    </span>
  );
}

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const LIMIT = 10;

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      const res = await api.get(`/history?${params}`);
      setHistory(res.data.history || []);
    } catch {
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const filtered = history.filter(item =>
    !search || item.question?.toLowerCase().includes(search.toLowerCase())
  );

  const paginated = filtered.slice((page - 1) * LIMIT, page * LIMIT);
  const totalPages = Math.ceil(filtered.length / LIMIT);

  function formatDate(ts) {
    if (!ts) return '—';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  return (
    <div className="history-page fade-in">
      <div className="page-header">
        <h1>Analysis History</h1>
        <p>All your past verification analyses</p>
      </div>

      {/* Filters */}
      <div className="card history-filters">
        <div className="filter-row">
          <div className="form-group" style={{ flex: 2 }}>
            <label className="form-label">Search Questions</label>
            <input
              className="form-input"
              type="text"
              placeholder="Search by question..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">From Date</label>
            <input
              className="form-input"
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">To Date</label>
            <input
              className="form-input"
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
          {(search || startDate || endDate) && (
            <button className="btn btn-ghost" style={{ alignSelf: 'flex-end' }} onClick={() => {
              setSearch(''); setStartDate(''); setEndDate(''); setPage(1);
            }}>
              Clear
            </button>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''} found
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3,4,5].map(i => (
              <div key={i} className="loading-pulse" style={{ height: 52, borderRadius: 8 }} />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="empty-state" style={{ padding: '60px 24px' }}>
            <div className="icon">📭</div>
            <h3>{search ? 'No matching results' : 'No history yet'}</h3>
            <p>{search ? 'Try a different search term' : 'Run an analysis to see it here'}</p>
            {!search && (
              <Link to="/analyze" className="btn btn-primary btn-sm" style={{ marginTop: 16, display: 'inline-flex' }}>
                Start Analysis
              </Link>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingLeft: 24 }}>Question</th>
                <th>Claims</th>
                <th>Hallucinations</th>
                <th>Score</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(item => (
                <tr key={item.id} className="history-row">
                  <td style={{ paddingLeft: 24, maxWidth: 360 }}>
                    <span style={{
                      display: 'block', fontSize: 13,
                      color: 'var(--text-primary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                    }}>
                      {item.question}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: 13 }}>{item.response?.totalClaims ?? '—'}</span>
                  </td>
                  <td>
                    {item.response?.hallucinationsCount > 0 ? (
                      <span style={{ color: 'var(--hallucination)', fontWeight: 700, fontSize: 13 }}>
                        ⚠ {item.response.hallucinationsCount}
                      </span>
                    ) : item.response ? (
                      <span style={{ color: 'var(--verified)', fontSize: 13 }}>✓ None</span>
                    ) : '—'}
                  </td>
                  <td><ScorePill score={item.response?.reliabilityScore} /></td>
                  <td>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatDate(item.createdAt)}
                    </span>
                  </td>
                  <td style={{ paddingRight: 20 }}>
                    <Link
                      to={`/result/${item.id}`}
                      className="btn btn-ghost btn-sm"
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            ← Prev
          </button>
          <div className="page-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`page-btn ${p === page ? 'active' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
