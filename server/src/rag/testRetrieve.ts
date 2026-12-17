
import "dotenv/config";
import { searchDocuments } from "./retrieve.js";

async function main() {
  const question = "平均订单金额 AOV 如何计算？";

  console.log("用户问题：", question);

  const documents = await searchDocuments(question, 3);

  console.log("检索结果数量：", documents.length);

  for (const [index, document] of documents.entries()) {
    console.log(`\n========== 结果 ${index + 1} ==========`);
    console.log("来源：", document.source);
    console.log("Chunk：", document.chunkIndex);
    console.log("Distance：", document.distance);
    console.log("内容：", document.content);
  }
}

main().catch(console.error);
