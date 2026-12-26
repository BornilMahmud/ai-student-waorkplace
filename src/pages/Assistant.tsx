import { useEffect, useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import TraceTable from '../components/TraceTable';
import {
  Button,
  EmptyState,
  Field,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import {
  appendChatMessage,
  clearChatHistory,
  getChatHistory,
  getKnowledgeDocs,
} from '../data/repo';
import type { AssistantResponse, ChatMessage } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

const SUGGESTED_QUESTIONS = [
  'How is the workforce skills gap priority score calculated?',
  'What SLA applies before a Provider accepts or rejects a request?',
  'How are graduate placement outcomes tracked across cohorts?',
  'What bias mitigation rules apply to AI suggestions?',
];

const CONTROL_CLASS =
  'w-full rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

export default function Assistant() {
  const docs = useMemo(() => getKnowledgeDocs(), []);
  const { showToast } = useToast();
  const [question, setQuestion] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [history, setHistory] = useState<ChatMessage[]>(() => getChatHistory());
  const [openCitationKeys, setOpenCitationKeys] = useState<Record<string, boolean>>({});

  const syncHistory = () => setHistory(getChatHistory());

  useEffect(() => {
    window.addEventListener('zlt-data-change', syncHistory);
    window.addEventListener('storage', syncHistory);
    return () => {
      window.removeEventListener('zlt-data-change', syncHistory);
      window.removeEventListener('storage', syncHistory);
    };
  }, []);

  const askQuestion = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setError('Question is required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          docs: docs.map((d) => ({ title: d.title, content: d.content })),
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response.');
      }
      const data = (await response.json()) as AssistantResponse;
      appendChatMessage(trimmed, data);
      setQuestion('');
      syncHistory();
      showToast(`Answer ready (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  const handleClear = () => {
    clearChatHistory();
    setOpenCitationKeys({});
    syncHistory();
    showToast('Chat history cleared.');
  };

  const toggleCitation = (key: string) => {
    setOpenCitationKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const orderedHistory = useMemo(() => [...history].reverse(), [history]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assistant"
        action={
          history.length > 0 ? (
            <Button variant="secondary" onClick={handleClear}>
              Clear history
            </Button>
          ) : undefined
        }
      />

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4"
      >
        <Field label="Question" htmlFor="assistant-question" error={error || undefined}>
          <textarea
            id="assistant-question"
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
            className={CONTROL_CLASS}
          />
        </Field>

        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuestion(sample);
                void askQuestion(sample);
              }}
              className="rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-800 hover:border-slate-300 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-50"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="pt-1">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Running...' : 'Ask'}
          </Button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
          Chat history ({history.length})
        </h2>
        {orderedHistory.length === 0 ? (
          <EmptyState message="No messages yet." />
        ) : (
          <div className="space-y-4">
            {orderedHistory.map((msg) => (
              <article
                key={msg.id}
                className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="text-[13px] font-semibold text-slate-900">
                    {msg.question}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">
                      {msg.timestamp.replace('T', ' ').slice(0, 16)}
                    </span>
                    <StatusBadge>{msg.response.mode}</StatusBadge>
                  </div>
                </div>

                <p className="text-[13px] leading-5 text-slate-900">{msg.response.answer}</p>

                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Citations
                  </div>
                  <ul className="space-y-1.5">
                    {msg.response.citations.map((title) => {
                      const key = `${msg.id}::${title}`;
                      const isOpen = Boolean(openCitationKeys[key]);
                      const matched = docs.find((d) => d.title === title);
                      return (
                        <li
                          key={key}
                          className="rounded-[4px] border border-slate-200 bg-slate-50"
                        >
                          <button
                            type="button"
                            onClick={() => toggleCitation(key)}
                            className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left font-mono text-xs text-blue-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                          >
                            <span>{title}</span>
                            <span className="text-[11px] text-slate-600">
                              {isOpen ? 'Hide' : 'Open'}
                            </span>
                          </button>
                          {isOpen && matched ? (
                            <div className="border-t border-slate-200 bg-white px-3 py-2 text-xs leading-5 text-slate-700">
                              {matched.content}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="pt-1">
                  <TraceTable trace={msg.response.trace} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">Documents</h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Title</TableTh>
              <TableTh>Content</TableTh>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => (
              <tr key={doc.id} className="align-top hover:bg-slate-50">
                <TableTd nowrap>{doc.title}</TableTd>
                <TableTd>{doc.content}</TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>
    </div>
  );
}
