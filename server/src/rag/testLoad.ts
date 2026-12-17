
import { loadDocuments } from "./loadDocuments.js";

async function main() {
  const documents = await loadDocuments();

  console.log("文档总数：", documents.length);

  for (const document of documents) {
    console.log("------------------------");
    console.log("文件名称：", document.source);
    console.log("内容长度：", document.content.length);
    console.log(
      "内容预览：",
      document.content.slice(0, 150)
    );
  }
}

main().catch(console.error);
