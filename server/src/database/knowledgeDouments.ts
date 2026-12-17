import { db } from "./db.js";

// PostgreSQL 中的一条知识库文档记录
export interface KnowledgeDocument {
  id: string;
  filename: string;
  file_type: string;
  file_size: string;
  storage_path: string;
  status: "pending" | "processing" | "indexed" | "failed";
  chunk_count: number;
  error_message: string | null;
  created_at: Date;
  updated_at: Date;
}

// 获取知识库文档列表
export async function getKnowledgeDocuments(): Promise<
  KnowledgeDocument[]
> {
  const result = await db.query<KnowledgeDocument>(
    `SELECT
       id,
       filename,
       file_type,
       file_size,
       storage_path,
       status,
       chunk_count,
       error_message,
       created_at,
       updated_at
     FROM knowledge_documents
     ORDER BY created_at DESC`
  );

  return result.rows;
}


export async function createKnowledgeDocument(data: {
  filename: string;
  fileType: string;
  fileSize: number;
  storagePath: string;
  chunkCount: number;
}): Promise<KnowledgeDocument> {
  const result = await db.query<KnowledgeDocument>(
    `INSERT INTO knowledge_documents (
       filename,
       file_type,
       file_size,
       storage_path,
       status,
       chunk_count
     )
     VALUES ($1, $2, $3, $4, 'indexed', $5)
     RETURNING *`,
    [
      data.filename,
      data.fileType,
      data.fileSize,
      data.storagePath,
      data.chunkCount,
    ],
  );

  return result.rows[0];
}


export async function createUploadedKnowledgeDocument(data: {
  filename: string;
  fileType: string;
  fileSize: number;
  storagePath: string;
}): Promise<KnowledgeDocument> {
  const result = await db.query<KnowledgeDocument>(
    `INSERT INTO knowledge_documents (
       filename,
       file_type,
       file_size,
       storage_path,
       status,
       chunk_count
     )
     VALUES ($1, $2, $3, $4, 'pending', 0)
     RETURNING *`,
    [
      data.filename,
      data.fileType,
      data.fileSize,
      data.storagePath,
    ],
  );

  return result.rows[0];
}


export async function getKnowledgeDocumentById(
  id: string,
): Promise<KnowledgeDocument | null> {
  const result = await db.query<KnowledgeDocument>(
    `SELECT *
     FROM knowledge_documents
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function updateKnowledgeDocumentStatus(
  id: string,
  status: KnowledgeDocument["status"],
  chunkCount = 0,
  errorMessage: string | null = null,
): Promise<void> {
  await db.query(
    `UPDATE knowledge_documents
     SET status = $2,
         chunk_count = $3,
         error_message = $4,
         updated_at = NOW()
     WHERE id = $1`,
    [id, status, chunkCount, errorMessage],
  );
}
//await updateKnowledgeDocumentStatus(id, "processing");
//await updateKnowledgeDocumentStatus(id, "indexed", 12);
//await updateKnowledgeDocumentStatus(id,"failed",0,"Embedding API request failed");


export async function deleteKnowledgeDocumentRecord(
  id: string,
): Promise<void> {
  await db.query(
    `DELETE FROM knowledge_documents WHERE id = $1`,
    [id],
  );
}

