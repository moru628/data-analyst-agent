import api from "./axios";
import type { Conversation, Message } from "../types/chat";
import type { ChartData } from "../types/chart";
import type { AgentStatus } from "../types/chat";
import type { KnowledgeSource } from "../types/chat";
import { BASE_URL } from "./config";

// 获取所有历史会话
export async function fetchConversations() {
  const response = await api.get<{
    conversations: Conversation[];
  }>("/conversations");

  return response.data.conversations;
}

// 创建新会话
export async function createNewConversation() {
  const response = await api.post<{
    conversation: Conversation;
  }>("/conversations");

  return response.data.conversation;
}

// 获取某个会话的聊天记录
export async function fetchChatHistory(id: string) {
  const response = await api.get<{
    messages: Message[];
  }>(`/conversations/${encodeURIComponent(id)}/messages`);

  return response.data.messages;
}

export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  await api.delete(`/conversations/${conversationId}`);
}

// 向 Agent 发送消息
export async function sendChatMessage(conversationId: string, message: string) {
  const response = await api.post<{
    answer: string;
  }>("/chat", {
    conversationId,
    message,
  });

  return response.data;
}

export type StreamEvent =
  | { event: "token"; data: { content: string } }
  | { event: "status"; data: AgentStatus }
  | { event: "chart"; data: { chart: ChartData } }
  | { event: "chart_loading"; data: Record<string, never> }
  | { event: "sources"; data: { sources: KnowledgeSource[] } }
  | { event: "done"; data: Record<string, never> }
  | { event: "error"; data: { message: string } };

export async function streamChatMessage(
  conversationId: string,
  message: string,
  onEvent: (event: StreamEvent) => void,
) {
  const response = await fetch(`${BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      conversationId,
      message,
    }),
  });
  //fetch返回的是一个Response对象
  //   Response {
  //   status: 200,
  //   ok: true,

  //   headers: Headers {
  //     "content-type": "text/event-stream; charset=utf-8"
  //   },

  //   body: ReadableStream
  // }

  if (!response.ok) {
    throw new Error(`Stream request failed: ${response.status}`);
  }

  if (!response.body) {
    throw new Error("ReadableStream is unavailable");
  }

  const reader = response.body.getReader(); //response.body格式是ReadableStream 是浏览器原生的 Web Streams API，专门用于逐步读取数据。
  const decoder = new TextDecoder(); //将字节数据解码成字符串，因为网络传输的数据本质是字节
  //后端执行res.write("Hello");
  //前端读取到Uint8Array([72, 101, 108, 108, 111]) 所以需要解码

  let buffer = ""; //临时字符串缓存，用来保存已经收到但还没完成解析的SSE数据
  let completed = false;

  function processBuffer() {
    // SSE 事件以空行分隔
    const normalized = buffer.replace(/\r\n/g, "\n"); //统一换行符 统一为\n
    const parts = normalized.split("\n\n"); //sse事件根据分隔符拆分

    //   parts = [
    //   'event: token\ndata: {"content":"你好"}', //一个sse事件
    //   'event: token\ndata: {"content":"！"}',  //一个sse事件
    //   "event: tok" //一个sse事件
    // ];
    buffer = parts.pop() ?? ""; //取出最后一段，作为可能未完成的内容留在buffer中
    //剩余的parts就都是完整事件，可以安全进入后续解析
    //不完整事件继续保存再buffer中，等待下一次读取
    //buffer可以理解为一个拼接区，而processbuffer()是负责从拼接区取出完整事件的解析器

    for (const part of parts) {
      let eventName = "";
      const dataLines: string[] = [];

      for (const line of part.split("\n")) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim(); //取出"token""
        }

        if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trimStart()); //取出['{"content":"你好"}']
        }
      }

      if (!eventName || dataLines.length === 0) {
        continue;
      }

      const data = JSON.parse(dataLines.join("\n")); //将json字符串转换为js对象
      // data = {
      //   content: "你好"
      // };

      if (eventName === "token") {
        onEvent({ event: "token", data });
      } else if (eventName === "chart") {
        onEvent({ event: "chart", data });
      } else if (eventName === "chart_loading") {
        onEvent({
          event: "chart_loading",
          data,
        });
      } else if (eventName === "sources") {
        onEvent({
          event: "sources",
          data,
        });
      } else if (eventName === "status") {
        onEvent({
          event: "status",
          data: data as AgentStatus,
        });
      } else if (eventName === "done") {
        completed = true;
        onEvent({ event: "done", data });
      } else if (eventName === "error") {
        throw new Error(data.message ?? "Streaming failed");
      }
    }
  }

  try {
    while (true) {
      //while循环作用是不断读取http响应流，直到响应结束done=true break
      const { value, done } = await reader.read();
      //reader理解为一个读取器，每次调用一次，就尝试读取下一批到达的数据
      //reader返回一个对象：
      // {
      // value: Uint8Array(...), value是本次读取到的字节数据
      // done: false done是否已经读取到流的结尾
      // }

      //reader.read() 不保证每次恰好读到一个 SSE 事件，也不保证恰好读到一个 Agent chunk。这也是你后面需要 buffer 的重要原因。
      //后端res.write写入完整的sse事件，不代表前端一次reader.read()就能读取到完整的SSE事件
      if (done) {
        buffer += decoder.decode();
        processBuffer();
        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      }); //stream:true每次收到新的字符串都加到缓存后面

      processBuffer(); //尝试从缓存中解析出完整的sse事件
    }

    if (!completed) {
      //确保后端发送过业务完成事件
      throw new Error("Stream ended without a done event");
    }
  } finally {
    reader.releaseLock();
  }
}
