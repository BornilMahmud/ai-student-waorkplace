import type {
  AiSuggestion,
  AlignmentRequest,
  AssistantResponse,
  AuditEntry,
  ChatMessage,
  GraduateOutcome,
  KnowledgeDoc,
  Program,
  RequestComment,
  RequestStatus,
  Role,
  SavedPlan,
  Skill,
} from '../types';
import {
  SEED_AUDIT_LOG,
  SEED_KNOWLEDGE_DOCS,
  SEED_OUTCOMES,
  SEED_PROGRAMS,
  SEED_REQUESTS,
  SEED_SKILLS,
} from './seed';

const STORAGE_KEYS = {
  role: 'zlt_role',
  requests: 'zlt_requests',
  audit: 'zlt_audit',
  outcomes: 'zlt_outcomes',
  plans: 'zlt_plans',
  chat: 'zlt_chat',
} as const;

const VALID_ROLES: Role[] = ['User', 'Provider', 'Admin'];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readArray<T>(key: string, fallback: T[]): T[] {
  if (!hasStorage()) return clone(fallback);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return clone(fallback);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return clone(fallback);
    }
    return parsed as T[];
  } catch {
    window.localStorage.setItem(key, JSON.stringify(fallback));
    return clone(fallback);
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!hasStorage()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function notifyChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('zlt-data-change'));
  }
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nextRequestId(existing: AlignmentRequest[]): string {
  let maxNum = 100;
  for (const r of existing) {
    const match = r.id.match(/^REQ-(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `REQ-${maxNum + 1}`;
}

export function getRole(): Role {
  if (!hasStorage()) return 'User';
  const stored = window.localStorage.getItem(STORAGE_KEYS.role);
  if (stored && VALID_ROLES.includes(stored as Role)) {
    return stored as Role;
  }
  window.localStorage.setItem(STORAGE_KEYS.role, 'User');
  return 'User';
}

export function setRole(role: Role): void {
  const prev = getRole();
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`Invalid role: ${String(role)}`);
  }
  if (hasStorage()) {
    window.localStorage.setItem(STORAGE_KEYS.role, role);
  }
  if (prev !== role) {
    logAudit({
      actor: role,
      role,
      action: 'ROLE_CHANGED',
      entityType: 'Role',
      entityId: role,
      summary: `Switched active role from ${prev} to ${role}`,
    });
  } else {
    notifyChange();
  }
}

export function getPrograms(): Program[] {
  return clone(SEED_PROGRAMS);
}

export function getSkills(): Skill[] {
  return clone(SEED_SKILLS);
}

export function getKnowledgeDocs(): KnowledgeDoc[] {
  return clone(SEED_KNOWLEDGE_DOCS);
}

export function getOutcomes(): GraduateOutcome[] {
  return readArray<GraduateOutcome>(STORAGE_KEYS.outcomes, SEED_OUTCOMES);
}

export function addOutcome(input: Omit<GraduateOutcome, 'id'>): GraduateOutcome {
  const role = getRole();
  if (role !== 'Admin') {
    throw new Error('Only the Admin role can add graduate outcomes.');
  }
  const outcomes = getOutcomes();
  const created: GraduateOutcome = {
    ...input,
    id: nextId('out'),
  };
  writeJson(STORAGE_KEYS.outcomes, [created, ...outcomes]);
  logAudit({
    actor: 'Admin',
    role: 'Admin',
    action: 'OUTCOME_ADDED',
    entityType: 'Outcome',
    entityId: created.id,
    summary: `Added outcome for ${created.programName} (${created.cohort}, ${created.status})`,
  });
  return created;
}

export function updateOutcome(
  id: string,
  patch: Partial<Omit<GraduateOutcome, 'id'>>
): GraduateOutcome {
  const role = getRole();
  if (role !== 'Admin') {
    throw new Error('Only the Admin role can update graduate outcomes.');
  }
  const outcomes = getOutcomes();
  const idx = outcomes.findIndex((o) => o.id === id);
  if (idx === -1) {
    throw new Error(`Outcome not found: ${id}`);
  }
  const updated: GraduateOutcome = {
    ...outcomes[idx],
    ...patch,
    id,
  };
  outcomes[idx] = updated;
  writeJson(STORAGE_KEYS.outcomes, outcomes);
  logAudit({
    actor: 'Admin',
    role: 'Admin',
    action: 'OUTCOME_UPDATED',
    entityType: 'Outcome',
    entityId: id,
    summary: `Updated outcome ${id} (${updated.status})`,
  });
  return updated;
}

export function getSavedPlans(): SavedPlan[] {
  const plans = readArray<SavedPlan>(STORAGE_KEYS.plans, []);
  return [...plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function savePlan(input: Omit<SavedPlan, 'id' | 'createdAt'>): SavedPlan {
  const role = getRole();
  const plans = getSavedPlans();
  const created: SavedPlan = {
    ...clone(input),
    id: nextId('plan'),
    createdAt: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.plans, [created, ...plans]);
  logAudit({
    actor: role,
    role,
    action: 'PLAN_SAVED',
    entityType: 'Plan',
    entityId: created.id,
    summary: `Saved plan for ${created.programName}${created.targetSkill ? ` (${created.targetSkill})` : ''}`,
  });
  return created;
}

export function deleteSavedPlan(id: string): void {
  const role = getRole();
  const plans = getSavedPlans();
  const target = plans.find((p) => p.id === id);
  if (!target) return;
  const remaining = plans.filter((p) => p.id !== id);
  writeJson(STORAGE_KEYS.plans, remaining);
  logAudit({
    actor: role,
    role,
    action: 'PLAN_DELETED',
    entityType: 'Plan',
    entityId: id,
    summary: `Deleted saved plan for ${target.programName}`,
  });
}

export function getChatHistory(): ChatMessage[] {
  return readArray<ChatMessage>(STORAGE_KEYS.chat, []);
}

export function appendChatMessage(
  question: string,
  response: AssistantResponse
): ChatMessage {
  const role = getRole();
  const history = getChatHistory();
  const msg: ChatMessage = {
    id: nextId('chat'),
    timestamp: new Date().toISOString(),
    question: question.trim(),
    response: clone(response),
  };
  writeJson(STORAGE_KEYS.chat, [...history, msg]);
  logAudit({
    actor: role,
    role,
    action: 'ASSISTANT_ASKED',
    entityType: 'AI',
    entityId: msg.id,
    summary: `Asked assistant (${response.mode}): ${msg.question.slice(0, 80)}`,
  });
  return msg;
}

export function clearChatHistory(): void {
  const role = getRole();
  writeJson(STORAGE_KEYS.chat, []);
  logAudit({
    actor: role,
    role,
    action: 'CHAT_CLEARED',
    entityType: 'AI',
    entityId: 'assistant',
    summary: 'Cleared assistant conversation history',
  });
}

export function getRequests(): AlignmentRequest[] {
  return readArray<AlignmentRequest>(STORAGE_KEYS.requests, SEED_REQUESTS);
}

export function getRequestById(id: string): AlignmentRequest | undefined {
  return getRequests().find((r) => r.id === id);
}

export function getAuditLog(): AuditEntry[] {
  const entries = readArray<AuditEntry>(STORAGE_KEYS.audit, SEED_AUDIT_LOG);
  return [...entries].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function logAudit(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
  const existing = readArray<AuditEntry>(STORAGE_KEYS.audit, SEED_AUDIT_LOG);
  const fullEntry: AuditEntry = {
    ...entry,
    id: nextId('aud'),
    timestamp: new Date().toISOString(),
  };
  const updated = [fullEntry, ...existing];
  writeJson(STORAGE_KEYS.audit, updated);
  notifyChange();
  return fullEntry;
}

export function createRequest(input: {
  title: string;
  programId: string;
  skillIds: string[];
  priority: 'High' | 'Medium' | 'Low';
  description: string;
  dueDate?: string;
}): AlignmentRequest {
  const role = getRole();
  const requests = getRequests();
  const now = new Date().toISOString();
  const id = nextRequestId(requests);
  const title = input.title.trim();
  const description = input.description.trim();

  if (!title) {
    throw new Error('Request title is required.');
  }

  const created: AlignmentRequest = {
    id,
    title,
    programId: input.programId,
    skillIds: [...input.skillIds],
    status: 'Draft',
    priority: input.priority,
    createdBy: `Active ${role}`,
    createdAt: now,
    updatedAt: now,
    description,
    ...(input.dueDate ? { dueDate: input.dueDate } : {}),
    comments: [],
    timeline: [
      {
        id: nextId('ev'),
        timestamp: now,
        actor: role,
        role,
        status: 'Draft',
        note: 'Created new alignment request.',
      },
    ],
  };

  writeJson(STORAGE_KEYS.requests, [created, ...requests]);
  logAudit({
    actor: role,
    role,
    action: 'REQUEST_CREATED',
    entityType: 'Request',
    entityId: id,
    summary: `Created alignment request: ${title}`,
  });
  return created;
}

export function attachAiSuggestion(
  id: string,
  suggestion: AiSuggestion
): AlignmentRequest {
  const role = getRole();
  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }

  const now = new Date().toISOString();
  const current = requests[idx];
  if (current.status !== 'Draft' && current.status !== 'AI Suggested') {
    throw new Error(
      `Cannot attach AI suggestion when request status is ${current.status}. Only Draft or AI Suggested requests may be updated.`
    );
  }
  const updated: AlignmentRequest = {
    ...current,
    status: 'AI Suggested',
    aiSuggestion: clone(suggestion),
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'AI Suggestion Engine',
        role,
        status: 'AI Suggested',
        note: `Attached ${suggestion.mode} suggestion.`,
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'AI Suggestion Engine',
    role,
    action: 'AI_SUGGESTION_ATTACHED',
    entityType: 'AI',
    entityId: id,
    summary: `Attached ${suggestion.mode} suggestion to ${id}`,
  });
  return updated;
}

export function updateAiSuggestion(
  id: string,
  summary: string,
  recommendedChanges: string[]
): AlignmentRequest {
  const role = getRole();
  if (role !== 'User') {
    throw new Error('Only the User role can edit an AI suggestion.');
  }
  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }
  const current = requests[idx];
  if (current.status !== 'Draft' && current.status !== 'AI Suggested') {
    throw new Error(
      `Cannot edit AI suggestion when request status is ${current.status}. Only Draft or AI Suggested requests may be edited.`
    );
  }
  const trimmedSummary = summary.trim();
  const cleanedChanges = recommendedChanges.map((c) => c.trim()).filter(Boolean);
  if (!trimmedSummary) {
    throw new Error('Suggestion summary cannot be empty.');
  }

  const now = new Date().toISOString();
  const nextSuggestion: AiSuggestion = current.aiSuggestion
    ? {
        ...current.aiSuggestion,
        summary: trimmedSummary,
        recommendedChanges: cleanedChanges,
      }
    : {
        summary: trimmedSummary,
        recommendedChanges: cleanedChanges,
        targetSkills: [],
        mode: 'Offline estimate',
        trace: [],
        generatedAt: now,
      };

  const updated: AlignmentRequest = {
    ...current,
    aiSuggestion: nextSuggestion,
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'User',
        role: 'User',
        status: current.status,
        note: 'Edited AI suggestion text before confirmation.',
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'User',
    role: 'User',
    action: 'AI_SUGGESTION_EDITED',
    entityType: 'AI',
    entityId: id,
    summary: `Edited AI suggestion on ${id} (${cleanedChanges.length} change items)`,
  });
  return updated;
}

export function addRequestComment(id: string, text: string): AlignmentRequest {
  const role = getRole();
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Comment text cannot be empty.');
  }
  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }
  const current = requests[idx];
  const now = new Date().toISOString();
  const comment: RequestComment = {
    id: nextId('cmt'),
    timestamp: now,
    author: role,
    role,
    text: trimmed,
  };
  const updated: AlignmentRequest = {
    ...current,
    comments: [...(current.comments ?? []), comment],
    updatedAt: now,
  };
  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: role,
    role,
    action: 'COMMENT_ADDED',
    entityType: 'Request',
    entityId: id,
    summary: `Added comment on ${id}: ${trimmed.slice(0, 80)}`,
  });
  return updated;
}

export function confirmRequest(id: string, note?: string): AlignmentRequest {
  const role = getRole();
  if (role !== 'User') {
    throw new Error('Only the User role can confirm an AI-suggested request.');
  }

  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }

  const current = requests[idx];
  if (current.status !== 'AI Suggested') {
    throw new Error('Request must be in AI Suggested status before User confirmation.');
  }

  const now = new Date().toISOString();
  const trimmedNote = note?.trim() || 'User explicitly confirmed AI suggestion.';
  const updated: AlignmentRequest = {
    ...current,
    status: 'User Confirmed',
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'User',
        role: 'User',
        status: 'User Confirmed',
        note: trimmedNote,
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'User',
    role: 'User',
    action: 'REQUEST_CONFIRMED',
    entityType: 'Request',
    entityId: id,
    summary: `Confirmed ${id}: ${trimmedNote}`,
  });
  return updated;
}

export function providerDecision(
  id: string,
  decision: 'Provider Accepted' | 'Provider Rejected',
  note: string
): AlignmentRequest {
  const role = getRole();
  if (role !== 'Provider') {
    throw new Error('Only the Provider role can accept or reject a confirmed request.');
  }

  const trimmedNote = note.trim();
  if (!trimmedNote) {
    throw new Error('A non-empty rationale note is required for provider decisions.');
  }

  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }

  const current = requests[idx];
  if (current.status !== 'User Confirmed') {
    throw new Error('Request must be User Confirmed before Provider decision.');
  }

  const now = new Date().toISOString();
  const updated: AlignmentRequest = {
    ...current,
    status: decision,
    providerNote: trimmedNote,
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'Provider',
        role: 'Provider',
        status: decision,
        note: trimmedNote,
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'Provider',
    role: 'Provider',
    action: decision === 'Provider Accepted' ? 'PROVIDER_ACCEPTED' : 'PROVIDER_REJECTED',
    entityType: 'Request',
    entityId: id,
    summary: `${decision} ${id}: ${trimmedNote}`,
  });
  return updated;
}

export function adminCompleteRequest(id: string, note?: string): AlignmentRequest {
  const role = getRole();
  if (role !== 'Admin') {
    throw new Error('Only Admin can complete an accepted request.');
  }

  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }

  const current = requests[idx];
  if (current.status !== 'Provider Accepted') {
    throw new Error('Request must be Provider Accepted before completion.');
  }

  const now = new Date().toISOString();
  const trimmedNote = note?.trim() || 'Marked Completed.';
  const updated: AlignmentRequest = {
    ...current,
    status: 'Completed',
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'Admin',
        role: 'Admin',
        status: 'Completed',
        note: trimmedNote,
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'Admin',
    role: 'Admin',
    action: 'REQUEST_COMPLETED',
    entityType: 'Request',
    entityId: id,
    summary: `Completed ${id}: ${trimmedNote}`,
  });
  return updated;
}

export function adminOverrideStatus(
  id: string,
  nextStatus: RequestStatus,
  note: string
): AlignmentRequest {
  const role = getRole();
  if (role !== 'Admin') {
    throw new Error('Only Admin can override request status.');
  }

  const trimmedNote = note.trim();
  if (!trimmedNote) {
    throw new Error('Reason is required.');
  }

  const requests = getRequests();
  const idx = requests.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error(`Request not found: ${id}`);
  }

  const current = requests[idx];
  const now = new Date().toISOString();
  const updated: AlignmentRequest = {
    ...current,
    status: nextStatus,
    updatedAt: now,
    timeline: [
      ...current.timeline,
      {
        id: nextId('ev'),
        timestamp: now,
        actor: 'Admin',
        role: 'Admin',
        status: nextStatus,
        note: trimmedNote,
      },
    ],
  };

  requests[idx] = updated;
  writeJson(STORAGE_KEYS.requests, requests);
  logAudit({
    actor: 'Admin',
    role: 'Admin',
    action: 'STATUS_OVERRIDE',
    entityType: 'Request',
    entityId: id,
    summary: `Overrode ${id} from ${current.status} to ${nextStatus}: ${trimmedNote}`,
  });
  return updated;
}

export function exportAllData(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      role: getRole(),
      programs: getPrograms(),
      skills: getSkills(),
      knowledgeDocs: getKnowledgeDocs(),
      outcomes: getOutcomes(),
      requests: getRequests(),
      savedPlans: getSavedPlans(),
      chatHistory: getChatHistory(),
      auditLog: getAuditLog(),
    },
    null,
    2
  );
}

export function resetSeedData(): void {
  if (hasStorage()) {
    window.localStorage.setItem(STORAGE_KEYS.role, 'User');
    window.localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(SEED_REQUESTS));
    window.localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(SEED_AUDIT_LOG));
    window.localStorage.setItem(STORAGE_KEYS.outcomes, JSON.stringify(SEED_OUTCOMES));
    window.localStorage.setItem(STORAGE_KEYS.plans, JSON.stringify([]));
    window.localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify([]));
  }
  logAudit({
    actor: 'System',
    role: 'Admin',
    action: 'SEED_RESET',
    entityType: 'System',
    entityId: 'localStorage',
    summary: 'Reset localStorage state to initial seed dataset',
  });
}

export function getStorageStats(): {
  keys: number;
  approxBytes: number;
  requestCount: number;
  auditCount: number;
} {
  let keys = 0;
  let approxBytes = 0;
  if (hasStorage()) {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i) ?? '';
      if (!k.startsWith('zlt_')) continue;
      const v = window.localStorage.getItem(k) ?? '';
      keys += 1;
      approxBytes += (k.length + v.length) * 2;
    }
  }
  const requestCount = getRequests().length;
  const auditCount = getAuditLog().length;
  return { keys, approxBytes, requestCount, auditCount };
}
