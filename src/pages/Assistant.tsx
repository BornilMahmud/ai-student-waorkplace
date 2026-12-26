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
  SurfaceCard,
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
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2.5 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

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

      <form onSubmit={handleSubmit}>
        <SurfaceCard className="space-y-4">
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
                className="ios-press min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-left text-[13px] leading-5 text-on-surface transition-colors hover:bg-surface-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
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
        </SurfaceCard>
      </form>

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
          Chat history ({history.length})
        </h2>
        {orderedHistory.length === 0 ? (
          <EmptyState message="No messages yet." />
        ) : (
          <div className="space-y-4">
            {orderedHistory.map((msg) => (
              <SurfaceCard key={msg.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-[15px] leading-6 font-semibold text-on-surface">
                    {msg.question}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[12px] text-on-surface-variant">
                      {msg.timestamp.replace('T', ' ').slice(0, 16)}
                    </span>
                    <StatusBadge>{msg.response.mode}</StatusBadge>
                  </div>
                </div>

                <p className="text-[14px] leading-6 text-on-surface">{msg.response.answer}</p>

                <div className="space-y-2 pt-1">
                  <div className="text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    Citations
                  </div>
                  <ul className="space-y-2">
                    {msg.response.citations.map((title) => {
                      const key = `${msg.id}::${title}`;
                      const isOpen = Boolean(openCitationKeys[key]);
                      const matched = docs.find((d) => d.title === title);
                      return (
                        <li key={key} className="overflow-hidden rounded-[14px] bg-surface-container">
                          <button
                            type="button"
                            onClick={() => toggleCitation(key)}
                            className="ios-press flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2 text-left font-mono text-[13px] text-primary transition-colors hover:bg-surface-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <span>{title}</span>
                            <span className="text-[12px] font-sans font-medium text-on-surface-variant">
                              {isOpen ? 'Hide' : 'Open'}
                            </span>
                          </button>
                          {isOpen && matched ? (
                            <div className="bg-surface/60 px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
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
              </SurfaceCard>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
          Documents
        </h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Title</TableTh>
              <TableTh>Content</TableTh>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc, idx) => (
              <tr
                key={doc.id}
                className={`align-top transition-colors hover:bg-surface-container ${
                  idx % 2 === 1 ? 'bg-surface/40' : ''
                }`}
              >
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
