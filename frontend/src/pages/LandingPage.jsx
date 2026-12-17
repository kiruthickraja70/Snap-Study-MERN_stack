import {
  FiBookOpen,
  FiCheckCircle,
  FiFileText,
  FiHelpCircle,
  FiMessageSquare,
  FiMoon,
  FiSun,
  FiUploadCloud,
  FiZap,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const features = [
  {
    icon: <FiUploadCloud size={24} />,
    title: 'Multi-Format Uploads',
    desc: 'Upload PDF, DOCX, and TXT lecture notes, textbooks, and study guides organized by subject.',
  },
  {
    icon: <FiZap size={24} />,
    title: 'AI Summaries & Key Points',
    desc: 'Generate concise summaries, key definitions, and exam prep notes powered by Google Gemini.',
  },
  {
    icon: <FiMessageSquare size={24} />,
    title: 'Document-Grounded Chatbot',
    desc: 'Ask follow-up questions and get clear explanations anchored strictly in your uploaded material.',
  },
  {
    icon: <FiHelpCircle size={24} />,
    title: 'Adaptive Practice Quizzes',
    desc: 'Create difficulty-tailored MCQs, test yourself, and review instant explanations and scores.',
  },
];

const steps = [
  { step: '01', title: 'Upload Your Notes', desc: 'Drop in any PDF, DOCX, or TXT file and tag it by subject.' },
  { step: '02', title: 'Summarize & Clarify', desc: 'Generate structured summaries, key definitions, or chat with your AI tutor.' },
  { step: '03', title: 'Quiz & Export', desc: 'Test your retention with AI quizzes and export clean PDFs for offline review.' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-vh-100 d-flex flex-column">
      <nav className="navbar navbar-expand-lg border-bottom bg-body sticky-top">
        <div className="container py-1">
          <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/">
            <span
              className="rounded-3 d-inline-flex align-items-center justify-content-center text-white"
              style={{ width: 34, height: 34, backgroundColor: 'var(--ss-indigo)' }}
            >
              <FiBookOpen size={18} />
            </span>
            <span>Snap &amp; Study</span>
          </Link>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <FiMoon /> : <FiSun />}
            </button>
            {user ? (
              <Link to="/dashboard" className="btn btn-indigo btn-sm px-3">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-indigo btn-sm px-3">
                  Login
                </Link>
                <Link to="/register" className="btn btn-indigo btn-sm px-3">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <header className="py-5 border-bottom">
        <div className="container py-lg-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <span className="ss-hero-badge mb-3">
                <FiZap /> Powered by Google Gemini AI
              </span>
              <h1 className="display-5 fw-bold mb-3">
                Turn Dense Study Materials into Clear, Exam-Ready Knowledge.
              </h1>
              <p className="lead text-muted mb-4">
                Snap &amp; Study helps students organize lecture notes, generate structured AI summaries,
                ask grounded questions, and practice with instant-feedback quizzes.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to={user ? '/dashboard' : '/register'} className="btn btn-indigo btn-lg px-4">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn btn-outline-secondary btn-lg px-4">
                  Sign In
                </Link>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="ss-card p-4">
                <h6 className="fw-semibold text-indigo mb-3">Why Students Choose Snap &amp; Study</h6>
                <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
                  <li className="d-flex align-items-start gap-2">
                    <FiCheckCircle className="text-indigo mt-1 flex-shrink-0" />
                    <span>Save hours condensing lengthy PDFs and Word documents.</span>
                  </li>
                  <li className="d-flex align-items-start gap-2">
                    <FiCheckCircle className="text-indigo mt-1 flex-shrink-0" />
                    <span>Zero hallucinated answers—AI chat stays grounded in your notes.</span>
                  </li>
                  <li className="d-flex align-items-start gap-2">
                    <FiCheckCircle className="text-indigo mt-1 flex-shrink-0" />
                    <span>Export clean summaries and graded quizzes to PDF anytime.</span>
                  </li>
                  <li className="d-flex align-items-start gap-2">
                    <FiCheckCircle className="text-indigo mt-1 flex-shrink-0" />
                    <span>Track all summaries, quizzes, and chats in one organized workspace.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="py-5">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="fw-bold">Everything You Need to Study Smarter</h2>
            <p className="text-muted">Built for focused revision from upload to exam day.</p>
          </div>
          <div className="row g-4">
            {features.map((f) => (
              <div key={f.title} className="col-md-6 col-lg-3">
                <div className="ss-card ss-card-hover p-4 h-100">
                  <div className="bg-indigo-soft rounded-3 d-inline-flex p-2 mb-3">{f.icon}</div>
                  <h5 className="fw-semibold mb-2">{f.title}</h5>
                  <p className="text-muted small mb-0">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-5 border-top">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="fw-bold">How It Works</h2>
            <p className="text-muted">Three simple steps to master any subject.</p>
          </div>
          <div className="row g-4">
            {steps.map((s) => (
              <div key={s.step} className="col-md-4">
                <div className="ss-card p-4 h-100">
                  <div className="fw-bold text-indigo fs-4 mb-2">{s.step}</div>
                  <h5 className="fw-semibold mb-2">{s.title}</h5>
                  <p className="text-muted small mb-0">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto py-4 border-top text-center text-muted small">
        <div className="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
          <span className="d-flex align-items-center gap-2">
            <FiFileText /> Snap &amp; Study – AI-Powered Learning Assistant
          </span>
          <span>Built with MERN Stack &amp; Google Gemini</span>
        </div>
      </footer>
    </div>
  );
}
