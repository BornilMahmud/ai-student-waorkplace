import type { TraceStep } from '../types';
import { TableTd, TableTh, TableWrapper } from './ui';

export default function TraceTable({ trace }: { trace: TraceStep[] }) {
  return (
    <TableWrapper>
      <thead>
        <tr>
          <TableTh>Step</TableTh>
          <TableTh>Source</TableTh>
          <TableTh>Result</TableTh>
          <TableTh align="right">Duration (ms)</TableTh>
        </tr>
      </thead>
      <tbody>
        {trace.map((row, idx) => (
          <tr
            key={`${row.step}-${idx}`}
            className={`transition-colors hover:bg-surface-container ${
              idx % 2 === 1 ? 'bg-surface/40' : ''
            }`}
          >
            <TableTd nowrap>{row.step}</TableTd>
            <TableTd nowrap>{row.source}</TableTd>
            <TableTd>{row.result}</TableTd>
            <TableTd align="right" mono nowrap>
              {row.durationMs}
            </TableTd>
          </tr>
        ))}
      </tbody>
    </TableWrapper>
  );
}
