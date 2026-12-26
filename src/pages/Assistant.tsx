import { useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import TraceTable from '../components/TraceTable';
import { getKnowledgeDocs, getRole, logAudit } from '../data/repo';
import type { AssistantResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

export default function Assistant() {
  const docs = useMemo(() => getKnowledgeDocs(), []);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-black">Assistant</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs text-black">
            {result.mode}
          </span>
        )}
      </div>

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 border border-neutral-300 bg-neutral-100 p-5"
      >
        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Question
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
            className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={loading}
            className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {loading ? 'Running...' : 'Ask'}
          </button>
        </div>
      </form>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <section className="space-y-4 border border-neutral-300 bg-white p-4">
            <p className="text-sm leading-relaxed text-black">{result.answer}</p>
            <div className="border-t border-neutral-200 pt-3">
              <h2 className="mb-2 text-xs font-semibold uppercase text-neutral-700">
                Citations
              </h2>
              <ul className="space-y-1">
                {result.citations.map((title) => (
                  <li
                    key={title}
                    className="border border-neutral-300 bg-neutral-100 px-2.5 py-1 font-mono text-xs text-black"
                  >
                    {title}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">Trace</h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">Documents</h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">Title</th>
                <th className="px-3 py-2">Content</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id} className="border-t border-neutral-200 align-top">
                  <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                    {doc.title}
                  </td>
                  <td className="px-3 py-2 text-xs leading-relaxed text-neutral-700">
                    {doc.content}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
