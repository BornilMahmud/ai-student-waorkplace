import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useRole } from '../App';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import {
  addProgram,
  getPrograms,
  getSkills,
  setProgramArchived,
} from '../data/repo';
import {
  Button,
  Field,
  PageHeader,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import type { Program, Skill } from '../types';

const SKILLS_TABS = [
  { label: 'Skills', to: '/skills' },
  { label: 'Programs', to: '/programs' },
];

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-[14px] text-on-surface';

export default function Programs() {
  const { role } = useRole();
  const { showToast } = useToast();
  const [programs, setPrograms] = useState<Program[]>(() => getPrograms());
  const [skills, setSkills] = useState<Skill[]>(() => getSkills());
  const [showArchived, setShowArchived] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [credits, setCredits] = useState('120');
  const [enrolled, setEnrolled] = useState('60');
  const [error, setError] = useState('');

  useEffect(() => {
    const sync = () => {
      setPrograms(getPrograms());
      setSkills(getSkills());
    };
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isAdmin = role === 'Admin';
  const visible = showArchived ? programs : programs.filter((p) => !p.archived);
  const skillName = (id: string) => skills.find((s) => s.id === id)?.name ?? id;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = addProgram({
        code,
        name,
        department,
        credits: Number(credits) || 120,
        enrolled: Number(enrolled) || 0,
        coveredSkillIds: [],
        avgPlacementRate: 0,
      });
      setCode('');
      setName('');
      setDepartment('');
      setShowAdd(false);
      setPrograms(getPrograms());
      showToast(`Added program ${created.code}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add program.');
    }
  };

  const handleArchiveToggle = (p: Program) => {
    try {
      const next = !p.archived;
      setProgramArchived(p.id, next);
      setPrograms(getPrograms());
      showToast(next ? `Archived ${p.code}.` : `Restored ${p.code}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Programs"
        action={
          <>
            <Button
              variant="secondary"
              onClick={() => setShowArchived((prev) => !prev)}
            >
              {showArchived ? 'Hide archived' : 'Show archived'}
            </Button>
            <Link
              to="/programs/compare"
              className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 font-medium text-on-surface transition-colors hover:bg-surface-high"
            >
              Compare programs
            </Link>
            {isAdmin && !showAdd ? (
              <Button variant="primary" onClick={() => setShowAdd(true)}>
                Add program
              </Button>
            ) : null}
          </>
        }
      />

      <SectionTabs tabs={SKILLS_TABS} />

      {isAdmin && showAdd ? (
        <form onSubmit={handleAdd}>
          <SurfaceCard className="space-y-4">
            <h2 className="text-[18px] font-semibold text-on-surface">Add program</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Code" htmlFor="prog-code">
                <input id="prog-code" required value={code} onChange={(e) => setCode(e.target.value)} className={INPUT_CLASS} />
              </Field>
              <Field label="Name" htmlFor="prog-name">
                <input id="prog-name" required value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} />
              </Field>
              <Field label="Department" htmlFor="prog-dept">
                <input id="prog-dept" value={department} onChange={(e) => setDepartment(e.target.value)} className={INPUT_CLASS} />
              </Field>
              <Field label="Credits" htmlFor="prog-credits">
                <input id="prog-credits" type="number" value={credits} onChange={(e) => setCredits(e.target.value)} className={INPUT_CLASS} />
              </Field>
              <Field label="Enrolled" htmlFor="prog-enrolled">
                <input id="prog-enrolled" type="number" value={enrolled} onChange={(e) => setEnrolled(e.target.value)} className={INPUT_CLASS} />
              </Field>
            </div>
            {error ? (
              <div role="alert" className="rounded-[14px] bg-danger-container px-4 py-2 text-[13px] text-on-danger-container">
                {error}
              </div>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" variant="primary">Save program</Button>
              <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </SurfaceCard>
        </form>
      ) : null}

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>Code</TableTh>
            <TableTh>Program</TableTh>
            <TableTh>Department</TableTh>
            <TableTh align="right">Credits</TableTh>
            <TableTh align="right">Enrolled</TableTh>
            <TableTh align="right">Placement %</TableTh>
            <TableTh>Skills</TableTh>
            <TableTh align="right">Action</TableTh>
          </tr>
        </thead>
        <tbody>
          {visible.map((p, idx) => (
            <tr
              key={p.id}
              className={`${idx % 2 === 1 ? 'bg-surface/40' : ''} ${p.archived ? 'opacity-65' : ''} transition-colors hover:bg-surface-container`}
            >
              <TableTd mono nowrap>{p.code}</TableTd>
              <TableTd nowrap>
                <Link
                  to={`/programs/${p.id}`}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {p.name}{p.archived ? ' (Archived)' : ''}
                </Link>
              </TableTd>
              <TableTd nowrap>{p.department}</TableTd>
              <TableTd align="right" mono>{p.credits}</TableTd>
              <TableTd align="right" mono>{p.enrolled}</TableTd>
              <TableTd align="right" mono>{p.avgPlacementRate}%</TableTd>
              <TableTd>{p.coveredSkillIds.map(skillName).join(', ')}</TableTd>
              <TableTd align="right" nowrap>
                <div className="inline-flex items-center gap-2">
                  <Link
                    to={`/programs/${p.id}`}
                    className="ios-press inline-flex min-h-[40px] items-center justify-center rounded-[12px] bg-surface-container px-3 text-[13px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    View
                  </Link>
                  {isAdmin ? (
                    <Button variant="secondary" onClick={() => handleArchiveToggle(p)}>
                      {p.archived ? 'Restore' : 'Archive'}
                    </Button>
                  ) : null}
                </div>
              </TableTd>
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
