import { decideChart } from "./agent/chartAgent.js";
import type { ChartConfig } from "./agent/chartAgent.js";
import { getMonthlySalesTrend } from "./analytics/sales.js";

export interface ChartData {
  type: "line" | "bar";
  title: string;
  xKey: string;
  series: {
    name: string;
    dataKey: string;
  }[];
  data: Record<string, string | number>[];
}

export async function buildChartData(
  config: ChartConfig
): Promise<ChartData | null> {
  if (!config.shouldShowChart) {
    return null;
  }

  switch (config.dataSource) {
    case "monthly_sales_trend": {
      const rows = await getMonthlySalesTrend(
          config.startTime,
          config.endTime
      );

      return {
        type: "line",
        title: config.title,
        xKey: "month",
        series: [
          {
            name: "销售额",
            dataKey: "revenue",
          },
        ],
        data: rows,
      };
    }

    case "category_performance":
      return null;

    case "regional_performance":
      return null;
  }
}

async function main() {
  const question = "展示2018年1到6月的销售趋势";

  // 1. LLM 决定图表类型
  const config = await decideChart(question);

  console.log("Chart Config:");
  console.log(config);

  // 2. 查询真实数据并组装图表
  const chart = await buildChartData(config);

  console.log("Chart Data:");
  console.log(JSON.stringify(chart, null, 2));
}

main().catch(console.error);