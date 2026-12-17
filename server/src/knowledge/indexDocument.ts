
import { getKnowledgeDocumentById,updateKnowledgeDocumentStatus } from "../database/knowledgeDouments.js";

import { parseDocument } from "./parseDocument.js";
import { chunkDocuments } from "../rag/chunkDocuments.js";
import { embedDocuments } from "../rag/embed.js";
import {
  addDocuments,
  deleteDocumentVectors,
} from "../rag/vectorStore.js";
import { resolveStoragePath } from "./upload.js";

// 避免同一进程内对同一文档重复索引
const indexingDocuments = new Set<string>();

export async function indexKnowledgeDocument(
  documentId: string,
): Promise<void> {
  if (indexingDocuments.has(documentId)) {
    throw new Error("Document is already being indexed");
  }

  indexingDocuments.add(documentId);

  try {
    const document = await getKnowledgeDocumentById(documentId);

    if (!document) {
      throw new Error("Knowledge document not found");
    }

    // 1. 开始索引
    await updateKnowledgeDocumentStatus(
      documentId,
      "processing",
    );

    console.log(`开始索引：${document.filename}`);

    // 2. 解析文件
    const parsedDocuments = await parseDocument({
      documentId: document.id,
      filename: document.filename,
      storagePath: resolveStoragePath(document.storage_path),
    });

    // 3. Chunk 分割
    const chunks = await chunkDocuments(parsedDocuments);

    if (chunks.length === 0) {
      throw new Error("No readable text found in document");
    }

    console.log(`Chunk 数量：${chunks.length}`);

    // 4. Embedding
    const embeddedChunks = await embedDocuments(chunks);

    // 5. 清除当前文档旧向量
    // 适用于已具备 documentId metadata 的新文档
    await deleteDocumentVectors(documentId); //避免同一个文档重新索引时，ChromaDB中保留旧的向量，导致重复或过期的检索结果

    // 6. 写入 ChromaDB
    await addDocuments(embeddedChunks);

    // 7. 更新 PostgreSQL 状态
    await updateKnowledgeDocumentStatus(
      documentId,
      "indexed",
      embeddedChunks.length,
    );

    console.log(
      `索引成功：${document.filename}，${embeddedChunks.length} chunks`,
    );
  } catch (error) {
    console.error(`文档索引失败：${documentId}`, error);

    // 避免失败时留下部分新向量
    try {
      await deleteDocumentVectors(documentId);
    } catch (cleanupError) {
      console.error("清理失败的索引数据：", cleanupError);
    }

    const message =
      error instanceof Error
        ? error.message
        : "Unknown indexing error";

    await updateKnowledgeDocumentStatus(
      documentId,
      "failed",
      0,
      message,
    );

    throw error;
  } finally {
    indexingDocuments.delete(documentId);
  }
}
