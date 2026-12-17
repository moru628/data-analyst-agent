
import { ChartNoAxesCombined } from "lucide-react";
import ChatInput from "./ChatInput";

interface WelcomePageProps {
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
}

export default function WelcomePage({
  input,
  onInputChange,
  onSend,
  disabled,
}: WelcomePageProps) {
  return (
    <div className="welcome-page">
      <div className="welcome-content">
        <div className="welcome-icon">
          <ChartNoAxesCombined size={27} />
        </div>

        <h1>What would you like to analyze?</h1>
        <p>Explore your e-commerce data with AI</p>

        <ChatInput
          value={input}
          onChange={onInputChange}
          onSend={onSend}
          disabled={disabled}
        />

        <div className="suggestion-grid">
          <button
            onClick={() =>
              onInputChange("请分析整体销售额、订单数和平均订单金额")
            }
          >
            <strong>Sales overview</strong>
            <span>Revenue, orders and average order value</span>
          </button>

          <button
            onClick={() =>
              onInputChange("销售额最高的10个商品类别是什么？")
            }
          >
            <strong>Top categories</strong>
            <span>Discover your best-performing products</span>
          </button>

          <button
            onClick={() =>
              onInputChange("请分析每个月的销售趋势")
            }
          >
            <strong>Monthly trends</strong>
            <span>Understand how sales change over time</span>
          </button>

          <button
            onClick={() =>
              onInputChange("请分析客户评分和评论情况")
            }
          >
            <strong>Customer reviews</strong>
            <span>Explore customer satisfaction</span>
          </button>
        </div>
      </div>
    </div>
  );
}
