import { useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import TraceTable from '../components/TraceTable';
import {
  Button,
  Field,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getKnowledgeDocs, getRole, logAudit } from '../data/repo';
import type { AssistantResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

const CONTROL_CLASS =
  'w-full rounded-[6px] border border-slate-200 bg-white px-3 py-2 text-[14px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function Assistant() {
  const docs = useMemo(() => getKnowledgeDocs(), []);
  const { showToast } = useToast();
  const [question, setQuestion] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<AssistantResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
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
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_ASSISTANT',
        entityType: 'AI',
        entityId: 'ASSISTANT',
        summary: `Queried assistant (${data.mode}, ${data.citations.length} citations)`,
      });
      showToast(`Answer ready (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assistant"
        badge={result ? <StatusBadge>{result.mode}</StatusBadge> : undefined}
      />

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm"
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

        <div className="pt-2">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Running...' : 'Ask'}
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-8">
          <section className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-[14px] leading-5 text-slate-900">{result.answer}</p>
            <div className="border-t border-slate-200 pt-4">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Citations
              </h2>
              <ul className="space-y-2">
                {result.citations.map((title) => (
                  <li
                    key={title}
                    className="rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  >
                    {title}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Trace</h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Documents</h2>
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
