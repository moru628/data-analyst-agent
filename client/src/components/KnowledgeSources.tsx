import { useState } from "react";
import {
  BookOpen,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { KnowledgeSource } from "../types/chat";

interface KnowledgeSourcesProps {
  sources: KnowledgeSource[];
}

export default function KnowledgeSources({
  sources,
}: KnowledgeSourcesProps) {
  const [expandedFile, setExpandedFile] = useState<string | null>(null);

  if (sources.length === 0) return null;

  // 1. 按文件分组，保留原来的展示结构
  const groupedSources = sources.reduce<Record<string, KnowledgeSource[]>>(
    (acc, item) => {
      // 优先使用 documentId，避免同名文件被错误合并
      const fileKey = item.documentId ?? item.source;

      (acc[fileKey] ??= []).push(item);

      return acc;
    },
    {},
  );

  const files = Object.entries(groupedSources);

  return (
    <div className="knowledge-sources">
      <div className="knowledge-sources-header">
        <div className="knowledge-sources-title">
          <BookOpen size={16} />
          <span>参考知识库</span>
        </div>

        <span className="knowledge-sources-count">
          {files.length} 个文件
        </span>
      </div>

      <div className="knowledge-sources-list">
        {files.map(([fileKey, chunks]) => {
          const fileName = chunks[0]?.source ?? "Unknown document";

          const isExpanded = expandedFile === fileKey;

          // 2. 按 chunkIndex 排序
          const sortedChunks = [...chunks].sort(
            (a, b) => a.chunkIndex - b.chunkIndex,
          );

          // 3. PDF 按页码分组
          const groupedPages = sortedChunks.reduce<
            Record<string, KnowledgeSource[]>
          >((acc, chunk) => {
            const pageKey =
              chunk.pageNumber !== undefined
                ? String(chunk.pageNumber)
                : "unknown";

            (acc[pageKey] ??= []).push(chunk);

            return acc;
          }, {});

          const pages = Object.entries(groupedPages).sort(
            ([pageA], [pageB]) => {
              if (pageA === "unknown") return 1;
              if (pageB === "unknown") return -1;

              return Number(pageA) - Number(pageB);
            },
          );

          return (
            <div className="knowledge-source-card" key={fileKey}>
              <button
                type="button"
                className="knowledge-source-button"
                onClick={() =>
                  setExpandedFile(isExpanded ? null : fileKey)
                }
                aria-expanded={isExpanded}
              >
                <FileText size={16} />

                <div className="knowledge-source-info">
                  <span className="knowledge-source-name">
                    {fileName}
                  </span>

                  <span className="knowledge-source-meta">
                    {chunks.length} 个参考片段
                    {fileName.toLowerCase().endsWith(".pdf") &&
                      pages.some(([page]) => page !== "unknown") &&
                      ` · ${pages.filter(([page]) => page !== "unknown").length} 个参考页`}
                  </span>
                </div>

                {isExpanded ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>

              {isExpanded && (
                <div className="knowledge-source-chunks">
                  {pages.map(([pageNumber, pageChunks]) => (
                    <div
                      className="knowledge-source-page"
                      key={pageNumber}
                    >
                      {/* PDF 有页码时显示页码标题 */}
                      {pageNumber !== "unknown" && (
                        <div className="knowledge-source-page-title">
                          <FileText size={14} />
                          <span>Page {pageNumber}</span>
                        </div>
                      )}

                      {/* 当前页对应的 Chunk */}
                      {pageChunks.map((chunk) => (
                        <div
                          className="knowledge-source-chunk"
                          key={`${fileKey}-${chunk.chunkIndex}`}
                        >
                          <span className="knowledge-chunk-label">
                            片段 {chunk.chunkIndex + 1}
                          </span>

                          <p>{chunk.content}</p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
