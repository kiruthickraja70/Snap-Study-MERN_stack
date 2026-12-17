import { useEffect, useState } from 'react';
import { FiCheckCircle, FiDownload, FiHelpCircle, FiRefreshCw, FiXCircle } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { exportQuizToPdf } from '../services/pdfExport';

export default function QuizPage() {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadDocs() {
      try {
        const { data } = await api.get('/documents');
        const docs = data.documents || [];
        setDocuments(docs);
        if (docs.length > 0) setSelectedDocId(docs[0]._id);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load documents.'), 'error');
      } finally {
        setLoadingDocs(false);
      }
    }
    loadDocs();
  }, [showToast]);

  const generateQuizRequest = async () => {
    if (generating) return;
    if (!selectedDocId) return showToast('Please select a document.', 'warning');
    setGenerating(true);
    setErrorMsg('');
    setQuiz(null);
    try {
      const { data } = await api.post(`/quizzes/generate/${selectedDocId}`, {
        difficulty,
        numQuestions: Number(numQuestions),
      });
      setQuiz(data.quiz);
      setAnswers(new Array(data.quiz.questions.length).fill(null));
      showToast('Quiz generated! Good luck.', 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to generate quiz.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    await generateQuizRequest();
  };

  const handleSelectOption = (qIdx, optIdx) => {
    if (quiz?.submittedAt || submitting) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    if (submitting) return;
    if (answers.some((a) => a === null || a === undefined)) {
      return showToast('Please answer all questions before submitting.', 'warning');
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const { data } = await api.post(`/quizzes/${quiz._id}/submit`, { answers });
      setQuiz(data.quiz);
      showToast(`Quiz graded! Score: ${data.quiz.score} / ${data.quiz.totalQuestions}`, 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to submit quiz.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDocs) return <LoadingState message="Loading documents..." />;

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={<FiHelpCircle />}
        title="No documents available"
        description="Upload a study document first to generate practice quizzes."
        action={
          <Link to="/documents" className="btn btn-indigo">
            Go to My Documents
          </Link>
        }
      />
    );
  }

  const selectedDocTitle =
    documents.find((d) => d._id === selectedDocId)?.title || quiz?.documentId?.title || 'Study Material';

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">AI Quiz Generator</h3>
        <p className="text-muted mb-0">Generate custom MCQs, test your knowledge, and review explanations.</p>
      </div>

      <div className="ss-card p-4 mb-4">
        <form onSubmit={handleGenerate} className="row g-3 align-items-end">
          <div className="col-md-5">
            <label htmlFor="quiz-doc-select" className="form-label small fw-semibold">
              Document
            </label>
            <select
              id="quiz-doc-select"
              className="form-select"
              value={selectedDocId}
              disabled={generating}
              onChange={(e) => setSelectedDocId(e.target.value)}
            >
              {documents.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.title} ({doc.subject || 'General'})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label htmlFor="quiz-difficulty" className="form-label small fw-semibold">
              Difficulty
            </label>
            <select
              id="quiz-difficulty"
              className="form-select"
              value={difficulty}
              disabled={generating}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="col-md-2">
            <label htmlFor="quiz-count" className="form-label small fw-semibold">
              Questions
            </label>
            <select
              id="quiz-count"
              className="form-select"
              value={numQuestions}
              disabled={generating}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
            >
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <button type="submit" className="btn btn-indigo w-100" disabled={generating}>
              {generating ? 'Generating...' : 'Generate Quiz'}
            </button>
          </div>
        </form>
      </div>

      {errorMsg && (
        <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <span>{errorMsg}</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
            onClick={quiz ? handleSubmitQuiz : generateQuizRequest}
            disabled={generating || submitting}
          >
            <FiRefreshCw /> Retry
          </button>
        </div>
      )}

      {generating && <LoadingState message="Crafting questions with Google Gemini..." />}

      {!generating && quiz && (
        <div className="d-flex flex-column gap-3">
          {quiz.submittedAt && (
            <div className="ss-card p-4 d-flex flex-wrap justify-content-between align-items-center gap-3 border-primary">
              <div>
                <h5 className="fw-bold mb-1">
                  Score: {quiz.score} / {quiz.totalQuestions} (
                  {Math.round((quiz.score / quiz.totalQuestions) * 100)}%)
                </h5>
                <p className="text-muted small mb-0">
                  Review your answers and explanations below.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-indigo d-inline-flex align-items-center gap-2"
                onClick={() => exportQuizToPdf({ title: selectedDocTitle, quiz })}
              >
                <FiDownload /> Export Quiz PDF
              </button>
            </div>
          )}

          {quiz.questions.map((q, qIdx) => {
            const isSubmitted = Boolean(quiz.submittedAt);
            const selected = isSubmitted ? q.selectedAnswer : answers[qIdx];

            return (
              <div key={qIdx} className="ss-card p-4">
                <div className="fw-semibold mb-3">
                  {qIdx + 1}. {q.question}
                </div>
                <div className="d-flex flex-column gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = isSubmitted && q.correctAnswer === optIdx;
                    const isWrongChoice = isSubmitted && selected === optIdx && q.correctAnswer !== optIdx;

                    let borderClass = 'border';
                    if (isCorrect) borderClass = 'border-success bg-success bg-opacity-10';
                    else if (isWrongChoice) borderClass = 'border-danger bg-danger bg-opacity-10';
                    else if (selected === optIdx) borderClass = 'border-primary bg-indigo-soft';

                    return (
                      <label
                        key={optIdx}
                        className={`p-3 rounded-3 d-flex align-items-center justify-content-between gap-2 ${borderClass}`}
                        style={{ cursor: isSubmitted ? 'default' : 'pointer' }}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <input
                            type="radio"
                            name={`q-${qIdx}`}
                            checked={selected === optIdx}
                            disabled={isSubmitted || submitting}
                            onChange={() => handleSelectOption(qIdx, optIdx)}
                          />
                          <span>{opt}</span>
                        </div>
                        {isCorrect && <FiCheckCircle className="text-success flex-shrink-0" />}
                        {isWrongChoice && <FiXCircle className="text-danger flex-shrink-0" />}
                      </label>
                    );
                  })}
                </div>
                {isSubmitted && q.explanation && (
                  <div className="mt-3 p-3 rounded-3 bg-body-secondary small">
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!quiz.submittedAt && (
            <div className="d-flex justify-content-end">
              <button
                type="button"
                className="btn btn-indigo btn-lg px-4"
                onClick={handleSubmitQuiz}
                disabled={submitting}
              >
                {submitting ? 'Grading...' : 'Submit Quiz'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
