import { useEffect, useState } from 'react';
import {
  FiFileText,
  FiHelpCircle,
  FiMessageSquare,
  FiUploadCloud,
  FiZap,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function fetchOverview() {
      try {
        const res = await api.get('/ai/history');
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchOverview();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState message="Loading your study dashboard..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const stats = data?.stats || { totalDocuments: 0, totalSummaries: 0, totalQuizzes: 0 };

  const recentActivities = [
    ...(data?.summaries || []).slice(0, 3).map((s) => ({
      id: `sum-${s._id}`,
      type: 'Summary',
      title: s.documentId?.title || 'Document Summary',
      date: s.createdAt,
      to: '/summary',
    })),
    ...(data?.quizzes || []).slice(0, 3).map((q) => ({
      id: `quiz-${q._id}`,
      type: 'Quiz',
      title: `${q.documentId?.title || 'Document'} (${q.difficulty})`,
      date: q.createdAt,
      to: '/quiz',
    })),
    ...(data?.chats || []).slice(0, 3).map((c) => ({
      id: `chat-${c._id}`,
      type: 'Chat',
      title: c.documentId?.title || 'Study Chat',
      date: c.updatedAt,
      to: '/chat',
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Welcome back, {user?.name}</h3>
          <p className="text-muted mb-0">Here is an overview of your study workspace.</p>
        </div>
        <Link to="/documents" className="btn btn-indigo d-inline-flex align-items-center gap-2">
          <FiUploadCloud /> Upload Document
        </Link>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="ss-card p-4">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small fw-semibold">Uploaded Documents</div>
                <div className="fs-2 fw-bold mt-1">{stats.totalDocuments}</div>
              </div>
              <div className="bg-indigo-soft p-3 rounded-3">
                <FiFileText size={24} />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card p-4">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small fw-semibold">AI Summaries</div>
                <div className="fs-2 fw-bold mt-1">{stats.totalSummaries}</div>
              </div>
              <div className="bg-purple-soft p-3 rounded-3">
                <FiZap size={24} />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card p-4">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small fw-semibold">Practice Quizzes</div>
                <div className="fs-2 fw-bold mt-1">{stats.totalQuizzes}</div>
              </div>
              <div className="bg-indigo-soft p-3 rounded-3">
                <FiHelpCircle size={24} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Quick Actions</h5>
            <div className="d-grid gap-2">
              <Link to="/documents" className="btn btn-outline-indigo text-start d-flex align-items-center gap-2">
                <FiUploadCloud /> Upload &amp; Organize Study Notes
              </Link>
              <Link to="/summary" className="btn btn-outline-indigo text-start d-flex align-items-center gap-2">
                <FiZap /> Generate AI Summary &amp; Key Points
              </Link>
              <Link to="/chat" className="btn btn-outline-indigo text-start d-flex align-items-center gap-2">
                <FiMessageSquare /> Ask Questions in AI Study Chat
              </Link>
              <Link to="/quiz" className="btn btn-outline-indigo text-start d-flex align-items-center gap-2">
                <FiHelpCircle /> Take an AI Practice Quiz
              </Link>
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="ss-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Recent Activity</h5>
              <Link to="/history" className="small text-decoration-none">
                View all history
              </Link>
            </div>
            {recentActivities.length === 0 ? (
              <EmptyState
                icon={<FiFileText />}
                title="No activity yet"
                description="Upload your first PDF, DOCX, or TXT document to generate summaries, chat, or take quizzes."
              />
            ) : (
              <div className="list-group list-group-flush">
                {recentActivities.map((item) => (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="list-group-item list-group-item-action bg-transparent d-flex justify-content-between align-items-center px-0"
                  >
                    <div>
                      <span className="badge bg-indigo-soft me-2">{item.type}</span>
                      <span className="fw-medium">{item.title}</span>
                    </div>
                    <small className="text-muted">{new Date(item.date).toLocaleDateString()}</small>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
