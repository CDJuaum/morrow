import { forwardRef, type MouseEvent } from "react";
import { Archive, ArrowDownUp, Check, MailOpen, Mail, Menu, Paperclip, PanelLeftClose, Search, Star, Trash2, X } from "lucide-react";
import type { Account, MailState, Message, Sort } from "../state/types";
import type { Action } from "../state/mail";
import { accountOf, listDate, preview } from "../lib";
import { AccountDot, IconButton } from "./ui";

const TITLES: Record<string, string> = { inbox: "Inbox", starred: "Starred", drafts: "Drafts", sent: "Sent", archive: "Archive", trash: "Trash" };
const SORTS: { value: Sort; label: string }[] = [{ value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" }, { value: "sender", label: "Sender A–Z" }];

interface Props {
  state: MailState;
  list: Message[];
  dispatch: (a: Action) => void;
  onOpen: (id: string) => void;
  onContext: (e: MouseEvent, id: string) => void;
  onMenu: () => void;
  onCollapse: () => void;
  showMenu: boolean;
}

export const MessageList = forwardRef<HTMLInputElement, Props>(function MessageList({ state, list, dispatch, onOpen, onContext, onMenu, onCollapse, showMenu }, searchRef) {
  const { accounts, view, accountFilter, multi, selectedId, unreadOnly, sort, query } = state;
  const scope = accountFilter ? accounts.find((a) => a.id === accountFilter)?.name : "All accounts";
  const title = view.label ?? (view.folder === "inbox" && !accountFilter ? "Unified inbox" : TITLES[view.folder]);
  const showAccount = accounts.length > 1;

  const click = (e: MouseEvent, id: string) => {
    if (e.shiftKey) return dispatch({ type: "rangeMulti", id, visibleIds: list.map((m) => m.id) });
    if (e.ctrlKey || e.metaKey) return dispatch({ type: "toggleMulti", id });
    if (multi.length) dispatch({ type: "clearMulti" });
    onOpen(id);
  };

  return (
    <section className="list" aria-label="Messages">
      {multi.length > 0 ? (
        <header className="list-head bulk">
          <IconButton label="Clear selection" onClick={() => dispatch({ type: "clearMulti" })}><X size={16} /></IconButton>
          <span className="grow">{multi.length} selected</span>
          <IconButton label="Select all" onClick={() => dispatch({ type: "selectAll", ids: list.map((m) => m.id) })}><Check size={16} /></IconButton>
          <IconButton label="Archive" onClick={() => dispatch({ type: "archive", ids: multi })}><Archive size={16} /></IconButton>
          <IconButton label="Delete" onClick={() => dispatch({ type: "trash", ids: multi })}><Trash2 size={16} /></IconButton>
          <IconButton label="Mark read" onClick={() => dispatch({ type: "setRead", ids: multi, read: true })}><MailOpen size={16} /></IconButton>
          <IconButton label="Mark unread" onClick={() => dispatch({ type: "setRead", ids: multi, read: false })}><Mail size={16} /></IconButton>
          <IconButton label="Star / flag" onClick={() => dispatch({ type: "toggleStar", ids: multi })}><Star size={16} /></IconButton>
        </header>
      ) : (
        <header className="list-head">
          {showMenu && <IconButton label="Mailboxes" onClick={onMenu}><Menu size={16} /></IconButton>}
          <div className="grow">
            <h2>{title}</h2>
            <div className="sub">{scope} · {list.length} {list.length === 1 ? "message" : "messages"}</div>
          </div>
          <IconButton label={unreadOnly ? "Showing unread only" : "Show unread only"} active={unreadOnly} onClick={() => dispatch({ type: "setUnreadOnly", value: !unreadOnly })}><Mail size={16} /></IconButton>
          <label className="sort" title="Sort">
            <ArrowDownUp size={14} />
            <select aria-label="Sort messages" value={sort} onChange={(e) => dispatch({ type: "setSort", sort: e.target.value as Sort })}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          {!showMenu && <IconButton label="Hide message list" onClick={onCollapse}><PanelLeftClose size={16} /></IconButton>}
        </header>
      )}

      <div className="search">
        <Search size={14} />
        <input ref={searchRef} value={query} placeholder="Search all accounts" aria-label="Search messages" onChange={(e) => dispatch({ type: "setQuery", query: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Escape") { dispatch({ type: "setQuery", query: "" }); e.currentTarget.blur(); } }} />
        {query ? <button type="button" aria-label="Clear search" onClick={() => dispatch({ type: "setQuery", query: "" })}><X size={14} /></button> : <kbd>/</kbd>}
      </div>

      {accounts.length > 1 && (
        <div className="chips" role="group" aria-label="Filter by account">
          <button type="button" className={!accountFilter ? "on" : ""} onClick={() => dispatch({ type: "setAccountFilter", accountId: null })}>All</button>
          {accounts.map((a) => (
            <button key={a.id} type="button" className={accountFilter === a.id ? "on" : ""} onClick={() => dispatch({ type: "setAccountFilter", accountId: accountFilter === a.id ? null : a.id })}>
              <AccountDot account={a} size={7} />{a.name}
            </button>
          ))}
        </div>
      )}

      <ul className="rows" role="listbox" aria-label="Message list" aria-multiselectable="true">
        {list.length === 0 && <li className="empty">{query ? `No results for “${query}”` : unreadOnly ? "No unread messages" : "Nothing here yet"}</li>}
        {list.map((m) => (
          <Row key={m.id} m={m} account={accountOf(accounts, m)} showAccount={showAccount} selected={m.id === selectedId} checked={multi.includes(m.id)} anyChecked={multi.length > 0}
            onClick={(e) => click(e, m.id)} onContext={(e) => onContext(e, m.id)} onCheck={() => dispatch({ type: "toggleMulti", id: m.id })} />
        ))}
      </ul>
    </section>
  );
});

function Row({ m, account, showAccount, selected, checked, anyChecked, onClick, onContext, onCheck }: {
  m: Message; account?: Account; showAccount: boolean; selected: boolean; checked: boolean; anyChecked: boolean;
  onClick: (e: MouseEvent) => void; onContext: (e: MouseEvent) => void; onCheck: () => void;
}) {
  const who = m.folder === "sent" || m.folder === "drafts" ? `To: ${m.to[0] ?? "(no recipient)"}` : m.fromName;
  return (
    <li role="option" aria-selected={selected || checked} data-id={m.id} className={`row ${m.read ? "read" : "unread"} ${selected ? "selected" : ""} ${checked ? "checked" : ""} ${anyChecked ? "multi" : ""}`} onClick={onClick} onContextMenu={onContext}>
      <span className="gutter">
        <span className="unread-dot" />
        <input type="checkbox" checked={checked} aria-label={`Select message from ${m.fromName}`} onClick={(e) => e.stopPropagation()} onChange={onCheck} />
      </span>
      <div className="row-main">
        <div className="line1">
          {showAccount && <AccountDot account={account} />}
          <span className="sender">{who}</span>
          <span className="date">{listDate(m.date)}</span>
        </div>
        <div className="line2">
          <span className="subject">{m.subject}</span>
          {m.attachments.length > 0 && <Paperclip size={13} aria-label="Has attachment" />}
          {m.starred && <Star size={13} className="star" fill="currentColor" aria-label="Starred" />}
        </div>
        <div className="preview">{preview(m.body)}</div>
      </div>
    </li>
  );
}
