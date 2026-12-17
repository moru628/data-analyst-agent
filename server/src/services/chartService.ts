
import type { ChartConfig } from "../agent/chartAgent.js";
import { getMonthlySalesTrend } from "../analytics/sales.js";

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

// export async function buildChartData(
//   config: ChartConfig
// ): Promise<ChartData | null> {
//   if (!config.shouldShowChart) {
//     return null;
//   }

//   switch (config.dataSource) {
//     case "monthly_sales_trend": {
//       const rows = await getMonthlySalesTrend(
//           config.startTime,
//           config.endTime
//       );

//       return {
//         type: "line",
//         title: config.title,
//         xKey: "month",
//         series: [
//           {
//             name: "销售额",
//             dataKey: "revenue",
//           },
//         ],
//         data: rows,
//       };
//     }

//     case "category_performance":
//       return null;

//     case "regional_performance":
//       return null;
//   }
// }

interface MonthlySalesRow
  extends Record<string, string | number> {
  month: string;
  revenue: number;
  orders: number;
}

export function buildChartData(
  toolName: string,
  data: unknown
): ChartData | null {

  switch (toolName) {
    case "get_monthly_sales_trend": {

      if (!Array.isArray(data)) {
        return null;
      }

      const isValid = data.every(
        (row): row is MonthlySalesRow =>
          typeof row === "object" &&
          row !== null &&
          typeof row.month === "string" &&
          typeof row.revenue === "number" &&
          typeof row.orders === "number"
      );

      if (!isValid) {
        return null;
      }

      return {
        type: "line",
        title: "月度销售趋势",
        xKey: "month",
        series: [
          {
            name: "销售额",
            dataKey: "revenue",
          },
        ],
        data: data,
      };
    }

    default:
      return null;
  }
}

