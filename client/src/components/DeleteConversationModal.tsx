import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./DeleteConversationModal.css";

type Props = { title: string; deleting: boolean; onClose: () => void; onConfirm: () => void };
export default function DeleteConversationModal({ title, deleting, onClose, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = overflow; };
  }, []);
  return createPortal(
    <dialog ref={ref} className="conversation-delete-dialog" aria-labelledby="delete-chat-title" aria-describedby="delete-chat-description" onCancel={(e) => { e.preventDefault(); if (!deleting) onClose(); }}>
      <button className="delete-chat-close" aria-label="关闭" disabled={deleting} onClick={onClose}>×</button>
      <h2 id="delete-chat-title">确认删除</h2>
      <p id="delete-chat-description">{title}</p>
      <div className="delete-chat-actions">
        <button autoFocus disabled={deleting} onClick={onClose}>取消</button>
        <button className="delete-chat-confirm" disabled={deleting} onClick={onConfirm}>{deleting ? "删除中" : "删除会话"}</button>
      </div>
    </dialog>, document.body,
  );
}
