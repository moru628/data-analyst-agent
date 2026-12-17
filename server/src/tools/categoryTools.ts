import { tool } from "@langchain/core/tools";
import { z } from "zod";

import {
  getCategoryPerformance
} from "../analytics/category.js";


export const categoryPerformanceTool = tool(
  async ({ limit }) => {
    const data = await getCategoryPerformance(limit);

    return data;
  },
  {
    name: "get_category_performance",

    description:
      "Get the top product categories ranked by revenue, including revenue, order count, and average product price. Use this tool for questions about product category performance.",

    schema: z.object({
      limit: z
        .number()
        .int()
        .positive()
        .default(10)
        .describe("Number of top product categories to return"),
    }),
  }
);