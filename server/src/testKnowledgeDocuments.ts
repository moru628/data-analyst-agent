
import "dotenv/config";
import { db } from "./database/db.js";
import { getKnowledgeDocuments } from "./database/knowledgeDouments.js";

async function main() {
  try {
    const documents = await getKnowledgeDocuments();

    console.log("知识库文档数量：", documents.length);
    console.log("知识库文档列表：", documents);
  } catch (error) {
    console.error("查询知识库文档失败：", error);
  } finally {
    await db.end();
  }
}

main();
