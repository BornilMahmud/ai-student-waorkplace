export type Role = 'User' | 'Provider' | 'Admin';

export type RequestStatus =
  | 'Draft'
  | 'AI Suggested'
  | 'User Confirmed'
  | 'Provider Accepted'
  | 'Provider Rejected'
  | 'Completed'
  | 'Cancelled';

export type AiMode = 'live' | 'Offline estimate';

export interface TraceStep {
  step: string;
  source: string;
  result: string;
  durationMs: number;
}

export interface Program {
  id: string;
  code: string;
  name: string;
  department: string;
  credits: number;
  enrolled: number;
  coveredSkillIds: string[];
  avgPlacementRate: number;
  archived?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  demand: number;
  coverage: number;
  gap: number;
  yoyGrowth: number;
  employerCount: number;
  priorityScore: number;
  archived?: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: Role;
  status: RequestStatus;
  note: string;
}

export interface AiSuggestion {
  summary: string;
  recommendedChanges: string[];
  targetSkills: string[];
  mode: AiMode;
  trace: TraceStep[];
  generatedAt: string;
}

export interface RequestComment {
  id: string;
  timestamp: string;
  author: string;
  role: Role;
  text: string;
}

export interface AlignmentRequest {
  id: string;
  title: string;
  programId: string;
  skillIds: string[];
  status: RequestStatus;
  priority: 'High' | 'Medium' | 'Low';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  dueDate?: string;
  comments?: RequestComment[];
  providerNote?: string;
  aiSuggestion?: AiSuggestion;
  timeline: TimelineEvent[];
}

export interface GraduateOutcome {
  id: string;
  cohort: string;
  programId: string;
  programName: string;
  employer: string;
  role: string;
  status: 'Placed' | 'In Process' | 'Continuing';
  monthsToHire: number | null;
  skillMatchPct: number;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  content: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: Role;
  action: string;
  entityType: 'Request' | 'Role' | 'System' | 'AI' | 'Outcome' | 'Plan' | 'Program' | 'Skill' | 'Settings' | 'Notification';
  entityId: string;
  summary: string;
}

export interface PlannerResponse {
  overview: string;
  phases: {
    phase: string;
    focus: string;
    deliverables: string[];
    weeks: number;
  }[];
  skillsToAdd: string[];
  mode: AiMode;
  trace: TraceStep[];
  generatedAt: string;
}

export interface AssistantResponse {
  answer: string;
  citations: string[];
  mode: AiMode;
  trace: TraceStep[];
  generatedAt: string;
}

export interface InsightsResponse {
  summary: string;
  findings: {
    area: string;
    metric: string;
    detail: string;
    source?: string;
    link?: string;
  }[];
  recommendations: string[];
  mode: AiMode;
  trace: TraceStep[];
  generatedAt: string;
}

export interface SavedPlan {
  id: string;
  createdAt: string;
  programId: string;
  programName: string;
  targetSkill: string;
  weeklyHours: number;
  mode: AiMode;
  plan: PlannerResponse;
}

export interface ChatMessage {
  id: string;
  timestamp: string;
  question: string;
  response: AssistantResponse;
}

export interface SuggestResponse {
  summary: string;
  recommendedChanges: string[];
  targetSkills: string[];
  mode: AiMode;
  trace: TraceStep[];
  generatedAt: string;
}

export interface HealthResponse {
  ok: boolean;
  aiMode: 'live' | 'offline';
  model: string;
  models?: string[];
  timestamp: string;
}

export interface UserSettings {
  displayName: string;
  defaultRole: Role;
}

export interface AppNotification {
  id: string;
  timestamp: string;
  role: Role;
  title: string;
  summary: string;
  link: string;
  read: boolean;
}
