import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import type { KnowledgeDocument } from "./loadDocuments.js";

export interface DocumentChunk {
  id: string;
  content: string;//如果是pdf文件 content为对应pageNumber的内容，如果是md文件，content对应文件内容
  source: string;
  chunkIndex: number;
  documentId?: string;
  pageNumber?: number;
}

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 100,
  separators: ["\n\n", "\n", "。", "，", " ", ""],
});

export async function chunkDocuments(
  documents: KnowledgeDocument[],
): Promise<DocumentChunk[]> {
  const allChunks: DocumentChunk[] = [];

  //为同一个documentId的多个PDF页面
  //维护连续的chunkIndex
  const nextIndex = new Map<string, number>();//存储键值对的数据结构
  //nextIndex.set("pdf-001", 3);
  //nextIndex.set("pdf-002", 5);
  //map保存的数据可以理解为{"pdf-001": 3,"pdf-002": 5}

  for (const document of documents) {
    // 1. 将当前文档切分为多个文本块
    const chunks = await splitter.splitText(document.content);

    const key = document.documentId ?? document.source;
    const startIndex = nextIndex.get(key) ?? 0; //每页的初始chunkIndex的值
    //在pdf文档的情况下：startIndex其实是每页的初始chunkIndex的值 
    // 比如第一页的第一个chunkIndex为0 通过遍历完chunks获取到最后一个chunkIndex为3 
    // 遍历第二个document也就是第二页 通过nextIndex.get 获取到startIndex也就是第二页的第一个chunkIndex也就是3
    //确保一个pdf文档下分割后的chunk是连续的

    // 2. 给每个 Chunk 添加来源和唯一 ID
    const documentChunks = chunks.map((content, index): DocumentChunk => {
      const chunkIndex = startIndex + index;//赋予每个chunk不同的标识

      return {
        id: document.documentId
          ? `${document.documentId}-${chunkIndex}`
          : `${document.source}-${chunkIndex}`,
        content,
        source: document.source,
        chunkIndex,
        documentId: document.documentId,
        pageNumber: document.pageNumber,
      };
    });
    nextIndex.set(key, startIndex + chunks.length);

    // 3. 合并到总 Chunk 数组
    allChunks.push(...documentChunks);
  }

  return allChunks;
}
