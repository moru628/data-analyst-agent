import type {
  KnowledgeDocumentsResponse,
} from "../types/knowledge";
import type { KnowledgeDocument } from "../types/knowledge";

export async function fetchKnowledgeDocuments() {
  const response = await fetch(
    "http://localhost:3000/api/knowledge/documents"
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch knowledge documents: ${response.status}`
    );
  }

  const data: KnowledgeDocumentsResponse =
    await response.json();

  return data.documents;
}

export async function uploadKnowledgeDocument(
  file: File,
): Promise<KnowledgeDocument> {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    "http://localhost:3000/api/knowledge/documents",
    {
      method: "POST",
      body: formData,
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Upload failed");
  }

  return data.document;
}

export async function reindexKnowledgeDocument(id: string) {
  const response = await fetch(
    `http://localhost:3000/api/knowledge/documents/${id}/reindex`,
    {
      method: "POST",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Reindex failed");
  }

  return data;
}

export async function deleteKnowledgeDocument(id: string) {
  const response = await fetch(
    `http://localhost:3000/api/knowledge/documents/${id}`,
    {
      method: "DELETE",
    },
  );

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Delete failed");
  }
}