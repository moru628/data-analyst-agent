export interface KnowledgeDocument {
  id: string;
  filename: string;
  file_type: string;
  file_size: string;
  storage_path: string;
  status: "pending" | "processing" | "indexed" | "failed";
  chunk_count: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeDocumentsResponse {
  documents: KnowledgeDocument[];
}
