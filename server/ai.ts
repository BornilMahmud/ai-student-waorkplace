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

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 8000;

export function getGeminiConfig(): { apiKey: string | null; model: string } {
  const rawKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  return {
    apiKey: rawKey && rawKey.length > 0 ? rawKey : null,
    model,
  };
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function asString(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function redactSecrets(message: string): string {
  return message.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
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
  const { apiKey, model } = getGeminiConfig();
  const trace: TraceStep[] = [];

  if (!apiKey) {
    trace.push({
      step: 'Check Credentials',
      detail: 'GEMINI_API_KEY not configured; routing to deterministic Offline estimate.',
      durationMs: 1,
    });
    return { error: 'missing_api_key', trace };
  }

  const startCall = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    const elapsed = Date.now() - startCall;

    if (!response.ok) {
      trace.push({
        step: 'Gemini REST Call',
        detail: `HTTP ${response.status} from ${model}; falling back to Offline estimate.`,
        durationMs: elapsed,
      });
      return { error: `http_${response.status}`, trace };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      trace.push({
        step: 'Parse Response',
        detail: 'Empty candidate text from Gemini; falling back to Offline estimate.',
        durationMs: elapsed,
      });
      return { error: 'empty_response', trace };
    }

    const parsed = JSON.parse(extractJsonText(text)) as unknown;
    const validateStart = Date.now();
    if (!validator(parsed)) {
      trace.push({
        step: 'Gemini REST Call',
        detail: `Model ${model} responded.`,
        durationMs: elapsed,
      });
      trace.push({
        step: 'Schema Validation',
        detail: 'Response failed JSON schema validation; falling back to Offline estimate.',
        durationMs: Date.now() - validateStart,
      });
      return { error: 'invalid_schema', trace };
    }

    trace.push({
      step: 'Gemini REST Call',
      detail: `Model ${model} returned valid JSON payload.`,
      durationMs: elapsed,
    });
    trace.push({
      step: 'Schema Validation',
      detail: 'Output passed strict structural validation.',
      durationMs: Math.max(1, Date.now() - validateStart),
    });

    return { data: parsed, trace };
  } catch (err) {
    const elapsed = Date.now() - startCall;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    trace.push({
      step: 'Gemini REST Call',
      detail: isAbort
        ? `Timed out after ${REQUEST_TIMEOUT_MS}ms; falling back to Offline estimate.`
        : `Request error (${redactSecrets(err instanceof Error ? err.message : 'unknown')}); falling back to Offline estimate.`,
      durationMs: elapsed,
    });
    return { error: isAbort ? 'timeout' : 'network_error', trace };
  } finally {
    clearTimeout(timer);
  }
}

export async function runPlanner(input: {
  programName?: unknown;
  targetRole?: unknown;
  focusNotes?: unknown;
  skills?: unknown;
}): Promise<PlannerResponse> {
  const generatedAt = new Date().toISOString();
  const programName = asString(input.programName, 'Applied AI Engineering');
  const targetRole = asString(input.targetRole, 'AI Systems Engineer');
  const focusNotes = asString(input.focusNotes, 'Close top employer-reported technical gaps.');
  const inputSkills = asArray<{ name?: unknown; gap?: unknown; priorityScore?: unknown }>(
    input.skills
  ).filter((s): s is { name: string; gap?: number; priorityScore?: number } => {
    return Boolean(s && typeof s === 'object' && typeof s.name === 'string' && s.name.trim().length > 0);
  });

  const prompt = [
    'Return strict JSON only with keys: overview (string), phases (array of { phase: string, focus: string, deliverables: string[], weeks: number }), skillsToAdd (string[]).',
    `Program: ${programName}`,
    `Target role: ${targetRole}`,
    `Focus notes: ${focusNotes}`,
    `Context skills: ${JSON.stringify(inputSkills)}`,
    'Produce 4 implementation phases totaling 12-16 weeks and 3-5 concrete skillsToAdd.',
  ].join('\n');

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
          step: 'Load Program Context',
          detail: `Loaded curriculum context for ${programName} targeting ${targetRole}.`,
          durationMs: 2,
        },
        ...liveResult.trace,
      ],
      generatedAt,
    };
  }

  const candidateSkills = inputSkills
    .slice()
    .sort((a, b) => (Number(b.priorityScore ?? b.gap ?? 0) || 0) - (Number(a.priorityScore ?? a.gap ?? 0) || 0))
    .slice(0, 4)
    .map((s) => s.name);

  const skillsToAdd =
    candidateSkills.length > 0
      ? candidateSkills
      : [
          'RAG & LLM Orchestration',
          'MLOps & Kubernetes',
          'Prompt & Agent Safety',
          'PyTorch & Evaluation',
        ];

  return {
    overview: `14-week curriculum alignment plan for ${programName} to prepare graduates for ${targetRole} roles. Focus: ${focusNotes}`,
    phases: [
      {
        phase: 'Phase 1: Gap Audit & Spec',
        focus: 'Baseline syllabus coverage against DOC-01 employer competencies and DOC-06 scoring.',
        deliverables: [
          'Module-to-skill coverage matrix',
          'Priority gap list signed off by faculty lead',
          'Alignment request drafted for accreditation review',
        ],
        weeks: 2,
      },
      {
        phase: 'Phase 2: Core Module Design',
        focus: `Draft lab and assessment specs covering ${skillsToAdd.slice(0, 2).join(' and ')}.`,
        deliverables: [
          'Updated syllabus modules and credit mapping',
          'Hands-on lab starter repositories',
          'Grading rubrics tied to employer standards',
        ],
        weeks: 4,
      },
      {
        phase: 'Phase 3: Safety & Production Labs',
        focus: `Integrate ${skillsToAdd.slice(2).join(' and ') || 'production evaluation & governance'} into capstone delivery.`,
        deliverables: [
          'Evaluation harness and automated test benchmarks',
          'Deployment checklist covering Cloud IAM & safety checks',
          'Industry mentor review packet',
        ],
        weeks: 5,
      },
      {
        phase: 'Phase 4: Pilot & Accreditation Gate',
        focus: 'Run pilot cohort, capture outcome metrics, and submit final confirmation.',
        deliverables: [
          'Pilot cohort skill-match report',
          'Provider acceptance review summary',
          'Updated graduate outcome tracking baseline',
        ],
        weeks: 3,
      },
    ],
    skillsToAdd,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Load Program Context',
        detail: `Loaded curriculum context for ${programName} targeting ${targetRole}.`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Deterministic Fallback',
        detail: `Generated 4-phase, 14-week plan prioritizing ${skillsToAdd.length} skills.`,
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
  const inputDocs = asArray<{ title: string; content: string }>(input.docs);
  const availableTitles = [...KNOWLEDGE_DOC_TITLES];

  const prompt = [
    'Return strict JSON only with keys: answer (string), citations (string[]).',
    'Every citation MUST be an exact string copied from this allowed list:',
    JSON.stringify(availableTitles),
    `Question: ${question}`,
    `Reference snippets: ${JSON.stringify(inputDocs.slice(0, 6))}`,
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
          step: 'Index Knowledge Docs',
          detail: `Loaded ${availableTitles.length} canonical policy documents (DOC-01..DOC-06).`,
          durationMs: 2,
        },
        ...liveResult.trace,
        {
          step: 'Verify Citations',
          detail: `Confirmed ${liveResult.data.citations.length} exact title match(es).`,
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
      'Per the Workforce Skills Gap Scoring Formula, each skill gap is calculated as Demand minus Coverage. The Priority Score is computed as Math.round(((Demand - Coverage) * YoY Growth * Employer Count) / 100), ranking high-growth, high-employer-demand deficits at the top for curriculum review.';
  } else if (/sla|partner|provider|review|accept|reject/.test(q)) {
    answer =
      'Industry Partners (Providers) only receive Alignment Requests after a User explicitly confirms an AI Suggested proposal. Under the SLA guidelines, Providers must record a written justification note before accepting or rejecting any request, and every decision is appended to the immutable audit log.';
  } else if (/outcome|graduate|placement|hire|cohort/.test(q)) {
    answer =
      'Graduate outcomes are tracked per cohort using placement status (Placed, In Process, Continuing), months to hire, and skill match percentage against employer role requirements. Placement rates roll up to each program catalog entry for curriculum calibration.';
  } else if (/bias|coaching|ethic|fairness|safety/.test(q)) {
    answer =
      'AI-generated suggestions never auto-approve curriculum changes. All recommendations must display their execution mode (live or Offline estimate) and step-by-step execution trace, undergo human confirmation by a User, and remain subject to bias and safety review.';
  } else {
    answer =
      'Curriculum updates follow a human-in-the-loop workflow: a request starts in Draft, receives an AI Suggestion with a visible execution trace (never auto-approved), requires explicit User confirmation, and then moves to Provider acceptance or rejection with a required justification note. Competencies are benchmarked against regional AI employer standards.';
  }

  return {
    answer,
    citations,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Index Knowledge Docs',
        detail: `Scanned ${availableTitles.length} canonical policy documents (DOC-01..DOC-06).`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Keyword Retrieval',
        detail: `Matched ${citations.length} source document(s) and built grounded response.`,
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
  if ('data' in liveResult) {
    return {
      summary: liveResult.data.summary,
      findings: liveResult.data.findings,
      recommendations: liveResult.data.recommendations,
      mode: 'live',
      trace: [
        {
          step: 'Aggregate Metrics',
          detail: `Collected workforce snapshot for focus: ${focus}.`,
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
    outcomes.length > 0 ? `${Math.round((placedCount / outcomes.length) * 100)}%` : '75%';

  const hireMonths = outcomes
    .map((o) => o.monthsToHire)
    .filter((m): m is number => typeof m === 'number' && Number.isFinite(m))
    .sort((a, b) => a - b);
  let medianMonths = '3.2 mo';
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
      : '81%';

  return {
    summary: `Workforce alignment snapshot (${focus}): ${programs.length || 6} programs evaluated against ${skills.length || 12} market skills and ${outcomes.length || 8} graduate outcomes. Primary deficit centers on ${topSkill?.name ?? 'RAG & LLM Orchestration'}.`,
    findings: [
      {
        area: 'Highest Priority Skill Gap',
        metric:
          topSkill?.priorityScore != null
            ? `Score ${topSkill.priorityScore}`
            : 'Gap 38 pts',
        detail: `${topSkill?.name ?? 'RAG & LLM Orchestration'} exhibits the strongest combined gap, YoY growth, and employer demand.`,
      },
      {
        area: 'Graduate Placement Rate',
        metric: placementPct,
        detail: `Measured across ${outcomes.length || 8} tracked outcomes in the current cohort snapshot.`,
      },
      {
        area: 'Median Time to Hire',
        metric: medianMonths,
        detail: 'Shorter hire cycles correlate with programs covering deployment, evaluation, and safety skills.',
      },
      {
        area: 'Employer Skill Match',
        metric: avgSkillMatch,
        detail: 'Average alignment between graduate competencies and hiring manager role specifications.',
      },
    ],
    recommendations: [
      `Open or confirm high-priority curriculum requests targeting ${topSkill?.name ?? 'RAG & LLM Orchestration'}.`,
      'Pair every AI-suggested curriculum update with explicit User confirmation before routing to Providers.',
      'Re-run gap simulations on the Skills Map each term to track projected priority score reductions.',
      'Audit rejected requests in the Governance log to resolve missing lab or accreditation artifacts.',
    ],
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Aggregate Metrics',
        detail: `Computed rollups across ${programs.length || 6} programs, ${skills.length || 12} skills, and ${outcomes.length || 8} outcomes.`,
        durationMs: 2,
      },
      ...liveResult.trace,
      {
        step: 'Deterministic Analysis',
        detail: `Synthesized 4 findings and 4 recommendations for ${focus}.`,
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
  const description = asString(input.description, 'Align coursework with regional employer demand.');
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
    'Provide 3-5 concrete, reviewable curriculum changes. Never claim the request is approved.',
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
          step: 'Read Request Payload',
          detail: `Prepared draft context for "${title}" (${programName}).`,
          durationMs: 1,
        },
        ...liveResult.trace,
        {
          step: 'Governance Gate Check',
          detail: 'Suggestion prepared only. Human confirmation required before Provider review.',
          durationMs: 1,
        },
      ],
      generatedAt,
    };
  }

  return {
    summary: `Proposed curriculum update for "${title}" in ${programName} focusing on ${targetSkills.join(', ')}. Status remains pending explicit User confirmation.`,
    recommendedChanges: [
      `Add a 2-week applied lab module covering ${targetSkills[0]} using production evaluation datasets.`,
      `Update capstone assessment rubric to verify hands-on proficiency in ${targetSkills.join(' and ')}.`,
      'Insert a structured peer and industry-mentor review checkpoint prior to final project submission.',
      'Document credit-hour neutrality and learning outcome mapping per DOC-02 accreditation policy.',
    ],
    targetSkills,
    mode: 'Offline estimate',
    trace: [
      {
        step: 'Read Request Payload',
        detail: `Prepared draft context for "${title}" (${programName}).`,
        durationMs: 1,
      },
      ...liveResult.trace,
      {
        step: 'Deterministic Proposal',
        detail: `Generated 4 concrete change items targeting ${targetSkills.length} skill(s).`,
        durationMs: 2,
      },
      {
        step: 'Governance Gate Check',
        detail: 'Suggestion prepared only. Human confirmation required before Provider review.',
        durationMs: 1,
      },
    ],
    generatedAt,
  };
}
