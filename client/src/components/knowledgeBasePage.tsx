import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  FileText,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Upload,
  Trash2,
} from "lucide-react";
import { deleteKnowledgeDocument } from "../api/knowledge";

import {
  fetchKnowledgeDocuments,
  uploadKnowledgeDocument,
} from "../api/knowledge";
import type { KnowledgeDocument } from "../types/knowledge";

function formatFileSize(bytes: string) {
  const size = Number(bytes);

  if (!Number.isFinite(size)) return "-";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDocuments() {
      try {
        const result = await fetchKnowledgeDocuments();

        if (!cancelled) {
          setDocuments(result);
          setError("");
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError("Failed to load knowledge documents.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDocuments();

    // 每 2 秒检查一次文档索引状态
    const interval = setInterval(() => {
      void loadDocuments();
    }, 2000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const indexedCount = documents.filter(
    (doc) => doc.status === "indexed",
  ).length;

  const processingCount = documents.filter(
    (doc) => doc.status === "processing" || doc.status === "pending",
  ).length;

  async function handleUploadFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || uploading) return;

    setUploading(true);
    setError("");

    try {
      await uploadKnowledgeDocument(file);

      // 上传成功后重新查询 PostgreSQL 文档列表
      const result = await fetchKnowledgeDocuments();
      setDocuments(result);
    } catch (err) {
      console.error("Upload failed:", err);

      setError(
        err instanceof Error ? err.message : "Failed to upload document",
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDeleteDocument(id: string) {
    const confirmed = window.confirm(
      "确定删除该文档吗？对应的向量索引也会被删除。",
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      await deleteKnowledgeDocument(id);

      const result = await fetchKnowledgeDocuments();
      setDocuments(result);
    } catch (error) {
      console.error(error);
      window.alert("删除失败，请检查后端日志。");
    } finally {
      setDeletingId(null);
    }
  }

  function renderStatus(status: KnowledgeDocument["status"]) {
    switch (status) {
      case "indexed":
        return (
          <span className="knowledge-status indexed">
            <CheckCircle2 size={14} />
            Indexed
          </span>
        );

      case "processing":
      case "pending":
        return (
          <span className="knowledge-status processing">
            <LoaderCircle size={14} />
            {status === "pending" ? "Pending" : "Processing"}
          </span>
        );

      case "failed":
        return (
          <span className="knowledge-status failed">
            <AlertCircle size={14} />
            Failed
          </span>
        );
    }
  }

  return (
    <div className="knowledge-page">
      <div className="knowledge-page-header">
        <div>
          <h2>Knowledge Base</h2>
          <p>Manage your business knowledge documents</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.txt,.pdf,.docx"
          style={{ display: "none" }}
          onChange={handleUploadFile}
        />

        <button
          type="button"
          className="knowledge-upload-button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={14} strokeWidth={1.8} />
          <span>{uploading ? "Uploading..." : "Upload Document"}</span>
        </button>
      </div>

      <div className="knowledge-stats">
        <div className="knowledge-stat-card">
          <span>Total Documents</span>
          <strong>{documents.length}</strong>
        </div>

        <div className="knowledge-stat-card">
          <span>Indexed</span>
          <strong>{indexedCount}</strong>
        </div>

        <div className="knowledge-stat-card">
          <span>Processing</span>
          <strong>{processingCount}</strong>
        </div>
      </div>

      <div className="knowledge-documents">
        <div className="knowledge-documents-header">
          <div className="knowledge-documents-title">
            <BookOpen size={18} />
            <h3>Documents</h3>
          </div>

          <span>{documents.length} files</span>
        </div>

        {loading ? (
          <div className="knowledge-empty">
            <LoaderCircle size={20} className="chart-spinner" />
            <span>Loading documents...</span>
          </div>
        ) : error ? (
          <div className="knowledge-empty knowledge-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="knowledge-empty">
            <BookOpen size={28} />
            <strong>No documents yet</strong>
            <span>Your uploaded documents will appear here.</span>
          </div>
        ) : (
          <div className="knowledge-document-list">
            {documents.map((doc) => (
              <div className="knowledge-document-item" key={doc.id}>
                <div className="knowledge-document-icon">
                  <FileText size={20} />
                </div>

                <div className="knowledge-document-info">
                  <span className="knowledge-document-name">
                    {doc.filename}
                  </span>

                  <span className="knowledge-document-meta">
                    {doc.file_type.toUpperCase()}
                    {" · "}
                    {formatFileSize(doc.file_size)}
                    {" · "}
                    {doc.chunk_count} chunks
                  </span>

                  {doc.status === "failed" && doc.error_message && (
                    <span className="knowledge-document-error">
                      {doc.error_message}
                    </span>
                  )}
                </div>

                <div className="knowledge-document-actions">
                  {renderStatus(doc.status)}

                  <button
                    type="button"
                    className="knowledge-delete-button"
                    onClick={() => handleDeleteDocument(doc.id)}
                    disabled={
                      deletingId === doc.id ||
                      doc.status === "processing" ||
                      doc.status === "pending"
                    }
                    title="Delete document"
                    aria-label={`Delete ${doc.filename}`}
                  >
                    {deletingId === doc.id ? (
                      <LoaderCircle size={15} className="chart-spinner" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
