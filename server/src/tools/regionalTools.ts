import { tool } from "@langchain/core/tools";
import { z } from "zod";

import {
  getRegionalPerformance
} from "../analytics/regional.js";


export const regionalPerformanceTool = tool(
  async ({ limit }) => {
    const data = await getRegionalPerformance(limit);

    return data;
  },
  {
    name: "get_regional_performance",

    description:
      "Get the top cities ranked by revenue, including state, city, revenue, order count, and unique customer count. Use this tool for questions about geographic or regional sales performance.",

    schema: z.object({
      limit: z
        .number()
        .int()
        .positive()
        .default(10)
        .describe("Number of top cities to return"),
    }),
  }
);