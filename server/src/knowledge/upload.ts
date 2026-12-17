
import multer from "multer";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import "dotenv/config";

export const uploadDir = path.resolve(
  process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads")
);

mkdirSync(uploadDir, { recursive: true });

// 获取文件名，兼容 Windows 和 Linux 路径
export function getStorageFilename(storagePath: string): string {
  const filename = path.posix.basename(
    storagePath.replace(/\\/g, "/")
  );

  if (!filename || filename === "." || filename === "..") {
    throw new Error("Invalid storage path");
  }

  return filename;
}

// 根据当前运行环境生成实际文件路径
export function resolveStoragePath(storagePath: string): string {
  const filename = getStorageFilename(storagePath);

  return path.join(uploadDir, filename);
}

const allowedExtensions = new Set([
  ".md",
  ".txt",
  ".pdf",
  ".docx",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${randomUUID()}${extension}`);
  },
});

export const uploadKnowledgeFile = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.has(extension)) {
      callback(new Error("Unsupported file type"));
      return;
    }

    callback(null, true);
  },
}).single("file");
