import { useCallback, useEffect, useState } from 'react';
import { FiMessageSquare, FiRefreshCw, FiSend, FiTrash2 } from 'react-icons/fi';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';

export default function ChatPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(searchParams.get('doc') || '');
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [failedQuestion, setFailedQuestion] = useState('');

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

  const loadChatHistory = useCallback(async (docId) => {
    if (!docId) return;
    setErrorMsg('');
    try {
      const { data } = await api.get(`/ai/chat/${docId}`);
      setMessages(data.messages || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load chat history.'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedDocId) {
      loadChatHistory(selectedDocId);
    }
  }, [selectedDocId, loadChatHistory]);

  const sendQuestion = async (textToSend) => {
    if (sending || !selectedDocId || !textToSend.trim()) return;
    const currentQuestion = textToSend.trim();
    setQuestion('');
    setErrorMsg('');
    setFailedQuestion('');
    setSending(true);
    try {
      const { data } = await api.post(`/ai/chat/${selectedDocId}`, { message: currentQuestion });
      setMessages(data.messages || []);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to get AI response.');
      setQuestion(currentQuestion);
      setFailedQuestion(currentQuestion);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    await sendQuestion(question);
  };

  const handleClear = async () => {
    if (!selectedDocId || sending) return;
    try {
      await api.delete(`/ai/chat/${selectedDocId}`);
      setMessages([]);
      setErrorMsg('');
      setFailedQuestion('');
      showToast('Conversation cleared.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not clear conversation.'), 'error');
    }
  };

  if (loadingDocs) return <LoadingState message="Loading documents..." />;

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={<FiMessageSquare />}
        title="No documents available"
        description="Upload a study document first to start asking questions."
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
        <h3 className="fw-bold mb-1">AI Study Chatbot</h3>
        <p className="text-muted mb-0">Ask questions grounded strictly in your selected study material.</p>
      </div>

      <div className="ss-card p-4">
        <div className="row g-3 align-items-end mb-3">
          <div className="col-md-9">
            <label htmlFor="chat-doc-select" className="form-label small fw-semibold">
              Active Document
            </label>
            <select
              id="chat-doc-select"
              className="form-select"
              value={selectedDocId}
              disabled={sending}
              onChange={(e) => setSelectedDocId(e.target.value)}
            >
              {documents.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.title} ({doc.subject || 'General'})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <button
              type="button"
              className="btn btn-outline-danger w-100 d-inline-flex align-items-center justify-content-center gap-2"
              onClick={handleClear}
              disabled={messages.length === 0 || sending}
            >
              <FiTrash2 /> Clear Chat
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <span>{errorMsg}</span>
            {failedQuestion && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                onClick={() => sendQuestion(failedQuestion)}
                disabled={sending}
              >
                <FiRefreshCw /> Retry
              </button>
            )}
          </div>
        )}

        <div className="ss-chat-window mb-3 d-flex flex-column gap-3">
          {messages.length === 0 ? (
            <div className="text-center text-muted my-auto">
              <FiMessageSquare size={32} className="mb-2 text-indigo" />
              <p className="mb-0">Ask a question about this document to start studying.</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`d-flex ${msg.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
              >
                <div className={`ss-bubble ${msg.role === 'user' ? 'ss-bubble-user' : 'ss-bubble-ai'}`}>
                  {msg.content}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="d-flex justify-content-start">
              <div className="ss-bubble ss-bubble-ai text-muted d-flex align-items-center gap-2">
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                Thinking...
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="d-flex gap-2">
          <input
            type="text"
            className="form-control"
            placeholder="Ask a question or follow-up about your document..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            className="btn btn-indigo d-inline-flex align-items-center gap-2 px-4"
            disabled={sending || !question.trim()}
          >
            <FiSend /> {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
