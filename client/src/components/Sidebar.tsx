
import { useEffect, useRef, useState } from "react";

import {
  ChartNoAxesCombined,
  SquarePen,
  Search,
  MessageSquare,
  PanelLeftClose,
  BookOpen,
  MoreHorizontal,
  Trash2,
} from "lucide-react";

import type { Conversation } from "../types/chat";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  activePage: "chat" | "knowledge";
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onOpenKnowledgeBase: () => void;
  onCollapse: () => void;
  onDelete: (id: string) => void;
}

export default function Sidebar({
  conversations,
  activeId,
  activePage,
  onNewChat,
  onSelect,
  onOpenKnowledgeBase,
  onCollapse,
  onDelete,
}: SidebarProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  // 点击菜单外部时关闭菜单
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleToggleMenu(id: string) {
    setOpenMenuId((current) => (current === id ? null : id));
  }

  function handleDelete(id: string) {
    setOpenMenuId(null);
    onDelete(id);
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <ChartNoAxesCombined size={20} />
          <span>Data Analyst</span>
        </div>

        <button
          className="icon-button"
          onClick={onCollapse}
          title="Collapse sidebar"
        >
          <PanelLeftClose size={19} />
        </button>
      </div>

      <button className="new-chat" onClick={onNewChat}>
        <SquarePen size={18} />
        <span>New Chat</span>
      </button>

      <button
        className={
          "sidebar-knowledge-button" +
          (activePage === "knowledge" ? " active" : "")
        }
        onClick={onOpenKnowledgeBase}
      >
        <BookOpen size={18} />
        <span>Knowledge Base</span>
      </button>

      <div className="sidebar-search">
        <Search size={17} />
        <span>Search chats</span>
      </div>

      <div className="sidebar-section-label">
        RECENT CHATS
      </div>

      <nav className="conversation-list">
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={
              "conversation-item-wrapper" +
              (activePage === "chat" &&
              activeId === conversation.id
                ? " active"
                : "")
            }
          >
            <button
              className="conversation-item"
              onClick={() => onSelect(conversation.id)}
            >
              <MessageSquare size={16} />
              <span>{conversation.title}</span>
            </button>

            <div
              className="conversation-menu-wrapper"
              ref={
                openMenuId === conversation.id
                  ? menuRef
                  : null
              }
            >
              <button
                type="button"
                className="conversation-more-button"
                title="More options"
                aria-label={`More options for ${conversation.title}`}
                aria-expanded={openMenuId === conversation.id}
                onClick={() => handleToggleMenu(conversation.id)}
              >
                <MoreHorizontal size={18} />
              </button>

              {openMenuId === conversation.id && (
                <div className="conversation-dropdown">
                  <button
                    type="button"
                    className="conversation-delete-button"
                    onClick={() => handleDelete(conversation.id)}
                  >
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {conversations.length === 0 && (
          <p className="empty-sidebar">
            No conversations yet
          </p>
        )}
      </nav>

      <div className="sidebar-footer">
        E-commerce Analytics
      </div>
    </aside>
  );
}
