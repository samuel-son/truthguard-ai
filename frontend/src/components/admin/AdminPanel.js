import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import './AdminPanel.css';

const COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

export default function AdminPanel() {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!userProfile?.isAdmin) {
      navigate('/dashboard');
      return;
    }

    async function fetchData() {
      try {
        const [statsRes, usersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/users')
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data.users || []);
      } catch {
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [userProfile, navigate]);

  if (loading || !stats) {
    return (
      <div className="admin-page fade-in">
        <div className="page-header"><h1>Admin Panel</h1></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1,2,3].map(i => <div key={i} className="loading-pulse" style={{ height: 100, borderRadius: 12 }} />)}
        </div>
      </div>
    );
  }

  // Prepare chart data
  const pieData = [
    { name: 'Verified', value: stats.verificationBreakdown?.verified || 0 },
    { name: 'Partial', value: stats.verificationBreakdown?.partial || 0 },
    { name: 'Unverified', value: stats.verificationBreakdown?.unverified || 0 },
    { name: 'Hallucinations', value: stats.totalHallucinations || 0 }
  ].filter(d => d.value > 0);

  const userActivityData = (stats.topUsers || []).map(u => ({
    name: u.fullName?.split(' ')[0] || 'User',
    questions: u.totalQuestions || 0
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div style={{
          background: 'var(--bg-card-hover)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: '10px 14px',
          fontSize: 13
        }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="admin-page fade-in">
      <div className="page-header">
        <h1>Admin Panel</h1>
        <p>System-wide statistics and user management</p>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        {['overview', 'users'].map(tab => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'overview' ? '📊 Overview' : '👥 Users'}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="tab-content fade-in">
          {/* Stat Cards */}
          <div className="admin-stats-grid">
            {[
              { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: 'var(--accent)' },
              { label: 'Total Analyses', value: stats.totalQuestions, icon: '🔍', color: 'var(--verified)' },
              { label: 'Hallucinations Found', value: stats.totalHallucinations, icon: '⚠️', color: 'var(--hallucination)' },
              { label: 'Activity (7 days)', value: stats.recentActivity, icon: '📈', color: 'var(--partial)' },
            ].map(s => (
              <div key={s.label} className="card admin-stat-card">
                <div className="admin-stat-icon" style={{ color: s.color }}>{s.icon}</div>
                <div className="admin-stat-value" style={{ color: s.color }}>{s.value ?? 0}</div>
                <div className="admin-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="charts-grid">
            {/* User Activity Bar Chart */}
            <div className="card chart-card">
              <h3>Top Users by Activity</h3>
              {userActivityData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={userActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.08)" />
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="questions" fill="var(--accent)" radius={[4, 4, 0, 0]} name="Questions" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding: '40px 0' }}>
                  <p>No activity data yet</p>
                </div>
              )}
            </div>

            {/* Verification Pie Chart */}
            <div className="card chart-card">
              <h3>Verification Breakdown</h3>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      iconType="circle"
                      iconSize={10}
                      wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding: '40px 0' }}>
                  <p>No verification data yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Responses */}
          <div className="card" style={{ marginTop: 0 }}>
            <h3 style={{ marginBottom: 16 }}>Recent System Activity</h3>
            {stats.recentResponses?.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Response ID</th>
                    <th>Claims</th>
                    <th>Hallucinations</th>
                    <th>Reliability Score</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentResponses.map(r => (
                    <tr key={r.id}>
                      <td>
                        <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {r.id.slice(0, 12)}...
                        </span>
                      </td>
                      <td>{r.totalClaims ?? '—'}</td>
                      <td>
                        {r.hallucinationsCount > 0
                          ? <span style={{ color: 'var(--hallucination)', fontWeight: 700 }}>{r.hallucinationsCount}</span>
                          : <span style={{ color: 'var(--verified)' }}>0</span>
                        }
                      </td>
                      <td>
                        <span style={{
                          color: r.reliabilityScore >= 70 ? 'var(--verified)' : r.reliabilityScore >= 50 ? 'var(--partial)' : 'var(--hallucination)',
                          fontWeight: 700
                        }}>
                          {r.reliabilityScore}%
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {r.createdAt?.toDate ? new Date(r.createdAt.toDate()).toLocaleDateString() : 'Recently'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state" style={{ padding: '30px 0' }}>
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="tab-content fade-in">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
              <h3>All Users ({users.length})</h3>
            </div>
            {users.length === 0 ? (
              <div className="empty-state">
                <div className="icon">👥</div>
                <h3>No users yet</h3>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 24 }}>Name</th>
                    <th>Email</th>
                    <th>Questions</th>
                    <th>Verifications</th>
                    <th>Role</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ paddingLeft: 24 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 30, height: 30, background: 'var(--accent)',
                            borderRadius: '50%', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0
                          }}>
                            {u.fullName?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <span style={{ color: 'var(--text-primary)', fontSize: 13 }}>{u.fullName}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 12 }}>{u.email}</td>
                      <td>{u.totalQuestions || 0}</td>
                      <td>{u.totalVerifications || 0}</td>
                      <td>
                        <span className={`badge ${u.isAdmin ? 'badge-verified' : 'badge-partial'}`}>
                          {u.isAdmin ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {u.createdAt?.toDate ? new Date(u.createdAt.toDate()).toLocaleDateString() : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
