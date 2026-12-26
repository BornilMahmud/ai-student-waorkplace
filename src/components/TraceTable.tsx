import type { TraceStep } from '../types';

export default function TraceTable({ trace }: { trace: TraceStep[] }) {
  return (
    <div className="overflow-x-auto border border-neutral-300 bg-white">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
          <tr>
            <th className="border-r border-neutral-200 px-3 py-2">Step</th>
            <th className="border-r border-neutral-200 px-3 py-2">Source</th>
            <th className="border-r border-neutral-200 px-3 py-2">Result</th>
            <th className="px-3 py-2">Duration (ms)</th>
          </tr>
        </thead>
        <tbody>
          {trace.map((row, idx) => (
            <tr key={`${row.step}-${idx}`} className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                {row.step}
              </td>
              <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700 whitespace-nowrap">
                {row.source}
              </td>
              <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                {row.result}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                {row.durationMs}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
