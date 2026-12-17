import { ChromaClient } from "chromadb";
import "dotenv/config";
import type { EmbeddedChunk } from "./embed.js";

const client = new ChromaClient({
  host: process.env.CHROMA_HOST || "localhost",
  port: Number(process.env.CHROMA_PORT || 8000),
  ssl: process.env.CHROMA_SSL === "true",
});

// 获取知识库 Collection
export async function getKnowledgeCollection() {
  return client.getOrCreateCollection({
    name: "olist_business_knowledge",
    embeddingFunction: null,
  }); //如果collection存在，就获取它，如果不存在就创建它
}

// 将 Chunk 写入 ChromaDB
export async function addDocuments(chunks: EmbeddedChunk[]) {
  if (chunks.length === 0) {
    return 0;
  }

  const collection = await getKnowledgeCollection(); //collection可以理解为chromaDB中的一组向量记录，类似postgreSQL中的Table

  await collection.upsert({
    //chromaDB写入数据的核心操作
    ids: chunks.map((chunk) => chunk.id),

    documents: chunks.map((chunk) => chunk.content),

    embeddings: chunks.map((chunk) => chunk.embedding),

    metadatas: chunks.map((chunk) => ({
      source: chunk.source,
      chunkIndex: chunk.chunkIndex,
      ...(chunk.documentId
        ? { documentId: chunk.documentId } //documentId和pageNumber为了pdf文件的分割
        : {}),
      ...(chunk.pageNumber !== undefined
        ? { pageNumber: chunk.pageNumber }
        : {}),
    })),
    //最终存入chromadb的数据格式：平行数组组织数据
    //     {
    //   ids: [
    //     "doc-001-0",
    //     "doc-001-1"
    //   ],

    //   documents: [
    //     "退款申请需要两个工作日审核",
    //     "退款资金将原路返回"
    //   ],

    //   embeddings: [
    //     [0.12, 0.35, -0.21],
    //     [0.45, -0.18, 0.67]
    //   ],

    //   metadatas: [
    //     {
    //       source: "refund.pdf",
    //       chunkIndex: 0,
    //       documentId: "doc-001",
    //       pageNumber: 1
    //     },
    //     {
    //       source: "refund.pdf",
    //       chunkIndex: 1,
    //       documentId: "doc-001",
    //       pageNumber: 2
    //     }
    //   ]
    // }
  });

  return chunks.length;
}

// 删除某份新上传文档的全部 Chunk
export async function deleteDocumentVectors(documentId: string) {
  const collection = await getKnowledgeCollection();

  await collection.delete({
    where: {
      documentId,
    },
  });
}
