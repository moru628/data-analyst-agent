import { tool } from "@langchain/core/tools";
import { z } from "zod";

import {
  getReviewPerformance
} from "../analytics/review.js";


export const reviewPerformanceTool = tool(
  async () => {
    const data = await getReviewPerformance();

    return data;
  },
  {
    name: "get_review_performance",

    description:
      "Get customer review performance including average review score, total review count, reviews with comments, comment rate, and review score distribution. Use this tool for questions about customer ratings, reviews, or satisfaction.",

    schema: z.object({}),
  }
);