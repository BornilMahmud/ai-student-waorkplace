import type {
  AssistantResponse,
  InsightsResponse,
  PlannerResponse,
  SuggestResponse,
  TraceStep,
} from '../src/types.ts';

export const KNOWLEDGE_DOC_TITLES = [
  'DOC-01: 2026 Regional AI Employer Competency Standard',
  'DOC-02: Curriculum Modification & Accreditation Policy',
  'DOC-03: Graduate Outcome Tracking Methodology',
  'DOC-04: Industry Partner SLA & Review Guidelines',
  'DOC-05: AI Career Coaching & Bias Mitigation Protocol',
  'DOC-06: Workforce Skills Gap Scoring Formula',
] as const;

export const DEFAULT_GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemma-4-26b-a4b-it',
  'gemma-4-31b-it',
] as const;

export const DEFAULT_GEMINI_MODEL = DEFAULT_GEMINI_MODELS[0];
const REQUEST_TIMEOUT_MS = 8000;
let rotationIndex = 0;

export function getGeminiConfig(): { apiKey: string | null; model: string; models: string[] } {
  const rawKey = process.env.GEMINI_API_KEY?.trim();
  const envModels = process.env.GEMINI_MODELS?.split(',')
    .map((m) => m.trim())
    .filter((m) => m.length > 0);
  const models =
    envModels && envModels.length > 0
      ? envModels
      : process.env.GEMINI_MODEL?.trim()
        ? [process.env.GEMINI_MODEL.trim(), ...DEFAULT_GEMINI_MODELS.filter((m) => m !== process.env.GEMINI_MODEL?.trim())]
        : [...DEFAULT_GEMINI_MODELS];
  return {
    apiKey: rawKey && rawKey.length > 0 ? rawKey : null,
    model: models[0] ?? DEFAULT_GEMINI_MODEL,
    models,
  };
}

function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') {
    const t = val.trim();
    return t.length > 0 ? t : fallback;
  }
  return fallback;
}

function asArray<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function redactSecrets(message: string): string {
  return message.replace(/key=[^&\s]+/gi, 'key=[REDACTED]');
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function callGeminiJson<T>(
  prompt: string,
  validator: (data: unknown) => data is T
): Promise<{ data: T; trace: TraceStep[] } | { error: string; trace: TraceStep[] }> {
  const { apiKey, models } = getGeminiConfig();
  const trace: TraceStep[] = [];

  if (!apiKey) {
    trace.push({
      step: 'Model call',
      source: 'env',
      result: 'No API key; using Offline estimate',
      durationMs: 1,
    });
    return { error: 'missing_api_key', trace };
  }

  // Rotate starting index across calls to spread free-tier quota
  const startIdx = rotationIndex % models.length;
  rotationIndex = (rotationIndex + 1) % models.length;
  const orderedModels = [...models.slice(startIdx), ...models.slice(0, startIdx)];
  const deadline = Date.now() + 14000;

  for (const model of orderedModels.slice(0, 4)) {
    const remaining = deadline - Date.now();
    if (remaining < 1000) break;
    const perModelTimeout = Math.min(REQUEST_TIMEOUT_MS, remaining);
    const startCall = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), perModelTimeout);

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const isGemma = model.toLowerCase().startsWith('gemma');
      const generationConfig: Record<string, unknown> = { temperature: 0.2 };
      if (!isGemma) {
        generationConfig.responseMimeType = 'application/json';
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig,
        }),
      });

      const elapsed = Date.now() - startCall;

      if (!response.ok) {
        trace.push({
          step: 'Model call',
          source: model,
          result: `HTTP ${response.status}; rotating`,
          durationMs: elapsed,
        });
        continue;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        trace.push({
          step: 'Parse response',
          source: model,
          result: 'Empty response; rotating',
          durationMs: elapsed,
        });
        continue;
      }

      const parsed = JSON.parse(extractJsonText(text)) as unknown;
      const validateStart = Date.now();
      if (!validator(parsed)) {
        trace.push({
          step: 'Validate JSON',
          source: model,
          result: 'Invalid schema; rotating',
          durationMs: Math.max(1, Date.now() - validateStart),
        });
        continue;
      }

      trace.push({
        step: 'Model call',
        source: model,
        result: 'Valid JSON received',
        durationMs: elapsed,
      });
      trace.push({
        step: 'Validate JSON',
        source: 'Schema check',
        result: 'Passed',
        durationMs: Math.max(1, Date.now() - validateStart),
      });

      return { data: parsed, trace };
    } catch (err) {
      const elapsed = Date.now() - startCall;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const safeMsg = err instanceof Error ? redactSecrets(err.message) : 'unknown';
      trace.push({
        step: 'Model call',
        source: model,
        result: isAbort ? `Timeout (${perModelTimeout}ms); rotating` : `Error (${safeMsg}); rotating`,
        durationMs: elapsed,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return { error: 'all_models_failed', trace };
}

export async function runPlanner(input: {
  programName?: unknown;
  targetRole?: unknown;
  targetSkill?: unknown;
  weeklyHours?: unknown;
  focusNotes?: unknown;
  skills?: unknown;
}): Promise<PlannerResponse> {
  const generatedAt = new Date().toISOString();
  const programName = asString(input.programName, 'Applied AI Engineering');
  const targetRole = asString(input.targetRole, 'AI Systems Engineer');
  const targetSkill = asString(input.targetSkill, '');
  const rawHours = Number(input.weeklyHours);
  const weeklyHours =
    Number.isFinite(rawHours) && rawHours > 0 ? Math.min(40, Math.round(rawHours)) : 6;
  const totalHours = weeklyHours * 12;
  const focusNotes = asString(input.focusNotes, 'Close highest-priority skill gaps.');
  const skills = asArray<{ name?: unknown; gap?: unknown; priorityScore?: unknown }>(input.skills)
    .filter((s): s is { name: string; gap?: number; priorityScore?: number } =>
      Boolean(s && typeof s === 'object' && typeof s.name === 'string')
    );

  const prompt = [
    'Return strict JSON only with keys: overview (string), phases (array of { phase: string, focus: string, deliverables: string[], weeks: number }), skillsToAdd (string[]).',
    `Program: ${programName}`,
    `Target role: ${targetRole}`,
    targetSkill ? `Primary target skill: ${targetSkill}` : '',
    `Weekly study/build hours: ${weeklyHours} (${totalHours} total hours over 12 weeks)`,
    `Focus notes: ${focusNotes}`,
    `Context skills: ${JSON.stringify(skills)}`,
    'Produce 4 phases totaling exactly 12 weeks and 3-5 skillsToAdd.',
  ]
    .filter(Boolean)
    .join('\n');

  const isValid = (
    data: unknown
  ): data is Pick<PlannerResponse, 'overview' | 'phases' | 'skillsToAdd'> => {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    if (!isNonEmptyString(d.overview) || !isStringArray(d.skillsToAdd)) return false;
    if (!Array.isArray(d.phases) || d.phases.length === 0) return false;
    return d.phases.every((p) => {
      if (!p || typeof p !== 'object') return false;
      const phase = p as Record<string, unknown>;
      return (
        isNonEmptyString(phase.phase) &&
        isNonEmptyString(phase.focus) &&
        isStringArray(phase.deliverables) &&
        typeof phase.weeks === 'number' &&
        Number.isFinite(phase.weeks)
      );
    });
  };

  const liveResult = await callGeminiJson(prompt, isValid);
  if ('data' in liveResult) {
    return {
      overview: liveResult.data.overview,
      phases: liveResult.data.phases,
      skillsToAdd: liveResult.data.skillsToAdd,
      mode: 'live',
      trace: [
        {
          step: 'Load context',
          source: 'Seed data',
          result: `${programName} / ${targetRole}`,
          durationMs: 2,
        },
        ...liveResult.trace,
      ],
      generatedAt,
    };
  }

  const candidateSkills = skills
    .slice()
    .sort((a, b) => (Number(b.priorityScore ?? b.gap ?? 0) || 0) - (Number(a.priorityScore ?? a.gap ?? 0) || 0))
    .slice(0, 4)
    .map((s) => s.name);

  const baseSkills =
    candidateSkills.length > 0
      ? candidateSkills
      : [
          'RAG & LLM Orchestration',
          'MLOps & Kubernetes',
          'Prompt & Agent Safety',
          'PyTorch & Evaluation',
        ];

  const skillsToAdd = targetSkill
    ? [targetSkill, ...baseSkills.filter((s) => s.toLowerCase() !== targetSkill.toLowerCase())].slice(0, 4)
    : baseSkills;

  return {
    overview: `12-week roadmap (${weeklyHours} hrs/wk, ${totalHours} total hrs) for ${programName} targeting ${targetRole}${targetSkill ? ` with focus on ${targetSkill}` : ''}. ${focusNotes}`,
    phases: [
      {
        phase: 'Weeks 1-2: Audit',
        focus: `Map current modules to ${targetSkill || 'target employer skills'} (${weeklyHours * 2} hrs).`,
        deliverables: ['Skill coverage matrix', 'Priority gap list'],
        weeks: 2,
      },
      {
        phase: 'Weeks 3-6: Core Labs',
        focus: `Build applied modules for ${skillsToAdd.slice(0, 2).join(' and ')} (${weeklyHours * 4} hrs).`,
        deliverables: ['Updated syllabus units', 'Hands-on lab repositories', 'Grading rubrics'],
        weeks: 4,
      },
      {
        phase: 'Weeks 7-9: Safety & Ops',
        focus: `Integrate ${skillsToAdd.slice(2).join(' and ') || 'evaluation and safety'} (${weeklyHours * 3} hrs).`,
        deliverables: ['Evaluation harness', 'Deployment and IAM checklist'],
        weeks: 3,
      },
      {
        phase: 'Weeks 10-12: Pilot',
        focus: `Run pilot assessment and finalize provider review (${weeklyHours * 3} hrs).`,
        deliverables: ['Pilot skill-match report', 'Provider acceptance packet'],
        weeks: 3,
      },
    ],
    skillsToAdd,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Load context',
        source: 'Seed data',
        result: `${programName} / ${targetRole}${targetSkill ? ` / ${targetSkill}` : ''} (${weeklyHours}h/wk)`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Generate roadmap',
        source: 'Offline estimate',
        result: `4 phases, 12 weeks, ${skillsToAdd.length} skills`,
        durationMs: 3,
      },
    ],
    generatedAt,
  };
}

function matchDocCitations(question: string): string[] {
  const q = question.toLowerCase();
  const matches: string[] = [];

  if (/competenc|employer|standard|skill|demand|rag|mlops|benchmark/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[0]);
  }
  if (/curriculum|accredit|policy|modif|credit|syllabus|approval|confirm/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[1]);
  }
  if (/outcome|graduate|placement|hire|cohort|tracking|metric/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[2]);
  }
  if (/sla|partner|provider|review|guideline|accept|reject|turnaround/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[3]);
  }
  if (/bias|coaching|career|ethic|fairness|safety|audit|mitigat/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[4]);
  }
  if (/formula|score|priority|gap|weight|calculat|yoy/.test(q)) {
    matches.push(KNOWLEDGE_DOC_TITLES[5]);
  }

  if (matches.length === 0) {
    return [KNOWLEDGE_DOC_TITLES[0], KNOWLEDGE_DOC_TITLES[1]];
  }
  return matches.slice(0, 3);
}

export async function runAssistant(input: {
  question?: unknown;
  docs?: unknown;
}): Promise<AssistantResponse> {
  const generatedAt = new Date().toISOString();
  const question = asString(input.question, 'How are workforce skills gaps scored?');
  const availableTitles = [...KNOWLEDGE_DOC_TITLES];
  const docs = asArray<{ title?: unknown; content?: unknown }>(input.docs).slice(0, 6);

  const prompt = [
    'Return strict JSON only with keys: answer (string), citations (string[]).',
    'Every citation MUST be an exact string copied from this allowed list:',
    JSON.stringify(availableTitles),
    `Question: ${question}`,
    `Reference snippets: ${JSON.stringify(docs)}`,
  ].join('\n');

  const isValid = (data: unknown): data is Pick<AssistantResponse, 'answer' | 'citations'> => {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    if (!isNonEmptyString(d.answer) || !isStringArray(d.citations) || d.citations.length === 0) {
      return false;
    }
    return d.citations.every((c) => (availableTitles as string[]).includes(c));
  };

  const liveResult = await callGeminiJson(prompt, isValid);
  if ('data' in liveResult) {
    return {
      answer: liveResult.data.answer,
      citations: liveResult.data.citations,
      mode: 'live',
      trace: [
        {
          step: 'Load documents',
          source: 'Knowledge base',
          result: `${availableTitles.length} documents indexed`,
          durationMs: 2,
        },
        ...liveResult.trace,
        {
          step: 'Verify citations',
          source: 'Title check',
          result: `${liveResult.data.citations.length} exact match(es)`,
          durationMs: 1,
        },
      ],
      generatedAt,
    };
  }

  const citations = matchDocCitations(question);
  const q = question.toLowerCase();
  let answer: string;

  if (/formula|score|priority|gap|yoy/.test(q)) {
    answer =
      'Gap is calculated as max(0, Demand - Coverage). Priority is calculated as Math.round((Gap * YoY Growth * Employer Count) / 100), ranking high-growth deficits across more employers highest.';
  } else if (/sla|partner|provider|review|accept|reject/.test(q)) {
    answer =
      'Providers review User Confirmed requests within 5 business days. Each Accept or Reject decision requires a non-empty written rationale, and every decision is recorded in the audit log.';
  } else if (/outcome|graduate|placement|hire|cohort/.test(q)) {
    answer =
      'Graduate outcomes are measured at 6 months post-graduation across Placed, In Process, and Continuing statuses. Months to hire is tracked for Placed graduates alongside skill match percentage.';
  } else if (/bias|coaching|ethic|fairness|safety/.test(q)) {
    answer =
      'AI outputs are strictly advisory and never auto-approve workflow transitions. Responses display execution mode and trace steps, and recommendations are audited quarterly for bias.';
  } else {
    answer =
      'Curriculum updates move from Draft to AI Suggested, require explicit User confirmation before Provider review, and require a written rationale for Provider decisions. Competencies align to DOC-01 regional employer standards.';
  }

  return {
    answer,
    citations,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Load documents',
        source: 'Knowledge base',
        result: `${availableTitles.length} documents indexed`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Match citations',
        source: 'Offline estimate',
        result: `${citations.length} document(s) cited`,
        durationMs: 2,
      },
    ],
    generatedAt,
  };
}

export async function runInsights(input: {
  focus?: unknown;
  programs?: unknown;
  skills?: unknown;
  outcomes?: unknown;
}): Promise<InsightsResponse> {
  const generatedAt = new Date().toISOString();
  const focus = asString(input.focus, 'Overall Workforce Alignment');
  const programs = asArray<{ name?: string; enrolled?: number; avgPlacementRate?: number }>(input.programs).filter(
    (p): p is { name: string; enrolled?: number; avgPlacementRate?: number } => Boolean(p && typeof p === 'object')
  );
  const skills = asArray<{ name?: string; gap?: number; priorityScore?: number; demand?: number; coverage?: number }>(
    input.skills
  ).filter(
    (s): s is { name: string; gap?: number; priorityScore?: number; demand?: number; coverage?: number } =>
      Boolean(s && typeof s === 'object')
  );
  const outcomes = asArray<{ status?: string; monthsToHire?: number | null; skillMatchPct?: number }>(
    input.outcomes
  ).filter(
    (o): o is { status?: string; monthsToHire?: number | null; skillMatchPct?: number } =>
      Boolean(o && typeof o === 'object')
  );

  const prompt = [
    'Return strict JSON only with keys: summary (string), findings (array of { area: string, metric: string, detail: string }), recommendations (string[]).',
    `Focus: ${focus}`,
    `Programs: ${JSON.stringify(programs)}`,
    `Skills: ${JSON.stringify(skills)}`,
    `Outcomes: ${JSON.stringify(outcomes)}`,
    'Return 4 findings and 3-4 actionable recommendations.',
  ].join('\n');

  const isValid = (
    data: unknown
  ): data is Pick<InsightsResponse, 'summary' | 'findings' | 'recommendations'> => {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    if (!isNonEmptyString(d.summary) || !isStringArray(d.recommendations)) return false;
    if (!Array.isArray(d.findings) || d.findings.length === 0) return false;
    return d.findings.every((f) => {
      if (!f || typeof f !== 'object') return false;
      const item = f as Record<string, unknown>;
      return (
        isNonEmptyString(item.area) &&
        isNonEmptyString(item.metric) &&
        isNonEmptyString(item.detail)
      );
    });
  };

  const liveResult = await callGeminiJson(prompt, isValid);
  const skillCount = skills.length || 12;
  const outcomeCount = outcomes.length || 8;
  if ('data' in liveResult) {
    const enrichedFindings = liveResult.data.findings.map((f) => {
      const text = `${f.area} ${f.detail}`.toLowerCase();
      if (/outcome|plac|hire|cohort|graduate/.test(text)) {
        return {
          ...f,
          source: f.source || `Outcomes tracker (${outcomeCount} outcomes)`,
          link: f.link || '/outcomes',
        };
      }
      if (/request|sla|review|approval|reject|provider/.test(text)) {
        return {
          ...f,
          source: f.source || 'Alignment requests',
          link: f.link || '/requests',
        };
      }
      return {
        ...f,
        source: f.source || `Skills matrix (${skillCount} skills)`,
        link: f.link || '/skills',
      };
    });
    return {
      summary: liveResult.data.summary,
      findings: enrichedFindings,
      recommendations: liveResult.data.recommendations,
      mode: 'live',
      trace: [
        {
          step: 'Aggregate metrics',
          source: 'Seed data',
          result: `${programs.length || 6} programs, ${skillCount} skills`,
          durationMs: 2,
        },
        ...liveResult.trace,
      ],
      generatedAt,
    };
  }

  const topSkill = skills
    .slice()
    .sort((a, b) => (Number(b.priorityScore ?? b.gap ?? 0) || 0) - (Number(a.priorityScore ?? a.gap ?? 0) || 0))[0];

  const placedCount = outcomes.filter((o) => o.status === 'Placed').length;
  const placementPct =
    outcomes.length > 0 ? `${Math.round((placedCount / outcomes.length) * 100)}%` : '63%';

  const hireMonths = outcomes
    .map((o) => o.monthsToHire)
    .filter((m): m is number => typeof m === 'number' && Number.isFinite(m))
    .sort((a, b) => a - b);
  let medianMonths = '2.4 mo';
  if (hireMonths.length > 0) {
    const mid = Math.floor(hireMonths.length / 2);
    const med =
      hireMonths.length % 2 === 1
        ? hireMonths[mid]
        : (hireMonths[mid - 1] + hireMonths[mid]) / 2;
    medianMonths = `${med.toFixed(1)} mo`;
  }

  const skillMatches = outcomes
    .map((o) => o.skillMatchPct)
    .filter((m): m is number => typeof m === 'number' && Number.isFinite(m));
  const avgSkillMatch =
    skillMatches.length > 0
      ? `${Math.round(skillMatches.reduce((a, b) => a + b, 0) / skillMatches.length)}%`
      : '87%';

  return {
    summary: `Alignment snapshot (${focus}): ${programs.length || 6} programs, ${skills.length || 12} skills, ${outcomes.length || 8} outcomes. Top gap: ${topSkill?.name ?? 'RAG & LLM Orchestration'}.`,
    findings: [
      {
        area: 'Top Priority Skill',
        metric: topSkill?.priorityScore != null ? `${topSkill.priorityScore}` : '1198',
        detail: `${topSkill?.name ?? 'RAG & LLM Orchestration'} ranks highest by gap, growth, and employer count.`,
        source: `Skills matrix (${skillCount} skills)`,
        link: '/skills',
      },
      {
        area: 'Placement Rate',
        metric: placementPct,
        detail: `${placedCount} of ${outcomeCount} outcomes marked Placed.`,
        source: `Outcomes tracker (${outcomeCount} outcomes)`,
        link: '/outcomes',
      },
      {
        area: 'Median Months to Hire',
        metric: medianMonths,
        detail: 'Computed across Placed outcomes only.',
        source: `Outcomes tracker (${outcomeCount} outcomes)`,
        link: '/outcomes',
      },
      {
        area: 'Average Skill Match',
        metric: avgSkillMatch,
        detail: 'Weighted overlap across tracked graduate outcomes.',
        source: `Outcomes tracker (${outcomeCount} outcomes)`,
        link: '/outcomes',
      },
    ],
    recommendations: [
      `Prioritize curriculum requests covering ${topSkill?.name ?? 'RAG & LLM Orchestration'}.`,
      'Review User Confirmed requests against DOC-04 SLA timelines.',
      'Re-run coverage simulations in Skills before next term planning.',
      'Audit rejected requests before resubmitting revised proposals.',
    ],
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Aggregate metrics',
        source: 'Seed data',
        result: `${programs.length || 6} programs, ${skills.length || 12} skills, ${outcomes.length || 8} outcomes`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Build findings',
        source: 'Offline estimate',
        result: '4 findings, 4 recommendations',
        durationMs: 2,
      },
    ],
    generatedAt,
  };
}

export async function runSuggest(input: {
  title?: unknown;
  description?: unknown;
  programName?: unknown;
  skills?: unknown;
  priority?: unknown;
}): Promise<SuggestResponse> {
  const generatedAt = new Date().toISOString();
  const title = asString(input.title, 'Curriculum Alignment Request');
  const programName = asString(input.programName, 'Applied AI Engineering');
  const description = asString(input.description, 'Align coursework with employer demand.');
  const rawSkills = asArray<unknown>(input.skills).filter(
    (s): s is string => typeof s === 'string' && s.trim().length > 0
  );
  const targetSkills =
    rawSkills.length > 0
      ? rawSkills
      : ['RAG & LLM Orchestration', 'PyTorch & Evaluation'];
  const priority = asString(input.priority, 'High');

  const prompt = [
    'Return strict JSON only with keys: summary (string), recommendedChanges (string[]), targetSkills (string[]).',
    `Request title: ${title}`,
    `Program: ${programName}`,
    `Priority: ${priority}`,
    `Description: ${description}`,
    `Target skills: ${JSON.stringify(targetSkills)}`,
    'Provide 3-5 reviewable curriculum changes. Never approve the request.',
  ].join('\n');

  const isValid = (
    data: unknown
  ): data is Pick<SuggestResponse, 'summary' | 'recommendedChanges' | 'targetSkills'> => {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    return (
      isNonEmptyString(d.summary) &&
      isStringArray(d.recommendedChanges) &&
      d.recommendedChanges.length > 0 &&
      isStringArray(d.targetSkills) &&
      d.targetSkills.length > 0
    );
  };

  const liveResult = await callGeminiJson(prompt, isValid);
  if ('data' in liveResult) {
    return {
      summary: liveResult.data.summary,
      recommendedChanges: liveResult.data.recommendedChanges,
      targetSkills: liveResult.data.targetSkills,
      mode: 'live',
      trace: [
        {
          step: 'Read request',
          source: 'Request payload',
          result: `${programName}: ${title}`,
          durationMs: 1,
        },
        ...liveResult.trace,
        {
          step: 'Draft output',
          source: 'Proposal check',
          result: `${liveResult.data.recommendedChanges.length} changes ready`,
          durationMs: 1,
        },
      ],
      generatedAt,
    };
  }

  return {
    summary: `Proposed curriculum update for "${title}" in ${programName} covering ${targetSkills.join(', ')}.`,
    recommendedChanges: [
      `Add a 2-week lab module covering ${targetSkills[0]}.`,
      `Update assessment rubric for ${targetSkills.join(' and ')}.`,
      'Add an industry-mentor checkpoint before capstone submission.',
      'Document credit mapping per DOC-02 policy.',
    ],
    targetSkills,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Read request',
        source: 'Request payload',
        result: `${programName}: ${title}`,
        durationMs: 1,
      },
      ...liveResult.trace,
      {
        step: 'Draft output',
        source: 'Offline estimate',
        result: `4 changes targeting ${targetSkills.length} skill(s)`,
        durationMs: 2,
      },
    ],
    generatedAt,
  };
}
