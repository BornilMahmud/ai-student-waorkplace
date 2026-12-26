import { useMemo, useState, type FormEvent } from 'react';
import { getKnowledgeDocs, getRole, logAudit } from '../data/repo';
import type { AssistantResponse } from '../types';

const SAMPLE_QUESTIONS = [
  'How is the Workforce Skills Gap Priority Score calculated?',
  'What is the SLA workflow before a Provider accepts or rejects a request?',
  'How are graduate placement outcomes tracked across cohorts?',
  'What bias mitigation rules apply to AI suggestions?',
];

export default function Assistant() {
  const docs = useMemo(() => getKnowledgeDocs(), []);
  const [question, setQuestion] = useState<string>(SAMPLE_QUESTIONS[0]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(docs[0]?.id ?? null);

  const askQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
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
        throw new Error('Invalid JSON response from server.');
      }
      let data: AssistantResponse;
      try {
        data = (await response.json()) as AssistantResponse;
      } catch {
        throw new Error('Invalid JSON response from server.');
      }
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_ASSISTANT',
        entityType: 'AI',
        entityId: 'ASSISTANT',
        summary: `Queried policy assistant (${data.mode}, ${data.citations.length} citations).`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Policy Assistant</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs font-medium text-black">
            Mode: {result.mode}
          </span>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 border border-neutral-300 bg-neutral-100 p-4"
      >
        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Question
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
            placeholder="Ask about DOC-01 through DOC-06"
            className="border border-neutral-400 bg-white px-2.5 py-2 text-sm font-normal normal-case text-black"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuestion(sample);
                void askQuestion(sample);
              }}
              className="border border-neutral-400 bg-white px-2.5 py-1 text-left text-xs text-neutral-900 hover:bg-neutral-200"
            >
              {sample}
            </button>
          ))}
        </div>

        <div>
          <button
            type="submit"
            disabled={loading}
            className="border border-neutral-900 bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {loading ? '[Running...]' : '[Ask]'}
          </button>
        </div>
      </form>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          Error: {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <section className="space-y-3 border border-neutral-300 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase text-neutral-700">Answer</h2>
              <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                {result.mode}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-black">{result.answer}</p>

            <div className="border-t border-neutral-200 pt-3">
              <h3 className="mb-1.5 text-xs font-semibold uppercase text-neutral-700">
                Cited Sources
              </h3>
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
            <h2 className="text-sm font-semibold uppercase text-neutral-700">
              Execution Trace
            </h2>
            <div className="overflow-x-auto border border-neutral-300 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
                  <tr>
                    <th className="border-r border-neutral-200 px-3 py-2">Step</th>
                    <th className="border-r border-neutral-200 px-3 py-2">Detail</th>
                    <th className="px-3 py-2">Duration (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.trace.map((t, idx) => (
                    <tr key={`${t.step}-${idx}`} className="border-t border-neutral-200">
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                        {t.step}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                        {t.detail}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-black">{t.durationMs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">
          Knowledge Base ({docs.length})
        </h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">ID</th>
                <th className="border-r border-neutral-200 px-3 py-2">Title</th>
                <th className="border-r border-neutral-200 px-3 py-2">Category</th>
                <th className="border-r border-neutral-200 px-3 py-2">Updated</th>
                <th className="px-3 py-2">Content</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => {
                const isOpen = expandedDocId === doc.id;
                return (
                  <tr key={doc.id} className="border-t border-neutral-200 align-top">
                    <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                      {doc.id}
                    </td>
                    <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black">
                      {doc.title}
                    </td>
                    <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700 whitespace-nowrap">
                      {doc.category}
                    </td>
                    <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                      {doc.updatedAt}
                    </td>
                    <td className="px-3 py-2 text-neutral-900">
                      <button
                        type="button"
                        onClick={() => setExpandedDocId(isOpen ? null : doc.id)}
                        className="border border-neutral-900 bg-white px-2 py-0.5 text-xs text-black hover:bg-neutral-200"
                      >
                        {isOpen ? '[Hide]' : '[Expand]'}
                      </button>
                      {isOpen && (
                        <div className="mt-2 border-t border-neutral-200 pt-2 text-xs leading-relaxed text-neutral-700">
                          {doc.content}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
