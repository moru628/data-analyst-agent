
import "dotenv/config";
import { randomUUID } from "node:crypto";

import { streamChat } from "./agent/dataAnalystAgent.js";
import { checkpointer } from "./database/checkpointer.js";

async function main() {
  await checkpointer.setup();

  const conversationId = randomUUID();

  for await (const chunk of streamChat(
    conversationId,
    "展示2018年1月至6月的销售趋势"
  )) {
    if (chunk.type === "status") {
      console.log("STATUS:", chunk.stage, chunk.message);
    }
    if (chunk.type === "token") {
      console.log("TOKEN:", chunk.content);
    }

    if (chunk.type === "tool_result") {
      console.log("TOOL NAME:", chunk.toolName);
      console.log("TOOL DATA:", chunk.data);
    }
  }
}

main().catch(console.error);
