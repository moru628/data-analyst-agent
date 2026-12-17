
import { tool } from "@langchain/core/tools";
import { z } from "zod";

import { searchDocuments } from "../rag/retrieve.js";

export const knowledgeSearchTool = tool(
  async ({ query }) => {
    // 1. 调用 RAG 检索函数
    const documents = await searchDocuments(query, 3);

    // 2. 返回检索结果
    return JSON.stringify({
      query,
      results: documents.map((doc) => ({
        content: doc.content,
        source: doc.source,
        chunkIndex: doc.chunkIndex,
        documentId: doc.documentId,
        pageNumber: doc.pageNumber,
      })),
    });
  },
  {
    name: "search_business_knowledge",

description:
  "Search the dynamically updated business knowledge base " +
  "for information contained in uploaded documents. " +
  "Use this tool when the user asks about company policies, " +
  "business rules, internal documentation, terminology, " +
  "or other document-based knowledge. " +
  "The knowledge base may contain newly uploaded documents. " +
  "This tool retrieves relevant document passages but does " +
  "not calculate actual sales or order metrics.",

    schema: z.object({
      query: z
        .string()
        .describe(
          "The business question or knowledge to search for"
        ),
    }),
  }
);
