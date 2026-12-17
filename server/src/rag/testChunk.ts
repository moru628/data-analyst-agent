
import { loadDocuments } from "./loadDocuments.js";
import { chunkDocuments } from "./chunkDocuments.js";

async function main() {
  // 1. 读取三个 Markdown 文件
  const documents = await loadDocuments();

  console.log("原始文档数量：", documents.length);

  // 2. 将文档切分为 Chunk
  const chunks = await chunkDocuments(documents);

  console.log("Chunk 总数量：", chunks.length);

  // 3. 查看每个 Chunk 的内容
  for (const chunk of chunks) {
    console.log("\n-------------------------");
    console.log("Chunk ID:", chunk.id);
    console.log("Source:", chunk.source);
    console.log("Chunk Index:", chunk.chunkIndex);
    console.log("Length:", chunk.content.length);
    console.log("Content:", chunk.content);
  }
}

main().catch(console.error);
