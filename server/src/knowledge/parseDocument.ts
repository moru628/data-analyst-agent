import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";

import type { KnowledgeDocument } from "../rag/loadDocuments.js";

interface ParseDocumentInput {
  documentId: string;
  filename: string;
  storagePath: string;
}

export async function parseDocument({
  documentId,
  filename,
  storagePath,
}: ParseDocumentInput): Promise<KnowledgeDocument[]> {
  const extension = path.extname(filename).toLowerCase();

  // Markdown / TXT
  if (extension === ".md" || extension === ".txt") {
    const content = await fs.readFile(storagePath, "utf-8"); //markdown和txt文件本质可以直接作为文本读取
    //fs.readFile() 是 Node.js 提供的文件读取方法
    //"utf-8" 表示按照 UTF-8 编码将文件内容解码为字符串
    //读取结果：content ="# 退款政策\n\n用户可以在订单完成后申请退款。\n\n## 退款流程\n\n1. 提交退款申请\n2. 系统审核\n3. 完成退款";

    return [
      {
        content,
        source: filename,
        documentId,
      },
    ];
  }

  // DOCX
  if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      //docx不是纯文本文件，时用mammoth读取，并提取其中的原始文字
      path: storagePath,
    });

    return [
      {
        content: result.value, //result.value得到类似："退款政策\n\n用户可以在订单完成后申请退款。\n\n退款流程\n\n提交退款申请\n\n系统审核\n\n完成退款"
        source: filename,
        documentId,
      },
    ];
  }

  // PDF
  if (extension === ".pdf") {
    const { getDocument } = await import(
      "pdfjs-dist/legacy/build/pdf.mjs" //引入pdf解析库
    );

    const buffer = await fs.readFile(storagePath); //读取pdf文件的字节数据

    const loadingTask = getDocument({
      data: new Uint8Array(buffer), //将文件字节传入PDF.js
      useSystemFonts: true, //允许使用系统字体
      disableFontFace: true, //禁止通过FontFace API加载字体的方式
    });

    const pdf = await loadingTask.promise; //等待PDF.js完成文档加载，获得文档操作对象
    //     pdf = {
    //   numPages: 3,

    //   getPage: async (pageNumber) => {
    //     // 返回指定页面对象
    //   },

    //   getMetadata: async () => {
    //     // 返回文档元数据
    //   },

    //   getOutline: async () => {
    //     // 获取文档书签大纲
    //   },

    //   destroy: async () => {
    //     // 释放文档资源
    //   }
    // }

    const pages: KnowledgeDocument[] = [];

    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        //遍历pdf的每一页
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent(); //提取每一页的文本，返回一个包含文本项的对象

        //textContent.items的简化结构：
        // [
        //   {
        //   str: "退款政策",
        //   dir: "ltr",
        //   width: 72,
        //   height: 18,
        //   fontName: "g_font1",
        //   transform: [18, 0, 0, 18, 50, 750],
        //   hasEOL: true
        // },
        //   { str: "用户可以在订单完成后申请退款。" },
        //   { str: "退款申请需要经过系统审核。" }
        // ]
        const content = textContent.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");

        //处理后："退款政策 用户可以在订单完成后申请退款。 退款申请需要经过系统审核。"
        if (content.trim()) {
          pages.push({
            //将每一页的数据加入到pages数组
            content,
            source: filename,
            documentId,
            pageNumber,
          });
        }

        page.cleanup();
      }
    } finally {
      await pdf.destroy();
    }

    return pages;
  }

  throw new Error(`Unsupported document type: ${extension}`);
}
