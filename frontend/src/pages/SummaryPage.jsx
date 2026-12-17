import { useEffect, useState } from 'react';
import { FiDownload, FiList, FiRefreshCw, FiZap } from 'react-icons/fi';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { exportSummaryToPdf } from '../services/pdfExport';

export default function SummaryPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(searchParams.get('doc') || '');
  const [summaryData, setSummaryData] = useState(null);
  const [conceptsData, setConceptsData] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastAction, setLastAction] = useState('summary');

  useEffect(() => {
    async function loadDocs() {
      try {
        const { data } = await api.get('/documents');
        const docs = data.documents || [];
        setDocuments(docs);
        if (!selectedDocId && docs.length > 0) {
          setSelectedDocId(docs[0]._id);
        }
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load documents.'), 'error');
      } finally {
        setLoadingDocs(false);
      }
    }
    loadDocs();
  }, [selectedDocId, showToast]);

  const handleGenerate = async (mode = 'summary') => {
    if (generating) return;
    if (!selectedDocId) return showToast('Select a document first.', 'warning');
    setGenerating(true);
    setErrorMsg('');
    setLastAction(mode);
    try {
      if (mode === 'summary') {
        const { data } = await api.post(`/ai/summary/${selectedDocId}`);
        setSummaryData(data.summary);
        setDocTitle(data.documentTitle || 'Study Material');
        showToast('AI summary generated!', 'success');
      } else {
        const { data } = await api.post(`/ai/key-points/${selectedDocId}`);
        setConceptsData({
          keyPoints: data.keyPoints || [],
          difficultConcepts: data.difficultConcepts || [],
        });
        setDocTitle(data.documentTitle || 'Study Material');
        showToast('Key points and concept explanations generated!', 'success');
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to generate AI study notes.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  if (loadingDocs) return <LoadingState message="Loading documents..." />;

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={<FiZap />}
        title="No documents available"
        description="Upload a study document first to generate AI summaries, key points, and definitions."
        action={
          <Link to="/documents" className="btn btn-indigo">
            Go to My Documents
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">AI Summary &amp; Study Notes</h3>
        <p className="text-muted mb-0">Generate concise summaries, important points, definitions, and exam notes.</p>
      </div>

      <div className="ss-card p-4 mb-4">
        <div className="row g-3 align-items-end">
          <div className="col-md-6">
            <label htmlFor="summary-doc-select" className="form-label small fw-semibold">
              Select Study Document
            </label>
            <select
              id="summary-doc-select"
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
          <div className="col-md-6 d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-indigo flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
              onClick={() => handleGenerate('summary')}
              disabled={generating}
            >
              <FiZap />
              {generating && lastAction === 'summary' ? 'Generating...' : 'Generate Summary'}
            </button>
            <button
              type="button"
              className="btn btn-outline-indigo d-inline-flex align-items-center justify-content-center gap-2"
              onClick={() => handleGenerate('concepts')}
              disabled={generating}
            >
              <FiList />
              {generating && lastAction === 'concepts' ? 'Extracting...' : 'Key Points & Concepts'}
            </button>
            {summaryData && (
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => exportSummaryToPdf({ title: docTitle, ...summaryData })}
                title="Download as PDF"
              >
                <FiDownload /> PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <span>{errorMsg}</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
            onClick={() => handleGenerate(lastAction)}
            disabled={generating}
          >
            <FiRefreshCw /> Retry
          </button>
        </div>
      )}

      {generating && <LoadingState message="Analyzing document with Google Gemini..." />}

      {!generating && summaryData && (
        <div className="d-flex flex-column gap-4 mb-4">
          <div className="ss-card p-4">
            <h5 className="fw-bold text-indigo mb-3">Concise Summary</h5>
            <p className="mb-0" style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
              {summaryData.summary}
            </p>
          </div>

          {summaryData.keyPoints?.length > 0 && (
            <div className="ss-card p-4">
              <h5 className="fw-bold text-indigo mb-3">Important Learning Points</h5>
              <ul className="mb-0 d-flex flex-column gap-2">
                {summaryData.keyPoints.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>
          )}

          {summaryData.definitions?.length > 0 && (
            <div className="ss-card p-4">
              <h5 className="fw-bold text-indigo mb-3">Key Definitions</h5>
              <div className="row g-3">
                {summaryData.definitions.map((item, idx) => (
                  <div key={idx} className="col-md-6">
                    <div className="p-3 rounded-3 border h-100">
                      <div className="fw-bold mb-1">{item.term}</div>
                      <div className="text-muted small">{item.definition}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summaryData.examNotes?.length > 0 && (
            <div className="ss-card p-4">
              <h5 className="fw-bold text-indigo mb-3">Exam Preparation Notes</h5>
              <ul className="mb-0 d-flex flex-column gap-2">
                {summaryData.examNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!generating && conceptsData && (
        <div className="d-flex flex-column gap-4">
          {conceptsData.keyPoints?.length > 0 && (
            <div className="ss-card p-4">
              <h5 className="fw-bold text-indigo mb-3">Extracted Key Points</h5>
              <ul className="mb-0 d-flex flex-column gap-2">
                {conceptsData.keyPoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {conceptsData.difficultConcepts?.length > 0 && (
            <div className="ss-card p-4">
              <h5 className="fw-bold text-indigo mb-3">Difficult Concepts Explained</h5>
              <div className="d-flex flex-column gap-3">
                {conceptsData.difficultConcepts.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-3 border">
                    <div className="fw-bold mb-1">{item.concept}</div>
                    <div className="text-muted small">{item.explanation}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
