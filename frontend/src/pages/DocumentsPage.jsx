import { useCallback, useEffect, useState } from 'react';
import { FiFileText, FiSearch, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentsPage() {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      const { data } = await api.get('/documents', {
        params: { search, subject: subjectFilter },
      });
      setDocuments(data.documents || []);
      setSubjects(data.subjects || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load documents.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, showToast]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      return showToast('Please choose a PDF, DOCX, or TXT file.', 'warning');
    }

    const formData = new FormData();
    formData.append('file', file);
    if (title.trim()) formData.append('title', title.trim());
    if (subject.trim()) formData.append('subject', subject.trim());

    setUploading(true);
    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Document uploaded and text extracted!', 'success');
      setFile(null);
      setTitle('');
      setSubject('');
      const input = document.getElementById('doc-file-input');
      if (input) input.value = '';
      await fetchDocuments();
    } catch (err) {
      showToast(getErrorMessage(err, 'Upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await api.delete(`/documents/${docId}`);
      showToast('Document deleted.', 'success');
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete document.'), 'error');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">My Documents</h3>
        <p className="text-muted mb-0">Upload PDF, DOCX, or TXT study materials and organize by subject.</p>
      </div>

      <div className="ss-card p-4 mb-4">
        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
          <FiUploadCloud className="text-indigo" /> Upload New Study Material
        </h6>
        <form onSubmit={handleUpload} className="row g-3 align-items-end">
          <div className="col-md-4">
            <label htmlFor="doc-file-input" className="form-label small fw-semibold">
              File (PDF, DOCX, TXT)
            </label>
            <input
              id="doc-file-input"
              type="file"
              className="form-control"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="col-md-3">
            <label htmlFor="doc-title-input" className="form-label small fw-semibold">
              Title (optional)
            </label>
            <input
              id="doc-title-input"
              type="text"
              className="form-control"
              placeholder="e.g. Chapter 4 Notes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <label htmlFor="doc-subject-input" className="form-label small fw-semibold">
              Subject
            </label>
            <input
              id="doc-subject-input"
              type="text"
              className="form-control"
              placeholder="e.g. Biology, Physics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-indigo w-100" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-8">
          <div className="input-group">
            <span className="input-group-text">
              <FiSearch />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search documents by title, filename, or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="col-md-4">
          <select
            className="form-select"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="All">All Subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading your documents..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={<FiFileText />}
          title="No documents found"
          description="Upload a PDF, DOCX, or TXT file above to get started with AI summaries, chat, and quizzes."
        />
      ) : (
        <div className="row g-3">
          {documents.map((doc) => (
            <div key={doc._id} className="col-md-6 col-lg-4">
              <div className="ss-card ss-card-hover p-4 h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <span className="badge bg-indigo-soft text-uppercase">{doc.fileType}</span>
                  <span className="badge bg-purple-soft">{doc.subject || 'General'}</span>
                </div>
                <h6 className="fw-bold mb-1 text-truncate" title={doc.title}>
                  {doc.title}
                </h6>
                <small className="text-muted text-truncate mb-3" title={doc.originalFileName}>
                  {doc.originalFileName} • {formatBytes(doc.fileSize)}
                </small>
                <div className="mt-auto d-flex justify-content-between align-items-center pt-2 border-top">
                  <div className="d-flex gap-2">
                    <Link to={`/summary?doc=${doc._id}`} className="btn btn-sm btn-outline-indigo">
                      Summarize
                    </Link>
                    <Link to={`/chat?doc=${doc._id}`} className="btn btn-sm btn-outline-secondary">
                      Chat
                    </Link>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(doc._id)}
                    aria-label={`Delete ${doc.title}`}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
