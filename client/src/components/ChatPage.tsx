import { useEffect, useRef } from "react";
import { Bot, UserRound, LoaderCircle } from "lucide-react";
import type { Message } from "../types/chat";
import ChatInput from "./ChatInput";
import AnalyticsChart from "./AnalyticsChart";
import AgentStatusPanel from "./AgentStatusPanel";
import KnowledgeSources from "./KnowledgeSources";

interface ChatPageProps {
  messages: Message[];
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
  sending: boolean;
}

export default function ChatPage({
  messages,
  input,
  onInputChange,
  onSend,
  disabled,
}: ChatPageProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div className="chat-page">
      <div className="messages-scroll">
        <div className="messages-container">
          {messages.map((message, index) => (
            <div key={index} className={`message-row ${message.role}`}>
              <div className="message-avatar">
                {message.role === "user" ? (
                  <UserRound size={18} />
                ) : (
                  <Bot size={18} />
                )}
              </div>

              <div className="message-content">
                {message.role === "assistant" && (
                  <AgentStatusPanel status={message.status} />
                )}
                {/* 显示 AI 文字回答 */}
                {message.content}

                {/* 图表 Loading */}
                {message.role === "assistant" && message.chartLoading && (
                  <div className="chart-loading">
                    <LoaderCircle className="chart-spinner" size={18} />
                    <span>正在生成数据图表...</span>
                  </div>
                )}

                {/* Loading结束后显示图表 */}
                {message.role === "assistant" &&
                  !message.chartLoading &&
                  message.chart && <AnalyticsChart chart={message.chart} />}

                {/* 参考知识库 */}
                {message.role === "assistant" &&
                  message.sources &&
                  message.sources.length > 0 && (
                    <KnowledgeSources sources={message.sources} />
                  )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="chat-bottom">
        <ChatInput
          value={input}
          onChange={onInputChange}
          onSend={onSend}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
