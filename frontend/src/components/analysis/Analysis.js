import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './Analysis.css';

const EXAMPLE_QUESTIONS = [
  'What is the capital city of Ghana and when did Ghana gain independence?',
  'Who invented the telephone and in what year was it first demonstrated?',
  'What is the speed of light and who first measured it accurately?',
  'What is the largest country in Africa by land area?',
  'When was the World Wide Web invented and by whom?'
];

// Analysis pipeline stages for the progress indicator
const STAGES = [
  { label: 'Generating AI Answer', icon: '🤖', step: 1 },
  { label: 'Extracting Factual Claims', icon: '📝', step: 2 },
  { label: 'Searching Trusted Sources', icon: '🌐', step: 3 },
  { label: 'Verifying Each Claim', icon: '🔬', step: 4 },
  { label: 'Calculating Reliability Score', icon: '📊', step: 5 },
];

export default function Analysis() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);

  async function handleAnalyze(e) {
    e?.preventDefault();
    if (!question.trim() || question.trim().length < 5) {
      toast.error('Please enter a question (min 5 characters)');
      return;
    }

    setLoading(true);
    setStage(1);

    // Simulate stage progression while API call runs
    const stageInterval = setInterval(() => {
      setStage(prev => {
        if (prev < 4) return prev + 1;
        clearInterval(stageInterval);
        return prev;
      });
    }, 2500);

    try {
      const res = await api.post('/analysis/analyze', { question: question.trim() });
      clearInterval(stageInterval);
      setStage(5);

      // Navigate to result page with data
      navigate(`/result/${res.data.questionId}`, { state: { result: res.data } });
    } catch (err) {
      clearInterval(stageInterval);
      setStage(0);
      toast.error(err.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="analysis-page fade-in">
      <div className="page-header">
        <h1>AI Hallucination Analysis</h1>
        <p>Enter any question to generate an AI answer and verify every factual claim</p>
      </div>

      {/* Input Card */}
      <div className="card analysis-card">
        <form onSubmit={handleAnalyze}>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Your Question</label>
            <textarea
              className="form-input analysis-textarea"
              placeholder="Enter your question here... (e.g. 'What is the capital of Ghana and when did it become a republic?')"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              rows={5}
              disabled={loading}
              maxLength={2000}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                The system will generate an AI response and verify all factual claims
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {question.length}/2000
              </span>
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={loading || !question.trim()}
            style={{ minWidth: 180 }}
          >
            {loading ? (
              <><span className="spinner" />Analyzing...</>
            ) : (
              <>🔍 Analyze Answer</>
            )}
          </button>
        </form>

        {/* Analysis Progress */}
        {loading && (
          <div className="analysis-progress fade-in">
            <div className="progress-header">
              <span>Analysis in progress</span>
              <span style={{ color: 'var(--accent)', fontSize: 13 }}>
                This may take up to 15 seconds
              </span>
            </div>
            <div className="stages-list">
              {STAGES.map(s => (
                <div
                  key={s.step}
                  className={`stage-item ${stage >= s.step ? 'active' : ''} ${stage > s.step ? 'done' : ''}`}
                >
                  <div className="stage-dot">
                    {stage > s.step ? '✓' : s.icon}
                  </div>
                  <span>{s.label}</span>
                  {stage === s.step && <span className="stage-spinner"><span className="spinner" /></span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Example Questions */}
      {!loading && (
        <div className="examples-section fade-in">
          <h3>Try an example question</h3>
          <div className="examples-list">
            {EXAMPLE_QUESTIONS.map((q, i) => (
              <button
                key={i}
                className="example-item"
                onClick={() => setQuestion(q)}
              >
                <span className="example-icon">💬</span>
                <span>{q}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* How it works */}
      {!loading && (
        <div className="card how-it-works">
          <h3>How TruthGuard AI Works</h3>
          <div className="steps-grid">
            {[
              { n: '01', title: 'Generate Answer', desc: 'AI creates a detailed response to your question' },
              { n: '02', title: 'Extract Claims', desc: 'System identifies all individual factual statements' },
              { n: '03', title: 'Search Evidence', desc: 'Each claim is searched against trusted sources' },
              { n: '04', title: 'Verify & Score', desc: 'Claims are verified and scored 0–100% for reliability' },
              { n: '05', title: 'Detect Hallucinations', desc: 'Contradictions and fabrications are flagged' },
              { n: '06', title: 'Report', desc: 'Full report with evidence and explanations generated' },
            ].map(step => (
              <div key={step.n} className="step-card">
                <div className="step-number">{step.n}</div>
                <div className="step-title">{step.title}</div>
                <div className="step-desc">{step.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
