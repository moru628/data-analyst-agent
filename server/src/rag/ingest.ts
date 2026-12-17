
import "dotenv/config";

import { loadDocuments } from "./loadDocuments.js";
import { chunkDocuments } from "./chunkDocuments.js";
import { embedDocuments } from "./embed.js";
import { addDocuments } from "./vectorStore.js";

//ingest.ts是一个独立的知识库导入脚本
async function main() {
  // 1. 读取 Markdown 文件
  const documents = await loadDocuments();

  console.log("文档数量：", documents.length);

  // 2. 切分 Chunk
  const chunks = await chunkDocuments(documents);

  console.log("Chunk 数量：", chunks.length);

  // 3. 生成 Embedding
  const embeddedChunks = await embedDocuments(chunks);

  console.log(
    "Embedding 数量：",
    embeddedChunks.length
  );

  // 4. 写入 ChromaDB
  const count = await addDocuments(embeddedChunks);

  console.log(
    `成功写入 ${count} 个 Chunk 到 ChromaDB`
  );
}

main().catch((error) => {
  console.error("知识库导入失败：", error);
  process.exitCode = 1;
});
