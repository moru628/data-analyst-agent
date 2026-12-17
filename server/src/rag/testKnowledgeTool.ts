
import "dotenv/config";

import { knowledgeSearchTool } from "../tools/knowledgeTools.js";

async function main() {
  const result = await knowledgeSearchTool.invoke({
    query: "公司如何处理 P1 高优先级延迟订单？",
  });

  console.log("RAG Tool 执行结果：");
  console.log(result);
}

main().catch(console.error);
