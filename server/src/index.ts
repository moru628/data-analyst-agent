import express from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { checkpointer } from "./database/checkpointer.js";
import { chat, getChatHistory, streamChat } from "./agent/dataAnalystAgent.js";
import {
  getConversations,
  createConversation,
  getConversation,
  updateConversationTitle,
  deleteConversation
} from "./database/conversations.js";
import { decideChart } from "./agent/chartAgent.js";
import { buildChartData } from "./services/chartService.js";
import type { ChartData } from "./services/chartService.js";

import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import { unlink } from "node:fs/promises";

import {
  uploadKnowledgeFile,
  getStorageFilename,
  resolveStoragePath,
} from "./knowledge/upload.js";
import { indexKnowledgeDocument } from "./knowledge/indexDocument.js";

import {
  getKnowledgeDocuments,
  getKnowledgeDocumentById,
  createUploadedKnowledgeDocument,
  deleteKnowledgeDocumentRecord,
} from "./database/knowledgeDouments.js";

import { deleteDocumentVectors } from "./rag/vectorStore.js";

const app = express();

const PORT = Number(process.env.PORT || 3000);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4173",
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json());
// app.use("/api/knowledge", knowledgeRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { conversationId, message } = req.body;

    if (
      typeof conversationId !== "string" ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: "Invalid conversationId or message",
      });
    }

    const conversation = await getConversation(conversationId);

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation not found",
      });
    }

    const answer = await chat(conversationId, message);

    // 第一次提问时，用问题生成会话标题
    const title =
      conversation.title === "New Chat"
        ? message.trim().slice(0, 40)
        : conversation.title;

    await updateConversationTitle(conversationId, title);

    res.json({ answer });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to process chat request",
    });
  }
});

app.post("/api/chat/stream", async (req, res) => {
  const { conversationId, message } = req.body;

  if (
    typeof conversationId !== "string" || //会话id不是字符串
    !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(conversationId) || //会话id不符合预期格式
    typeof message !== "string" || //消息不是字符串
    !message.trim() //消息为空或只有空格
  ) {
    return res.status(400).json({
      error: "Invalid conversationId or message",
    }); //不符合直接返回http 400
  }

  const conversation = await getConversation(conversationId);

  if (!conversation) {
    return res.status(404).json({
      error: "Conversation not found",
    });
  }

  //配置 SSE 响应头
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8"); //普通json接口一般返回Content-Type: application/json 但sse返回Content-Type: text/event-stream; charset=utf-8
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // 统一发送 SSE 事件
  function sendEvent(event: string, data: unknown) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } //将普通javascript数据转换为复合sse格式的文本，再写入http响应流
  //例如event:token token表示事件名称
  //data:{"content":"你好"} data表示事件携带的数据
  //最后的空行表示SSE事件结束

  try {
    // for await (const chunk of streamChat(
    //   conversationId,
    //   message
    // )) {
    //   if (res.destroyed) break;//避免在响应已经被销毁时继续发送数据

    //   sendEvent("token", { content: chunk });
    // }
    let pendingChart: ChartData | null = null;

    for await (const chunk of streamChat(conversationId, message)) {
      // 1. Agent 执行状态
      if (chunk.type === "status") {
        sendEvent("status", {
          stage: chunk.stage,
          message: chunk.message,
          toolName: chunk.toolName,
        });
      }

      // 2. 处理 LLM 生成的文字
      if (chunk.type === "token") {
        sendEvent("token", { content: chunk.content });
      }

      // 3. 处理 SQL Tool 返回的数据
      if (chunk.type === "tool_result") {
        if (chunk.toolName === "search_business_knowledge") {
          const data = chunk.data as { //处理knowledgeTools检索后的数据
            results?: Array<{
              source: string;
              chunkIndex: number;
              content: string;
              documentId?: string;
              pageNumber?: number;
            }>;
          };

          if (Array.isArray(data?.results) && data.results.length > 0) {
            sendEvent("sources", { //注册rag数据sse
              sources: data.results,
            });
          }
        }
        const chartData = buildChartData(chunk.toolName || "", chunk.data);

        if (chartData) {
          pendingChart = chartData;
        }
      }
    }

    if (pendingChart) {
      //确保在回答流式输出完毕后，再展示图表
      sendEvent("chart_loading", {});
      sendEvent("chart", {
        chart: pendingChart,
      });
    }

    sendEvent("status", {
      stage: "completed",
      message: "分析完成",
    });
    //修改streamMode后的streamChat返回类型有两种
    // { type: "token", content: "2018年..." }
    // {
    //   type: "tool_result",
    //   toolName: "get_monthly_sales_trend",
    //   data: [...]
    // }

    // const chartConfig = await decideChart(message)
    // if (chartConfig.shouldShowChart) {
    //     const chartData = await buildChartData(chartConfig);

    //     if (chartData) {
    //       sendEvent("chart", { chart: chartData });
    //   }
    // }

    if (!res.destroyed) {
      if (conversation.title === "New Chat") {
        await updateConversationTitle(
          conversationId,
          message.trim().slice(0, 30),
        );
      }

      sendEvent("done", {}); //agent已经正常完成回答，而不是网络连接意外中断
    }
  } catch (error) {
    console.error("Streaming error:", error);

    if (!res.destroyed) {
      sendEvent("error", {
        message: "Failed to stream response", //处理流式过程中的错误
      });
    }
  } finally {
    res.end(); //结束响应，不再发送数据。res.write只是写入数据，不结束响应
  }
});

app.get("/api/conversations/:conversationId/messages", async (req, res) => {
  try {
    const { conversationId } = req.params;

    const messages = await getChatHistory(conversationId);

    res.json({ conversationId, messages });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load chat history" });
  }
});

app.get("/api/conversations", async (req, res) => {
  try {
    const conversations = await getConversations();
    res.json({ conversations });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load conversations" });
  }
});

app.post("/api/conversations", async (req, res) => {
  try {
    const conversation = await createConversation(randomUUID());
    res.status(201).json({ conversation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

app.patch("/api/conversations/:conversationId", async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { title } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Invalid title" });
    }

    const conversation = await updateConversationTitle(
      conversationId,
      title.trim().slice(0, 40),
    );

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    res.json({ conversation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update conversation" });
  }
});

app.delete("/api/conversations/:id", async (req, res) => {
  try {
    const conversationId = req.params.id;

    const conversation = await getConversation(conversationId);

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found",
      });
    }

    const deleted = await deleteConversation(conversationId);

    if (!deleted) {
      return res.status(404).json({
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      message: "Conversation deleted successfully",
      conversationId,
    });
  } catch (error) {
    console.error("Failed to delete conversation:", error);

    return res.status(500).json({
      message: "Failed to delete conversation",
    });
  }
});


app.get("/api/knowledge/documents", async (req, res) => {
  try {
    const documents = await getKnowledgeDocuments();

    res.json({
      documents,
    });
  } catch (error) {
    console.error("获取知识库文档失败：", error);

    res.status(500).json({
      error: "Failed to fetch knowledge documents",
    });
  }
});

const runningJobs = new Set<string>();

function startIndexing(documentId: string) {
  if (runningJobs.has(documentId)) {
    return false;
  }

  runningJobs.add(documentId);

  // 后台执行，不阻塞上传接口响应
  void indexKnowledgeDocument(documentId)
    .catch((error) => {
      console.error("后台索引失败：", error);
    })
    .finally(() => {
      runningJobs.delete(documentId);
    });

  return true;
}

app.post("/api/knowledge/documents", (req, res) => {
  uploadKnowledgeFile(req, res, async (error) => {
    if (error) {
      const message =
        error instanceof multer.MulterError &&
        error.code === "LIMIT_FILE_SIZE"
          ? "File size must not exceed 20 MB"
          : error?.message || "Upload failed";

      return res.status(400).json({ error: message });
    }

    const file = req.file;

    if (!file) {
      return res.status(400).json({
        error: "No file uploaded",
      });
    }

    try {
      const filename = Buffer.from(
        file.originalname,
        "latin1",
      ).toString("utf8");

      const document = await createUploadedKnowledgeDocument({
        filename,
        fileType: path.extname(filename).slice(1).toLowerCase(),
        fileSize: file.size,
        storagePath: file.filename,
      });

      startIndexing(document.id);

      return res.status(201).json({
        document,
        message: "File uploaded, indexing started",
      });
    } catch (err) {
      console.error("保存知识库文档失败：", err);

      await unlink(file.path).catch(console.error);

      return res.status(500).json({
        error: "Failed to save knowledge document",
      });
    }
  });
});

app.post("/api/knowledge/documents/:id/reindex", async (req, res) => {
  try {
    const id = String(req.params.id);

    const document = await getKnowledgeDocumentById(id);

    if (!document) {
      return res.status(404).json({
        error: "Knowledge document not found",
      });
    }

    // 旧版已注册文件尚无 documentId metadata
    if (
      document.status === "indexed" &&
      !getStorageFilename(document.storage_path).match(
        /^[0-9a-f]{8}-[0-9a-f-]{27,}\./i,
      )
    ) {
      return res.status(409).json({
        error: "Legacy document requires metadata migration",
      });
    }

    if (runningJobs.has(id) || document.status === "processing") {
      return res.status(409).json({
        error: "Document is already processing",
      });
    }

    await fs.access(resolveStoragePath(document.storage_path));

    startIndexing(id);

    return res.status(202).json({
      message: "Document indexing started",
    });
  } catch (error) {
    console.error("重新索引失败：", error);

    return res.status(500).json({
      error: "Failed to start document indexing",
    });
  }
});

app.delete("/api/knowledge/documents/:id", async (req, res) => {
  try {
    const id = String(req.params.id);

    const document = await getKnowledgeDocumentById(id);

    if (!document) {
      return res.status(404).json({
        error: "Knowledge document not found",
      });
    }

    if (
      document.status === "processing" ||
      runningJobs.has(id)
    ) {
      return res.status(409).json({
        error: "Cannot delete a document while indexing",
      });
    }

    // 获取当前环境下的实际文件路径
    const filePath = resolveStoragePath(document.storage_path);

    // 提前检查原始文件是否存在
    await fs.access(filePath);

    // 1. 删除 ChromaDB 向量
    await deleteDocumentVectors(id);

    // 2. 删除本地文件
    await fs.unlink(filePath);

    // 3. 删除 PostgreSQL 记录
    await deleteKnowledgeDocumentRecord(id);

    return res.json({
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("删除知识库文档失败：", error);

    return res.status(500).json({
      error: "Failed to delete knowledge document",
    });
  }
});


// async function main() {
//   await checkpointer.setup();

//   const server = app.listen(PORT, () => {
//     if (!server.listening) return;
//     console.log(`Server is running on http://localhost:${PORT}`);
//   });

//   server.on("error", (error: NodeJS.ErrnoException) => {
//     if (error.code === "EADDRINUSE") {
//       console.error(`Port ${PORT} is already in use. Stop the other service before starting this server.`);
//     } else {
//       console.error("Failed to start server:", error);
//     }
//     process.exit(1);
//   });
// }

async function main() {
  await checkpointer.setup();

  const server = app.listen(PORT, "0.0.0.0", () => {
    if (!server.listening) return;

    console.log(`Server is running on port ${PORT}`);
  });

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use. Stop the other service before starting this server.`
      );
    } else {
      console.error("Failed to start server:", error);
    }

    process.exit(1);
  });
}

main().catch((error) => {
  console.error("Failed to initialize server:", error);
  process.exit(1);
});
