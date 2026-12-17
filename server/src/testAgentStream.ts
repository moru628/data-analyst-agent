
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { dataAnalystAgent } from "./agent/dataAnalystAgent.js";
import { checkpointer } from "./database/checkpointer.js";

async function main() {
  await checkpointer.setup();

  const conversationId = randomUUID();

  const stream = await dataAnalystAgent.stream(
    {
      messages: [
        {
          role: "user",
          content: "展示2018年1月至6月的销售趋势",
        },
      ],
    },
    {
      configurable: {
        thread_id: conversationId,
      },
      streamMode: ["messages", "updates"],
    }
  );


for await (const chunk of stream) {
  const [mode, data] = chunk;

  if (mode === "messages") {
    const [messageChunk, metadata] = data;

    if (
      metadata.langgraph_node === "model_request" &&
      typeof messageChunk.content === "string" &&
      messageChunk.content.length > 0
    ) {
      console.log("TEXT:", messageChunk.content);
    }
  }

  if (mode === "updates") {
    console.log(
      "UPDATE:",
      JSON.stringify(data, null, 2)
    );
  }
}

}

main().catch(console.error);
