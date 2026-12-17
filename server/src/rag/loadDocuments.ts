
import fs from "node:fs/promises";
import path from "node:path";

export interface KnowledgeDocument {
  content: string;
  source: string;
  documentId?:string; //关联postgreSql中的文档UUID
  pageNumber?:number; //记录pdf原始页码
}

export async function loadDocuments(): Promise<KnowledgeDocument[]> {
  // 1. 获取知识库文件夹的路径
  const documentsDir = path.join(
    process.cwd(),
    "documents"
  );

  // 2. 读取文件夹中的文件名
  const files = await fs.readdir(documentsDir); //获取["olist_data_dictionary.md","delivery_policy.md","customer_satisfaction_guidelines.md"]

  // 3. 只保留 Markdown 文件
  const markdownFiles = files.filter((file) =>
    file.endsWith(".md")
  );

  // 4. 逐个读取 Markdown 文件内容
  const documents = await Promise.all(
    markdownFiles.map(async (file) => {
      const filePath = path.join(documentsDir, file);

      const content = await fs.readFile(
        filePath,
        "utf-8"
      );

      return {
        content,
        source: file,
      };
    })
  );
  //最终返回的数据结构类似：
//  [
//   {
//     source: "olist_data_dictionary.md",
//     content: "# Olist 电商数据字典与分析口径\n..."
//   },
//   {
//     source: "delivery_policy.md",
//     content: "# 电商物流履约与延迟订单处理规范\n..."
//   },
//   {
//     source: "customer_satisfaction_guidelines.md",
//     content: "# 客户满意度分析与评价处理规范\n..."
//   }
// ]

  return documents;
}
