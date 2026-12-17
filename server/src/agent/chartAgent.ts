// src/agent/chartAgent.ts

import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

export const chartSchema = z.object({
  shouldShowChart: z.boolean(),

  chartType: z.enum(["line", "bar"]),

  title: z.string(),

  dataSource: z.enum([
    "monthly_sales_trend",
    "category_performance",
    "regional_performance",
  ]),

  startTime: z.string().nullable()
    .describe("Start date in YYYY-MM-DD format"),

  endTime: z.string().nullable()
    .describe("End date in YYYY-MM-DD format"),
});

export type ChartConfig = z.infer<typeof chartSchema>;

const model = new ChatOpenAI({
  model: "qwen-max",
  configuration: {
    baseURL:
      "https://dashscope.aliyuncs.com/compatible-mode/v1",
  },
});

const structuredModel = model.withStructuredOutput(
  chartSchema,
  {
    method: "functionCalling",
  }
);

export async function decideChart(
  question: string
): Promise<ChartConfig> {
  const result = await structuredModel.invoke([
    {
      role: "system",
      content: `
你是一个电商数据分析平台的图表决策助手。

根据用户的问题判断是否需要生成图表。

规则：

1. 月度销售趋势
   chartType: line
   dataSource: monthly_sales_trend

2. 商品类别销售排名
   chartType: bar
   dataSource: category_performance

3. 地区销售表现
   chartType: bar
   dataSource: regional_performance

4. 如果用户的问题不需要图表：
   shouldShowChart: false
   chartType: bar
   title: ""
   dataSource: category_performance

5. 如果需要图表：
   shouldShowChart: true

只能使用 Schema 中允许的字段和值。

时间范围提取规则：

1. 如果用户指定明确的时间范围：
   提取 startTime 和 endTime，格式为 YYYY-MM-DD。

2. 如果用户只指定某个月：
   startTime 为该月第一天。
   endTime 为该月最后一天。

3. 如果用户没有指定时间范围：
   startTime: null
   endTime: null

4. 如果用户说“最近12个月”：
   需要根据明确提供的参考日期计算时间范围。
   不要自行假设 Olist 数据集包含当前日期的数据。

5. 不要生成数据库中不存在的销售数据。
      `,
    },
    {
      role: "user",
      content: question,
    },
  ]);

  return result;
}