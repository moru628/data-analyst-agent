
import "dotenv/config";

import path from "node:path";
import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ChromaClient } from "chromadb";

import { db } from "./database/db.js";
import { createKnowledgeDocument, getKnowledgeDocuments } from "./database/knowledgeDouments.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const documentsDir = path.resolve(currentDir, "../documents");

const filenames = [
  "olist_data_dictionary.md",
  "delivery_policy.md",
  "customer_satisfaction_guidelines.md",
];

async function main() {
  const client = new ChromaClient({
    host: "localhost",
    port: 8001,
  });

  const collection = await client.getCollection({
    name: "olist_business_knowledge",
  });

  const existingDocuments = await getKnowledgeDocuments();

  for (const filename of filenames) {
    const alreadyRegistered = existingDocuments.some(
      (doc) => doc.filename === filename,
    );

    if (alreadyRegistered) {
      console.log(`跳过已注册文件：${filename}`);
      continue;
    }

    const filePath = path.join(documentsDir, filename);
    const fileStat = await stat(filePath);

    // 按旧索引的 source 元数据查找对应 Chunk
    const chunks = await collection.get({
      where: {
        source: filename,
      },
      include: ["metadatas"],
    });

    const chunkCount = chunks.ids.length;

    if (chunkCount === 0) {
      console.log(`跳过未找到索引的文件：${filename}`);
      continue;
    }

    const document = await createKnowledgeDocument({
      filename,
      fileType: "md",
      fileSize: fileStat.size,
      storagePath: filePath,
      chunkCount,
    });

    console.log(
      `注册成功：${document.filename}，${chunkCount} chunks`,
    );
  }
}

main()
  .catch((error) => {
    console.error("注册旧文档失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });
