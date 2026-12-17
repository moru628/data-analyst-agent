
import { loadDocuments } from "./loadDocuments.js";
import { chunkDocuments } from "./chunkDocuments.js";
import { embedDocuments } from "./embed.js";

async function main() {
  // 1. 读取 Markdown 文件
  const documents = await loadDocuments();

  // 2. 切分为 Chunk
  const chunks = await chunkDocuments(documents);

  console.log("Chunk 总数：", chunks.length);

  // 3. 先测试前 3 个 Chunk，避免一次发送过多文本
  const testChunks = chunks.slice(0, 3);

  // 4. 生成 Embedding
  const embeddedChunks = await embedDocuments(testChunks);

  // 5. 查看结果
  for (const chunk of embeddedChunks) {
    console.log("----------------------");
    console.log("Chunk ID:", chunk.id);
    console.log("Source:", chunk.source);
    console.log(
      "向量前 5 个数值:",
      chunk.embedding.slice(0, 5)
    );
  }
}

main().catch(console.error);
