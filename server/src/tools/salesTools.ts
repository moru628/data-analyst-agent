import {tool} from "@langchain/core/tools"
import z from "zod"
import { getSalesOverview,getMonthlySalesTrend } from "../analytics/sales.js"

export const salesOverviewTool = tool(
  async ({ startTime, endTime }) => {
    const data = await getSalesOverview(
      startTime ?? null,
      endTime ?? null
    );

    return data;
  },
  {
    name: "get_sales_overview",

    description: `
      Get the overall sales performance,
      including total revenue, total orders,
      and average order value.

      Supports filtering by startTime and endTime.
      Use this tool when users ask about overall
      sales performance within a specific date range
      or across all available data.

      Dates must use YYYY-MM-DD format.
    `,

    schema: z.object({
      startTime: z.string().nullable().optional()
        .describe("Start date in YYYY-MM-DD format"),

      endTime: z.string().nullable().optional()
        .describe("End date in YYYY-MM-DD format"),
    }),
  }
);

// export const monthlySalesTrendTool = tool(
//   async () => {
//     const data = await getMonthlySalesTrend();

//     return data;
//   },
//   {
//     name: "get_monthly_sales_trend",

//     description:
//       "Get monthly sales performance including revenue and order count by month. Use this tool for questions about sales trends or changes over time.",

//     schema: z.object({}),
//   }
// );

export const monthlySalesTrendTool = tool(
  async ({startTime, endTime}) => {
    const result = await getMonthlySalesTrend(startTime, endTime);

    return JSON.stringify(result)
  },
  {
    name: "get_monthly_sales_trend",

    description:
      "Get monthly sales revenue and order trends. " +
      "Supports filtering by start and end dates. " +
      "Use this tool when users ask about monthly sales trends.",

    schema: z.object({ //给LLM看的工具参数说明
      startTime: z
        .string()
        .nullable()
        .describe(
          "Start date in YYYY-MM-DD format. Use null if not specified."
        ),

      endTime: z
        .string()
        .nullable()
        .describe(
          "End date in YYYY-MM-DD format, inclusive. Use null if not specified."
        ),
    }),
  }
);