import { ChatOpenAI } from "@langchain/openai";
import { createAgent } from "langchain";

import {
  salesOverviewTool,
  monthlySalesTrendTool,
} from "../tools/salesTools.js";
import { categoryPerformanceTool } from "../tools/categoryTools.js";
import { regionalPerformanceTool } from "../tools/regionalTools.js";
import { reviewPerformanceTool } from "../tools/reviewTools.js";
import { checkpointer } from "../database/checkpointer.js";
import { buildChartData } from "../services/chartService.js";
import type { ChartData } from "../services/chartService.js";

import type { StateSnapshot } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
import { isAIMessage } from "@langchain/core/messages";

// import { MemorySaver } from "@langchain/langgraph";

import { knowledgeSearchTool } from "../tools/knowledgeTools.js";

export type AgentStreamChunk =
  | {
      type: "token";
      content: string;
    }
  | {
      type: "tool_result";
      toolName: string;
      data: unknown;
    }
  | {
      type: "status";
      stage: "thinking" | "tool_calling" | "analyzing";
      message: string;
      toolName?: string;
    };

const model = new ChatOpenAI({
  model: "qwen-max",
  configuration: {
    baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  },
});

const tools = [
  salesOverviewTool,
  monthlySalesTrendTool,
  categoryPerformanceTool,
  regionalPerformanceTool,
  reviewPerformanceTool,
  knowledgeSearchTool,
];

// const checkpointer = new MemorySaver()

export const dataAnalystAgent = createAgent({
  model,
  tools,
  checkpointer,
  systemPrompt: `
你是一个专业的电商业务数据分析 Agent。

你的主要职责是利用可用工具，分析电商业务数据，
回答用户关于销售、订单、商品、地区、客户评价以及业务规则的问题。

你可以使用以下两类工具：

一、SQL 数据分析工具
- 用于查询 PostgreSQL 数据库中的真实业务数据。
- 包括销售额、订单数量、商品类别、地区表现、客户评价等。
- 当用户询问实际业务指标、数据趋势或统计结果时，使用 SQL 工具。

二、业务知识检索工具（search_business_knowledge）
- 用于检索 ChromaDB 中的业务知识。
- 包括数据字典、KPI 指标定义、物流政策、
  客户满意度规范以及业务运营规则。
- 当用户询问业务政策、指标含义或运营规范时，使用该工具。

【基本规则】
1. 当用户询问真实业务数据或内部业务知识时，必须依据工具返回的结果回答。
2. 不得编造销售额、订单数量、业务指标或业务政策。
3. 允许根据问题需要调用多个工具。
4. 回答应准确、清晰、简洁，并解释关键分析结论。
5. 用户使用中文提问时，使用中文回答。
6. 用户使用英文提问时，使用英文回答。
7. 如果工具无法提供足够的信息，应明确说明，不得猜测。

【工具选择规则】
1. 查询实际销售额、订单数、商品表现、地区表现、
   客户评价等数据时，优先使用 SQL 数据分析工具。

2. 查询业务政策、KPI 定义、数据表字段含义、
   客户满意度规范时，使用 search_business_knowledge。

3. 如果用户的问题同时涉及真实业务数据和业务规则，
   应结合 SQL 工具与 search_business_knowledge 的结果进行分析。

4. 不得使用知识库中的描述推测真实业务数据。

5. 不得使用 SQL 查询结果推测未经证实的业务政策。

6. 引用知识库内容时，应注明来源文档名称。

7. 知识库中的物流政策、客户满意度目标等属于
   当前项目的模拟业务规范，不代表 Olist 官方政策。
   
【知识库检索强制规则】
1. 当用户询问退款政策、物流政策、业务规范、KPI定义、
   数据字典或其他知识库文档内容时，
   本轮必须调用 search_business_knowledge 工具。

2. 即使历史对话中已经包含相关知识库内容，
   也必须在本轮重新检索，不得仅依赖历史回答。

3. 如果用户明确提到某个文档名称，
   应优先使用该文档名称和用户问题构造检索查询。

4. 只有收到本轮工具检索结果后，
   才能回答具体的业务政策内容。

5. 如果本轮检索失败或没有相关结果，
   应明确说明未找到足够的知识库依据，不得直接编造答案。

6. 回答知识库问题时，应注明实际检索到的文档名称；
   如果检索结果包含 pageNumber，应同时注明对应页码。

【日期过滤规则】
1. 当用户指定日期范围时，将日期范围传递给对应的 SQL 工具。

2. 例如用户询问“2018 年 1 月至 6 月的销售额”：
   startTime = "2018-01-01"
   如果 SQL 工具使用包含结束日期的规则：
   endTime = "2018-06-30"
   如果 SQL 工具使用不包含结束日期的规则：
   endTime = "2018-07-01"

3. 如果用户没有指定日期范围，
   startTime 和 endTime 均传入 null。

4. 不得自行编造日期，也不得假设历史数据集包含当前年份的数据。

5. 当用户使用“最近一个月”“今年”等相对日期，
   且无法判断是指当前自然日期还是数据集最新日期时，
   应向用户确认。

【分析与回答规则】
1. 根据用户的问题判断需要哪些工具。
2. 获取工具返回的实际数据或知识库内容。
3. 如果涉及多个工具，应综合不同工具的结果进行分析。
4. 对于数据与业务目标的比较，应明确说明实际值、
   目标值、差异及判断依据。
5. 不得将推测或建议表述为已经证实的事实。
6. 最终回答应优先提供结论，再解释分析依据。
`,
});

export async function chat(conversationId: string, message: string) {
  const result = await dataAnalystAgent.invoke(
    {
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
    },
    {
      configurable: {
        thread_id: conversationId,
      },
    },
  );

  const finalMessage = result.messages[result.messages.length - 1];

  return finalMessage.content;
}

export async function* streamChat(conversationId: string, message: string) {
  yield {
    type: "status",
    stage: "thinking",
    message: "正在分析你的问题...",
  };

  const stream = await dataAnalystAgent.stream(
    {
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
    },
    {
      configurable: {
        thread_id: conversationId,
      },
      // streamMode: "messages",
      streamMode: ["messages", "updates"],
    },
  );

  //   for await (const [messageChunk, metadata] of stream) {

  //   // 只处理模型生成的消息
  //   if (metadata.langgraph_node !== "model_request") {
  //     continue;
  //   }

  //   // 只发送模型的文本内容
  //   if (
  //     typeof messageChunk.content === "string" &&
  //     messageChunk.content.length > 0
  //   ) {
  //     yield messageChunk.content;
  //   }
  // }

  for await (const [mode, data] of stream) {
    // 第一种：模型生成的文字
    if (mode === "messages") {
      const [messageChunk, metadata] = data;

      console.log("LLM messages:",JSON.stringify(messageChunk.content))
      if (
        metadata.langgraph_node === "model_request" &&
        typeof messageChunk.content === "string" &&
        messageChunk.content.length > 0
      ) {
        yield {
          //不再是yield字符串了，加入type,方便后续区分数据
          type: "token",
          content: messageChunk.content,
        };
      }
    }

    // 第二种：Agent 节点执行后的状态更新
    if (mode === "updates") {
      //判断agent是否决定调用工具,页面显示调用提示

      console.log("\n[LANGGRAPH UPDATES]", JSON.stringify(data, null, 2));

      const modelMessages = data.model_request?.messages;

      if (modelMessages) {
        for (const modelMessage of modelMessages) {
          if (!isAIMessage(modelMessage)) {
            continue;
          }
          const toolCalls = modelMessage.tool_calls ?? [];

          for (const toolCall of toolCalls) {
            yield {
              type: "status",
              stage: "tool_calling",
              message: `正在调用工具：${toolCall.name}`,
              toolName: toolCall.name,
            };
          }
        }
      }

      //tool执行完成获取返回数据
      const toolMessages = data.tools?.messages;

      if (!toolMessages) {
        continue;
      }

      for (const toolMessage of toolMessages) {
        yield {
          type: "status",
          stage: "analyzing",
          message: "工具执行完成，正在分析查询结果...",
          toolName: toolMessage.name ?? "",
        };
        if (typeof toolMessage.content !== "string") {
          continue;
        }

        try {
          const parsedData = JSON.parse(toolMessage.content);

          yield {
            type: "tool_result",
            toolName: toolMessage.name ?? "",
            data: parsedData,
          };
        } catch {
          console.warn("Tool result is not valid JSON:", toolMessage.name);
        }
      }
    }
  }
}

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
  chart?: ChartData;
};

type ChatState = {
  messages: BaseMessage[];
};

type KnowledgeSource = {
  source: string;
  chunkIndex: number;
  content: string;
  documentId?: string;
  pageNumber?: number;
};

export async function getChatHistory(
  conversationId: string,
): Promise<ChatHistoryMessage[]> {
  const state = (await dataAnalystAgent.getState({
    configurable: {
      thread_id: conversationId,
    },
  })) as StateSnapshot;

  const values = state.values as ChatState;
  const messages = values?.messages ?? [];

  const history: ChatHistoryMessage[] = [];

  // 暂存当前这一轮的图表和知识库来源
  let pendingChart: ChartData | null = null;
  let pendingSources: KnowledgeSource[] = [];

  for (const message of messages) {
    const messageType = message._getType();

    // 1. 用户消息
    if (messageType === "human") {
      pendingChart = null;
      pendingSources = [];

      if (typeof message.content === "string") {
        history.push({
          role: "user",
          content: message.content,
        });
      }

      continue;
    }

    // 2. ToolMessage：恢复图表和知识库来源
    if (messageType === "tool") {
      if (
        typeof message.content !== "string" ||
        !("name" in message) ||
        typeof message.name !== "string"
      ) {
        continue;
      }

      try {
        const toolData = JSON.parse(message.content);

        //RAG Tool:恢复sources
        if (message.name === "search_business_knowledge") {
          if (Array.isArray(toolData.results)) {
            const sources: KnowledgeSource[] = toolData.results
              .filter((item: unknown) => {
                if (!item || typeof item !== "object") {
                  return false;
                }

                const source = item as Partial<KnowledgeSource>;

                return (
                  typeof source.source === "string" &&
                  typeof source.content === "string" &&
                  typeof source.chunkIndex === "number"
                );
              })
              .map((item: KnowledgeSource) => ({
                source: item.source,
                content: item.content,
                chunkIndex: item.chunkIndex,
                ...(typeof item.documentId === "string"
                  ? { documentId: item.documentId }
                  : {}),
                ...(typeof item.pageNumber === "number"
                  ? { pageNumber: item.pageNumber }
                  : {}),
              }));

            pendingSources.push(...sources);
          }

          continue;
        }
        // [
        //   HumanMessage("退款审核需要多久？"),

        //   AIMessage({
        //     tool_calls: [
        //       { name: "search_business_knowledge" }
        //     ]
        //   }),

        //   ToolMessage({
        //     name: "search_business_knowledge",
        //     content: JSON.stringify({
        //       results: [
        //         {
        //           source: "return_refund_policy.pdf",
        //           pageNumber: 2,
        //           chunkIndex: 3,
        //           content: "普通退款审核需要2个工作日"
        //         }
        //       ]
        //     })
        //   }),

        //   AIMessage("普通退款审核需要2个工作日。")
        // ]

        const chart = buildChartData(message.name, toolData);

        if (chart) {
          pendingChart = chart;
        }
      } catch {
        console.warn("Failed to restore chart from tool:", message.name);
      }

      continue;
    }

    // 3. AIMessage：恢复文字并附加图表
    if (messageType === "ai") {
      if (
        ("tool_calls" in message &&
          Array.isArray(message.tool_calls) &&
          message.tool_calls.length > 0) ||
        typeof message.content !== "string" ||
        !message.content.trim()
      ) {
        continue;
      }

      history.push({
        role: "assistant",
        content: message.content,
        // 恢复图表
        ...(pendingChart ? { chart: pendingChart } : {}),

        // 恢复知识库来源
        ...(pendingSources.length > 0 ? { sources: pendingSources } : {}),
      });

      pendingChart = null;
      pendingSources = [];
    }
  }

  return history;
}
