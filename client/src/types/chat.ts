import type { ChartData } from "./chart";

export interface Message {
  role: "user" | "assistant";
  content: string;
  chart?:ChartData;
  chartLoading?:boolean;
  status?: AgentStatus;
  sources?:KnowledgeSource[]
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export type AgentStage =
  | "thinking"
  | "tool_calling"
  | "analyzing"
  | "completed"
  | "failed";

export interface AgentStatus {
  stage: AgentStage;
  message: string;
  toolName?: string;
}

export interface KnowledgeSource {
  source: string;
  chunkIndex: number;
  content: string;
  documentId?: string;
  pageNumber?: number;
}