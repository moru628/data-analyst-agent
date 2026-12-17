
import { embedQuery } from "./embed.js";
import { getKnowledgeCollection } from "./vectorStore.js";

export interface RetrievedDocument {
  id: string;
  content: string;
  source: string;
  chunkIndex: number;
  documentId?: string;
  pageNumber?: number;
  distance: number | null;
}

export async function searchDocuments(
  query: string,
  topK = 3
): Promise<RetrievedDocument[]> {
  // 1. 将用户问题转换为向量
  const queryEmbedding = await embedQuery(query);

  // 2. 获取 ChromaDB Collection
  const collection = await getKnowledgeCollection();

  // 3. 根据问题向量检索相似文档
  const result = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: topK, //知识库中检索出相关性排名最靠前的 K 个结果,Top-K = 3
    include: ["documents", "metadatas", "distances"], 
    //chromadb除了返回ID，还要返回documents chunk的原始文本，metadataschunk的来源，索引和页码，distances查询向量与匹配chunk向量之间的距离
  });
//返回result的数据结构
//   const result = {
//   ids: [
//     [
//       "doc-001-0",
//       "doc-001-2",
//       "doc-002-1"
//     ]
//   ],

//   documents: [
//     [
//       "退款申请需要两个工作日审核",
//       "客户可以在订单页面申请退款",
//       "商品发货后通常三天内送达"
//     ]
//   ],

//   metadatas: [
//     [
//       {
//         source: "refund.pdf",
//         chunkIndex: 0,
//         pageNumber: 1
//       },
//       {
//         source: "refund.pdf",
//         chunkIndex: 2,
//         pageNumber: 2
//       },
//       {
//         source: "shipping.pdf",
//         chunkIndex: 1,
//         pageNumber: 3
//       }
//     ]
//   ],

//   distances: [
//     [0.12, 0.29, 0.83]
//   ]
// };

  // 4. 提取第一组查询结果
  const ids = result.ids[0] ?? [];
  const documents = result.documents?.[0] ?? [];
  const metadatas = result.metadatas?.[0] ?? [];
  const distances = result.distances?.[0] ?? [];

  //将chrmadb字段分组查询的结果，重新组装成chunk组织的对象数组
  return ids.map((id, index) => {
    const metadata = metadatas[index];

    return {
      id,
      content: documents[index] ?? "",
      source: String(metadata?.source ?? "unknown"),
      chunkIndex: Number(metadata?.chunkIndex ?? -1),
      // PostgreSQL 文档 ID
      documentId:
        typeof metadata?.documentId === "string"
          ? metadata.documentId
          : undefined,
          
      // PDF 原始页码
      pageNumber:
        typeof metadata?.pageNumber === "number"
          ? metadata.pageNumber
          : undefined,
      distance: distances[index] ?? null,
    };
  });
}
