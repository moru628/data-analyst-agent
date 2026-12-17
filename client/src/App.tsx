import { useEffect, useRef, useState } from "react";
import { PanelLeftOpen } from "lucide-react";

import Sidebar from "./components/Sidebar";
import WelcomePage from "./components/WelcomePage";
import ChatPage from "./components/ChatPage";
import "./App.css";

import {
  fetchConversations,
  createNewConversation,
  fetchChatHistory,
  streamChatMessage,
  deleteConversation
} from "./api/chat";
import KnowledgeBasePage from "./components/knowledgeBasePage";
import type { Conversation, Message } from "./types/chat";
import { message } from "antd";
import DeleteConversationModal from "./components/DeleteConversationModal";
import "./App.css";

type AppPage = "chat" | "knowledge";

function App() {
  const [activePage, setActivePage] = useState<AppPage>("chat");
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [conversationId, setConversationId] = useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);

  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // 防止快速切换会话时旧请求覆盖新消息
  const loadVersion = useRef(0);
  const sendingRef = useRef(false);

  async function refreshConversations() {
    const list = await fetchConversations();
    setConversations(list);
    return list;
  }

  async function selectConversation(id: string) {
    const version = ++loadVersion.current;

    setActivePage("chat");

    setConversationId(id);
    localStorage.setItem("conversationId", id);
    setMessages([]);
    setInput("");
    setError("");
    setLoadingHistory(true);

    try {
      const history = await fetchChatHistory(id);

      if (version === loadVersion.current) {
        setMessages(history);
      }
    } catch (err) {
      if (version === loadVersion.current) {
        setError("Failed to load chat history.");
        console.error(err);
      }
    } finally {
      if (version === loadVersion.current) {
        setLoadingHistory(false);
      }
    }
  }

  // 初始化：加载会话列表并恢复上次选择
  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const list = await fetchConversations();

        if (cancelled) return;

        setConversations(list);

        const savedId = localStorage.getItem("conversationId");

        const existing = list.find((item) => item.id === savedId);

        if (existing) {
          await selectConversation(existing.id);
        } else {
          // 没有有效旧会话时，创建新的会话
          const created = await createNewConversation();

          if (cancelled) return;

          setConversations((prev) => [created, ...prev]);
          await selectConversation(created.id);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setError("Failed to initialize conversations.");
          setLoadingHistory(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
      ++loadVersion.current;
    };
  }, []);

  async function handleNewChat() {
    if (sendingRef.current || loadingHistory) return;

    setError("");

    try {
      const created = await createNewConversation();

      setConversations((prev) => [created, ...prev]);
      await selectConversation(created.id);
    } catch (err) {
      console.error(err);
      setError("Failed to create conversation.");
    }
  }

  async function handleSelectConversation(id: string) {
    if (sendingRef.current || loadingHistory) {
      return;
    }

    if (id === conversationId) {
      setActivePage("chat");
      return;
    }

    await selectConversation(id);
  }

  function handleOpenKnowledgeBase() {
    setActivePage("knowledge");
  }



function handleDeleteConversation(id: string) {
    setDeleteId(id);
  }

  async function confirmDeleteConversation() {
    if (!deleteId || deleting) return;
    const id = deleteId;
      if (sendingRef.current || loadingHistory) {
        message.warning("请等待当前操作完成后再删除会话");
        return;
      }

      setDeleting(true);
      try {
        // 1. 调用后端删除接口
        await deleteConversation(id);
        setDeleteId(null);

        // 2. 更新 Sidebar 会话列表
        const remaining = conversations.filter(
          (conversation) => conversation.id !== id,
        );
        setConversations(remaining);

        // 3. 如果删除的不是当前会话，直接结束
        if (conversationId !== id) {
          message.success("会话删除成功");
          return;
        }

        // 4. 清理当前会话
        ++loadVersion.current;
        localStorage.removeItem("conversationId");
        setConversationId(null);
        setMessages([]);
        setInput("");
        setError("");

        // 5. 自动切换到其他会话，或创建新会话
        if (remaining.length > 0) {
          await selectConversation(remaining[0].id);
        } else {
          const created = await createNewConversation();
          setConversations([created]);
          await selectConversation(created.id);
        }

        message.success("会话删除成功");
      } catch (error) {
        console.error("Failed to delete conversation:", error);
        message.error("操作失败，请稍后重试");
      } finally {
        setDeleting(false);
      }
  }


  // async function handleSend() {
  //   const text = input.trim();

  //   if (
  //     !text ||
  //     !conversationId ||
  //     loadingHistory ||
  //     sendingRef.current
  //   ) {
  //     return;
  //   }

  //   sendingRef.current = true;
  //   setSending(true);
  //   setError("");
  //   setInput("");

  //   const userMessage: Message = {
  //     role: "user",
  //     content: text,
  //   };

  //   setMessages((prev) => [...prev, userMessage]);

  //   try {
  //     const data = await sendChatMessage(
  //       conversationId,
  //       text
  //     );

  //     setMessages((prev) => [
  //       ...prev,
  //       {
  //         role: "assistant",
  //         content: data.answer,
  //       },
  //     ]);

  //     await refreshConversations();
  //   } catch (err) {
  //     console.error(err);
  //     setError("Failed to send message. Please try again.");
  //     // 请求失败时保留用户输入，方便重新发送
  //     setInput(text);
  //     setMessages((prev) => prev.slice(0, -1));
  //   } finally {
  //     sendingRef.current = false;
  //     setSending(false);
  //   }
  // }

  // async function handleSend() {
  //   const text = input.trim();

  //   if (
  //     !text ||
  //     !conversationId ||
  //     loadingHistory ||
  //     sendingRef.current
  //   ) {
  //     return;
  //   }

  //   sendingRef.current = true;
  //   setSending(true);
  //   setError("");
  //   setInput("");

  //   const userMessage: Message = {
  //     role: "user",
  //     content: text,
  //   };

  //   const assistantMessage: Message = {
  //     role: "assistant",
  //     content: "",
  //   };

  //   // 先显示用户消息和一条空的 AI 消息
  //   setMessages((prev) => [
  //     ...prev,
  //     userMessage,
  //     assistantMessage,
  //   ]);

  //   try {
  //     await streamChatMessage(
  //       conversationId,
  //       text,
  //       (event) => {
  //         if (event.event === "token") {
  //           setMessages((prev) => {
  //             const updated = [...prev];
  //             const lastIndex = updated.length - 1;
  //             const lastMessage = updated[lastIndex];

  //             if (
  //               !lastMessage ||
  //               lastMessage.role !== "assistant"
  //             ) {
  //               return prev;
  //             }

  //             updated[lastIndex] = {
  //               ...lastMessage,
  //               content:
  //                 lastMessage.content + event.data.content,
  //             };

  //             return updated;
  //           });
  //         }
  //       }
  //     );

  //     // Streaming 完成后更新 Sidebar 标题
  //     await refreshConversations();

  //   } catch (err) {
  //     console.error("Streaming failed:", err);

  //     setError("Failed to stream response. Please try again.");

  //     // 保留已经接收到的部分内容
  //     // 不直接删除用户消息，避免误以为没有发送
  //     setMessages((prev) => {
  //       const updated = [...prev];
  //       const lastIndex = updated.length - 1;

  //       if (
  //         updated[lastIndex]?.role === "assistant" &&
  //         !updated[lastIndex].content
  //       ) {
  //         updated.pop();
  //       }

  //       return updated;
  //     });
  //   } finally {
  //     sendingRef.current = false;
  //     setSending(false);
  //   }
  // }

  async function handleSend() {
    const text = input.trim(); //删除字符串首尾的空白字符

    if (!text || !conversationId || loadingHistory || sendingRef.current) {
      return;
    } //输入为空/当前没有会话id/正在加载历史消息/已有一条消息正在发送满足任意一条不允许发送

    sendingRef.current = true;
    setSending(true);
    setError("");
    setInput("");
    //检查后立即设置发送锁、防止重复发送；更新 sending 状态，让 React 显示加载状态；清空错误提示；清空输入框。

    const userMessage: Message = {
      role: "user",
      content: text,
    };

    const assistantMessage: Message = {
      role: "assistant",
      content: "",
    };

    setMessages((prev) => [
      ...prev,
      userMessage,
      assistantMessage, //提前为ai回答创建一个空位置，后面再接收到token时，并不是每次新增一条ai消息，而是不断修改最后一条已经存在的ai消息
    ]);

    try {
      console.log("Starting streaming...");

      let chartLoadingStart = 0;

      await streamChatMessage(conversationId, text, (event) => {
        //处理后端返回的事件
        // 查看前端实际接收到什么
        console.log("Received stream event:", event);
        if (event.event === "status") {
          setMessages((prev) => {
            const lastIndex = prev.length - 1;
            const lastMessage = prev[lastIndex];

            if (!lastMessage || lastMessage.role !== "assistant") {
              return prev;
            }

            return prev.map((message, index) =>
              index === lastIndex
                ? {
                    ...message,
                    status: event.data,
                  }
                : message,
            );
          });
        } else if (event.event === "token") {
          console.log("Token content:", event.data.content);

          setMessages((prev) => {
            const lastIndex = prev.length - 1;
            const lastMessage = prev[lastIndex]; //找到最后一条AI消息
//             [
//                { role: "user", content: "问题1" },        // index 0
//                { role: "assistant", content: "回答1" },   // index 1
//                { role: "user", content: "问题2" },        // index 2
//                { role: "assistant", content: "" }        // index 3
//             ]

            if (!lastMessage || lastMessage.role !== "assistant") { //确认最后一条是AI消息
              return prev;
            }

            return prev.map((message, index) => //使用map修改最后一条消息
              index === lastIndex
                ? {
                    ...message, //为了保留已有的status, sources, chart等属性
                    content: message.content + event.data.content, //每当收到一个token类型的SSE事件，就将新返回的文本追加到已有content后面，从而实现ai回答流式输出
                  }
                : message,
            );
          });
        } else if (event.event === "sources") {
          setMessages((prev) => {
            const lastIndex = prev.length - 1; //在发送消息时已经提前创建了一个空assistant消息
            const lastMessage = prev[lastIndex];

            if (!lastMessage || lastMessage.role !== "assistant") {
              return prev;
            }

            const allSources = [
              ...(lastMessage.sources ?? []),
              ...event.data.sources,
            ];

            // 根据文件名 + chunkIndex 去重, 如果重复检索同一个chunk,就可能重复保存
            const uniqueSources = allSources.filter(
              (source, index, array) =>
                array.findIndex(
                  (item) =>
                    item.source === source.source &&
                    item.chunkIndex === source.chunkIndex,
                ) === index,
            );

            return prev.map((message, index) =>
              index === lastIndex //所以我们只需要修改最后一条assitant消息
                ? {
                    ...message,
                    sources: uniqueSources,
                  }
                : message,
            );
          });
        } else if (event.event === "chart_loading") {
          // 收到图表加载事件，显示 Loading
          chartLoadingStart = performance.now(); //chatloading和chat sse事件几乎同时到达前端 需要设置最小延迟来显示图表生成提示
          setMessages((prev) => {
            const lastIndex = prev.length - 1;
            const lastMessage = prev[lastIndex];

            if (!lastMessage || lastMessage.role !== "assistant") {
              return prev;
            }

            return prev.map((message, index) =>
              index === lastIndex
                ? {
                    ...message,
                    chartLoading: true,
                  }
                : message,
            );
          });
        } else if (event.event === "chart") {
          const elapsed = performance.now() - chartLoadingStart;

          //保证Loading至少显示800ms
          const remaining = Math.max(0, 800 - elapsed);

          // setMessages((prev) => {
          //   const lastIndex = prev.length - 1;
          //   const lastMessage = prev[lastIndex];

          //   if (!lastMessage || lastMessage.role !== "assistant") {
          //     return prev;
          //   }

          //   return prev.map((message, index) =>
          //     index === lastIndex
          //       ? {
          //           ...message,
          //           chart: event.data.chart, //这里不是新增一条聊天消息，而是给最后一条assistant消息增加一个chart属性
          //           chartLoading: false,
          //         }
          //       : message,
          //   );
          // });
          setTimeout(() => {
            setMessages((prev) =>
              prev.map((message, index) =>
                index === prev.length - 1 && message.role === "assistant"
                  ? {
                      ...message,
                      chart: event.data.chart,
                      chartLoading: false,
                    }
                  : message,
              ),
            );
          }, remaining);
        }
      });

      console.log("Streaming completed");

      await refreshConversations();
      //最后输出的assistantMessage可能是这种结构：
//       {
//   role: "assistant",

//   // AI 生成的文本回答
//   content: "最近12个月的销售额整体呈上升趋势...",

//   // Agent 执行状态
//   status: {
//     stage: "tool_calling",
//     message: "正在调用工具：get_monthly_sales_trend",
//     toolName: "get_monthly_sales_trend"
//   },

//   // RAG 检索到的知识库来源
//   sources: [
//     {
//       source: "sales_report.pdf",
//       chunkIndex: 0
//     },
//     {
//       source: "sales_report.pdf",
//       chunkIndex: 1
//     }
//   ],

//   // 图表加载状态
//   chartLoading: false,

//   // 图表数据
//   chart: {
//     type: "line",
//     title: "最近12个月销售趋势",
//     xKey: "month",
//     series: [
//       {
//         dataKey: "revenue",
//         name: "销售额"
//       }
//     ],
//     data: [
//       { month: "2018-01", revenue: 950000 },
//       { month: "2018-02", revenue: 870000 },
//       { month: "2018-03", revenue: 1100000 }
//     ]
//   }
// }
    } catch (err) {
      console.error("Streaming failed:", err);

      setError("Failed to stream response.");

      setMessages((prev) => {
        const lastMessage = prev[prev.length - 1];

        if (
          lastMessage?.role === "assistant" &&
          !lastMessage.content &&
          !lastMessage.chart
        ) {
          return prev.slice(0, -1);
        }

        return prev;
      });
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const busy = loadingHistory || sending;
  const currentConversation = conversations.find(
    (item) => item.id === conversationId,
  );

  return (
    <div className="app-layout">
      {deleteId && (
        <DeleteConversationModal
          title={conversations.find((item) => item.id === deleteId)?.title ?? "????"}
          deleting={deleting}
          onClose={() => setDeleteId(null)}
          onConfirm={confirmDeleteConversation}
        />
      )}
      {sidebarOpen && (
        <Sidebar
          conversations={conversations}
          activeId={conversationId}
          activePage={activePage}
          onNewChat={handleNewChat}
          onSelect={handleSelectConversation}
          onOpenKnowledgeBase={handleOpenKnowledgeBase}
          onCollapse={() => setSidebarOpen(false)}
          onDelete={handleDeleteConversation}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button
                className="icon-button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
              >
                <PanelLeftOpen size={20} />
              </button>
            )}

            <span className="topbar-title">
              {activePage === "knowledge"
                ? "Knowledge Base"
                : (currentConversation?.title ?? "AI Data Analyst")}
            </span>
          </div>

          <span className="topbar-status">Olist Analytics</span>
        </header>

        {error && <div className="error-banner">{error}</div>}

        {activePage === "knowledge" ? (
          <KnowledgeBasePage />
        ) : loadingHistory ? (
          <div className="page-loading">Loading conversation...</div>
        ) : messages.length === 0 ? (
          <WelcomePage
            input={input}
            onInputChange={setInput}
            onSend={handleSend}
            disabled={busy || !conversationId}
          />
        ) : (
          <ChatPage
            messages={messages}
            input={input}
            onInputChange={setInput}
            onSend={handleSend}
            disabled={busy}
            sending={sending}
          />
        )}
      </main>
    </div>
  );
}

export default App;
