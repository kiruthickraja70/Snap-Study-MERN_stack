import { useEffect, useState } from 'react';
import { FiClock, FiDownload } from 'react-icons/fi';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { exportQuizToPdf, exportSummaryToPdf } from '../services/pdfExport';

export default function HistoryPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('summaries');
  const [history, setHistory] = useState({ summaries: [], quizzes: [], chats: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        const { data } = await api.get('/ai/history');
        setHistory({
          summaries: data.summaries || [],
          quizzes: data.quizzes || [],
          chats: data.chats || [],
        });
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load study history.'), 'error');
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, [showToast]);

  if (loading) return <LoadingState message="Loading your study history..." />;

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Study History</h3>
        <p className="text-muted mb-0">Review your previously generated summaries, quizzes, and conversations.</p>
      </div>

      <ul className="nav nav-pills mb-4 gap-2">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === 'summaries' ? 'active' : ''}`}
            onClick={() => setTab('summaries')}
          >
            Summaries ({history.summaries.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === 'quizzes' ? 'active' : ''}`}
            onClick={() => setTab('quizzes')}
          >
            Quizzes ({history.quizzes.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === 'chats' ? 'active' : ''}`}
            onClick={() => setTab('chats')}
          >
            Conversations ({history.chats.length})
          </button>
        </li>
      </ul>

      {tab === 'summaries' &&
        (history.summaries.length === 0 ? (
          <EmptyState
            icon={<FiClock />}
            title="No summaries yet"
            description="Generated AI summaries will appear here for quick review and PDF export."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {history.summaries.map((s) => (
              <div key={s._id} className="ss-card p-4">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <h6 className="fw-bold mb-0">{s.documentId?.title || 'Document Summary'}</h6>
                    <small className="text-muted">
                      {new Date(s.createdAt).toLocaleString()}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-indigo d-inline-flex align-items-center gap-1"
                    onClick={() =>
                      exportSummaryToPdf({
                        title: s.documentId?.title || 'Summary',
                        summary: s.summary,
                        keyPoints: s.keyPoints,
                        definitions: s.definitions,
                        examNotes: s.examNotes,
                      })
                    }
                  >
                    <FiDownload /> PDF
                  </button>
                </div>
                <p className="mb-0 small text-muted" style={{ whiteSpace: 'pre-line' }}>
                  {s.summary}
                </p>
              </div>
            ))}
          </div>
        ))}

      {tab === 'quizzes' &&
        (history.quizzes.length === 0 ? (
          <EmptyState
            icon={<FiClock />}
            title="No quizzes yet"
            description="Practice quizzes you generate and submit will be saved here."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {history.quizzes.map((q) => (
              <div key={q._id} className="ss-card p-4 d-flex justify-content-between align-items-center gap-3">
                <div>
                  <h6 className="fw-bold mb-1">{q.documentId?.title || 'Practice Quiz'}</h6>
                  <div className="small text-muted">
                    Difficulty: <span className="text-uppercase">{q.difficulty}</span> •{' '}
                    {q.submittedAt
                      ? `Score: ${q.score} / ${q.totalQuestions}`
                      : `Not submitted (${q.totalQuestions} questions)`}{' '}
                    • {new Date(q.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-indigo d-inline-flex align-items-center gap-1"
                  onClick={() =>
                    exportQuizToPdf({
                      title: q.documentId?.title || 'Quiz',
                      quiz: q,
                    })
                  }
                >
                  <FiDownload /> PDF
                </button>
              </div>
            ))}
          </div>
        ))}

      {tab === 'chats' &&
        (history.chats.length === 0 ? (
          <EmptyState
            icon={<FiClock />}
            title="No conversations yet"
            description="Your AI Study Chatbot sessions will appear here."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {history.chats.map((c) => (
              <div key={c._id} className="ss-card p-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fw-bold mb-0">{c.documentId?.title || 'Study Chat'}</h6>
                  <small className="text-muted">
                    {c.messages?.length || 0} messages • {new Date(c.updatedAt).toLocaleDateString()}
                  </small>
                </div>
                {c.messages?.length > 0 && (
                  <p className="small text-muted mb-0 text-truncate">
                    Last message: {c.messages[c.messages.length - 1].content}
                  </p>
                )}
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
