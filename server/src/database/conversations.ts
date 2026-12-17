
import { db } from "./db.js";

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export async function getConversations() {
  const result = await db.query<Conversation>(
    `SELECT id, title, created_at, updated_at
     FROM conversations
     ORDER BY updated_at DESC`
  );

  return result.rows;
}

export async function createConversation(
  id: string,
  title = "New Chat"
) {
  const result = await db.query<Conversation>(
    `INSERT INTO conversations (id, title)
     VALUES ($1, $2)
     RETURNING id, title, created_at, updated_at`,
    [id, title]
  );

  return result.rows[0];
}

export async function getConversation(id: string) {
  const result = await db.query<Conversation>(
    `SELECT id, title, created_at, updated_at
     FROM conversations
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function updateConversationTitle(
  id: string,
  title: string
) {
  const result = await db.query<Conversation>(
    `UPDATE conversations
     SET title = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING id, title, created_at, updated_at`,
    [id, title]
  );

  return result.rows[0] ?? null;
}

export async function deleteConversation(
  conversationId: string,
): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM conversations
     WHERE id = $1`,
    [conversationId],
  );

  return (result.rowCount ?? 0) > 0;
}