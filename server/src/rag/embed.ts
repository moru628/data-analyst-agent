import "dotenv/config";
import OpenAI from "openai";

import type { DocumentChunk } from "./chunkDocuments.js";

const client = new OpenAI({
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export interface EmbeddedChunk extends DocumentChunk {
  embedding: number[];
}

// 每批最多发送 10 个 Chunk
const BATCH_SIZE = 10;

export async function embedDocuments(
  chunks: DocumentChunk[],
): Promise<EmbeddedChunk[]> {
  const results: EmbeddedChunk[] = [];

  // 每次取出最多 10 个 Chunk
  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);

    console.log(
      `正在生成 Embedding：${i + 1}-${i + batch.length}/${chunks.length}`,
    );

    // 提取当前批次的文本
    const texts = batch.map((chunk) => chunk.content);
    //返回的是一个string[]结构
    // [
    //   "用户可以在订单完成后申请退款。",
    //   "退款申请需要在两个工作日内完成审核。",
    //   "退款成功后，资金将原路返回。"
    // ]

    // 调用阿里云百炼 Embedding API
    const response = await client.embeddings.create({
      model: "text-embedding-v4",
      input: texts, //embedding模型会分别处理每个字符串，生成数值向量
    });

    //返回的response.data
    //     response.data = [
    //   { index: 0, embedding: [0.12, -0.35, ...] }, //index为标识该向量对应本次输入数组中的第几个文本
    //   { index: 1, embedding: [0.67, 0.42, ...] },  //embedding为该文本生成的数值向量
    //   { index: 2, embedding: [-0.51, 0.23, ...] }
    // ];

    // 根据 index 将返回向量对应到原始 Chunk
    const embeddings = new Map(
      response.data.map((item) => [item.index, item.embedding]),
    );
    //  [
    //   [0, [0.12, -0.35, 0.81]],
    //   [1, [-0.21, 0.67, 0.14]],
    //   [2, [0.45, 0.18, -0.72]]
    // ]

    //转换为Map
    // Map {
    //   0 => [0.12, -0.35, 0.81],
    //   1 => [-0.21, 0.67, 0.14],
    //   2 => [0.45, 0.18, -0.72]
    // }
    //可通过embeddings.get(0)获得[0.12, -0.35, 0.81]

    // 合并当前批次的 Chunk 和向量
    const embeddedBatch = batch.map((chunk, index) => {
      const embedding = embeddings.get(index);

      if (!embedding) {
        throw new Error(`Missing embedding for chunk ${chunk.id}`);
      }

      return {
        ...chunk,
        embedding,
      };
      //得到拼接结果
      // EmbeddedChunk
      // {
      //   id: "doc-001-0",
      //   content: "退款政策",
      //   source: "report.pdf",
      //   chunkIndex: 0,
      //   documentId: "doc-001",
      //   pageNumber: 1,

      //   // 新增向量
      //   embedding: [0.12, -0.35, 0.81]
      // }
    });

    // 把当前批次结果加入总数组
    results.push(...embeddedBatch);
  }

  return results;
}

//生成用户问题的向量
export async function embedQuery(query: string): Promise<number[]> {
  const response = await client.embeddings.create({
    model: "text-embedding-v4",
    input: query,
  });

  const embedding = response.data[0]?.embedding;

  if (!embedding) {
    throw new Error("Failed to generate query embedding");
  }

  return embedding;
}
