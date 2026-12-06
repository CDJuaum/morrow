import { useState } from "react";
import { Archive, ChevronDown, ChevronRight, FileText, Inbox, Moon, PanelLeftClose, Send, Settings, Star, SquarePen, Sun, Tag, Trash2 } from "lucide-react";
import type { Account, Folder, MailState } from "../state/types";
import { unreadCount } from "../state/mail";
import { AccountDot, IconButton } from "./ui";

const FOLDERS: { id: Folder; label: string; icon: typeof Inbox }[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "starred", label: "Starred", icon: Star },
  { id: "drafts", label: "Drafts", icon: FileText },
  { id: "sent", label: "Sent", icon: Send },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "trash", label: "Trash", icon: Trash2 },
];

interface Props {
  state: MailState;
  collapsed: boolean;
  isDark: boolean;
  onView: (folder: Folder, accountId: string | null, label?: string) => void;
  onCompose: () => void;
  onSettings: () => void;
  onToggleTheme: () => void;
  onToggleCollapse: () => void;
}

export function Nav({ state, collapsed, isDark, onView, onCompose, onSettings, onToggleTheme, onToggleCollapse }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const { view, accountFilter, accounts, messages } = state;
  const isActive = (f: Folder, acc: string | null, label?: string) => view.folder === f && accountFilter === acc && view.label === label;

  const link = (f: Folder, label: string, Icon: typeof Inbox, acc: string | null, count = 0, lab?: string) => (
    <button key={`${f}${acc}${lab}`} type="button" className={`nav-link ${isActive(f, acc, lab) ? "active" : ""}`} onClick={() => onView(f, acc, lab)} title={collapsed ? label : undefined}>
      <Icon size={16} strokeWidth={1.75} />
      {!collapsed && <span className="grow">{label}</span>}
      {!collapsed && count > 0 && <span className="count">{count}</span>}
    </button>
  );

  return (
    <nav className="nav" aria-label="Mailboxes">
      <div className="nav-brand">
        <img src="/logo-mark-white.png" className="logo-dark" alt="Morrow" />
        <img src="/logo-mark-black.png" className="logo-light" alt="Morrow" />
        {!collapsed && <span className="grow">Morrow</span>}
        {!collapsed && <IconButton label="Collapse sidebar" onClick={onToggleCollapse}><PanelLeftClose size={16} /></IconButton>}
      </div>
      <button type="button" className="compose-btn" onClick={onCompose} title="Compose (c)">
        <SquarePen size={16} strokeWidth={1.75} />{!collapsed && "Compose"}
      </button>

      <div className="nav-scroll">
        {FOLDERS.map((f) => link(f.id, f.id === "inbox" ? "Unified inbox" : f.label, f.icon, null, f.id === "inbox" ? unreadCount(messages) : 0))}

        {!collapsed && <div className="nav-heading">Accounts</div>}
        {accounts.map((a: Account) => {
          const expanded = open[a.id] && !collapsed;
          return (
            <div key={a.id}>
              <div className="nav-acct-row">
                <button type="button" className={`nav-link ${isActive("inbox", a.id) ? "active" : ""}`} onClick={() => onView("inbox", a.id)} title={collapsed ? `${a.name} (${a.address})` : a.address}>
                  <AccountDot account={a} size={collapsed ? 10 : 8} />
                  {!collapsed && <span className="grow">{a.name}</span>}
                  {!collapsed && unreadCount(messages, a.id) > 0 && <span className="count">{unreadCount(messages, a.id)}</span>}
                </button>
                {!collapsed && (
                  <button type="button" className="chev" aria-label={`${expanded ? "Collapse" : "Expand"} ${a.name}`} aria-expanded={!!expanded} onClick={() => setOpen({ ...open, [a.id]: !open[a.id] })}>
                    {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                )}
              </div>
              {expanded && (
                <div className="nav-sub">
                  {FOLDERS.filter((f) => f.id !== "starred").map((f) => link(f.id, f.label, f.icon, a.id))}
                  <div className="nav-sub-heading">{a.provider === "gmail" ? "Labels" : "Folders"}</div>
                  {a.labels.map((l) => link("inbox", l, Tag, a.id, 0, l))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="nav-foot">
        <button type="button" className="nav-link" onClick={onSettings} title="Settings"><Settings size={16} strokeWidth={1.75} />{!collapsed && <span className="grow">Settings</span>}</button>
        <IconButton label={isDark ? "Switch to light theme" : "Switch to dark theme"} onClick={onToggleTheme}>{isDark ? <Sun size={16} /> : <Moon size={16} />}</IconButton>
      </div>
    </nav>
  );
}
