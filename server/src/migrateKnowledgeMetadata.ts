
import "dotenv/config";

import { db } from "./database/db.js";
import { getKnowledgeCollection } from "./rag/vectorStore.js";

interface LegacyDocument {
  id: string;
  filename: string;
}

async function main() {
  const collection = await getKnowledgeCollection();

  const result = await db.query<LegacyDocument>(
    `SELECT id, filename
     FROM knowledge_documents
     WHERE status = 'indexed'
     ORDER BY created_at ASC`,
  );

  for (const document of result.rows) {
    const existing = await collection.get({
      where: {
        source: document.filename,
      },
      include: ["metadatas"],
    });

    // 避免误修改同名上传文件的向量
    const legacyIndices = existing.ids
      .map((id, index) => ({
        id,
        index,
      }))
      .filter(({ index }) => {
        const metadata = existing.metadatas?.[index];

        return (
          metadata &&
          !metadata.documentId
        );
      });

    if (legacyIndices.length === 0) {
      console.log(`跳过：${document.filename}`);
      continue;
    }

    // 旧版向量 ID 格式：filename-chunkIndex
    const legacyIds = legacyIndices
      .filter(({ id }) =>
        id.startsWith(`${document.filename}-`),
      )
      .map(({ id }) => id);

    if (legacyIds.length === 0) {
      continue;
    }

    const metadataById = new Map(
      existing.ids.map((id, index) => [
        id,
        existing.metadatas?.[index] ?? {},
      ]),
    );

    await collection.update({
      ids: legacyIds,
      metadatas: legacyIds.map((id) => ({
        ...metadataById.get(id),
        documentId: document.id,
      })),
    });

    console.log(
      `迁移完成：${document.filename}，${legacyIds.length} chunks`,
    );
  }
}

main()
  .catch(console.error)
  .finally(() => db.end());
