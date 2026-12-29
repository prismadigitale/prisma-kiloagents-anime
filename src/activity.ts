import type { AgentDetail, OfficeState } from "./protocol"

/** What a character is doing, derived from the Kilo snapshot (richer than the legacy OfficeState). */
export type Activity =
  | "idle"
  | "wandering"
  | "coffee"
  | "reading"
  | "phone"
  | "coding"
  | "terminal"
  | "designing"
  | "searching"
  | "browsing"
  | "thinking"
  | "writing"
  | "meeting"
  | "talking"
  | "listening"
  | "asking"
  | "waiting"
  | "celebrating"
  | "error"
  | "retrying"
  | "syncing"
  | "sleeping"

export const ACTIVITIES: readonly Activity[] = [
  "idle",
  "wandering",
  "coffee",
  "reading",
  "phone",
  "coding",
  "terminal",
  "designing",
  "searching",
  "browsing",
  "thinking",
  "writing",
  "meeting",
  "talking",
  "listening",
  "asking",
  "waiting",
  "celebrating",
  "error",
  "retrying",
  "syncing",
  "sleeping",
]

// Tool → activity table (mapping.ts section 7 of the development plan).
const TOOL_ACTIVITY: Record<string, Activity> = {
  edit: "coding",
  write: "coding",
  patch: "coding",
  apply_patch: "coding",
  multiedit: "coding",
  todowrite: "coding",
  notebook_edit: "coding",
  read: "reading",
  view: "reading",
  todoread: "reading",
  grep: "searching",
  glob: "searching",
  list: "searching",
  ls: "searching",
  codesearch: "searching",
  codebase_search: "searching",
  semantic_search: "searching",
  lsp: "searching",
  webfetch: "browsing",
  websearch: "browsing",
  bash: "terminal",
  shell: "terminal",
  terminal: "terminal",
  task: "meeting",
  agent: "meeting",
  batch: "meeting",
  ask_teammate: "talking",
  question: "asking",
}

/** Maps a Kilo tool name (including MCP tools) to an activity. */
export function toolActivity(tool: string): Activity {
  const name = String(tool || "").toLowerCase()
  if (name in TOOL_ACTIVITY) return TOOL_ACTIVITY[name]
  if (name.startsWith("lsp")) return "searching"
  if (/(web[_-]?fetch|web[_-]?search|browse|browser|scrape|crawl|http|url)/.test(name)) return "browsing"
  if (/(search|find|query|lookup|glob|grep|list)/.test(name)) return "searching"
  if (/(design|mockup|wireframe|sketch|diagram|draw|figma|canvas)/.test(name)) return "designing"
  if (/(write|edit|create|update|patch|insert|replace|delete|rename|commit|apply)/.test(name)) return "coding"
  if (/(bash|shell|terminal|exec|command|run)/.test(name)) return "terminal"
  if (/(task|agent|delegate|meeting)/.test(name)) return "meeting"
  if (/(read|view|inspect|describe|get)/.test(name)) return "reading"
  if (/(talk|chat|message|ask)/.test(name)) return "talking"
  return "coding"
}

export interface ActivityInput {
  state: OfficeState
  detail: AgentDetail
  waiting?: { kind: "permission" | "question"; label?: string }
  /** True when the character is part of an active meeting (a running conversation tree). */
  inMeeting?: boolean
}

// Priority: error > syncing/retry > waiting/ask > meeting > active tool > thinking > idle.
export function activityFor(input: ActivityInput): Activity {
  const { state, detail, waiting } = input
  if (state === "error" || detail.kind === "error") return "error"
  if (detail.kind === "retry") return "retrying"
  if (detail.kind === "compaction" || detail.kind === "offline" || state === "syncing") return "syncing"
  if (waiting) return waiting.kind === "question" ? "asking" : "waiting"
  if (detail.kind === "waiting") return detail.hint === "question" ? "asking" : "waiting"
  if (input.inMeeting) return "meeting"
  if (detail.kind === "tool") return toolActivity(detail.tool || "")
  if (detail.kind === "thinking") return "thinking"
  if (state === "idle") return "idle"
  if (state === "writing") return "writing"
  if (state === "researching") return "searching"
  if (state === "executing") return "terminal"
  return "idle"
}
