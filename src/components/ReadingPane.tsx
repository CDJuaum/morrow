import { useState } from "react";
import { Archive, ArrowLeft, ChevronDown, ChevronUp, Download, FileText, Forward, ImageOff, Mail, MailOpen, Maximize2, Minimize2, PanelLeftOpen, Reply, ReplyAll, Star, Trash2 } from "lucide-react";
import type { Account, Message } from "../state/types";
import type { Action } from "../state/mail";
import { fullDate, initials } from "../lib";
import { ME } from "../data/mock";
import { AccountDot, IconButton } from "./ui";

export type ReplyKind = "reply" | "replyAll" | "forward";

interface Props {
  message: Message | null;
  account?: Account;
  dispatch: (a: Action) => void;
  onReply: (kind: ReplyKind) => void;
  expanded: boolean;
  onExpand: () => void;
  listHidden: boolean;
  onShowList: () => void;
  stacked: boolean;
  onBack: () => void;
  onToast: (t: string) => void;
}

export function ReadingPane({ message: m, account, dispatch, onReply, expanded, onExpand, listHidden, onShowList, stacked, onBack, onToast }: Props) {
  const [details, setDetails] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);

  if (!m) {
    return (
      <section className="reading empty-pane" aria-label="Reading pane">
        <img src="/logo-mark-white.png" className="logo-dark" alt="" />
        <img src="/logo-mark-black.png" className="logo-light" alt="" />
        <p>Select a message to read it</p>
      </section>
    );
  }
  const ids = [m.id];
  const to = m.to.join(", ");
  return (
    <section className="reading" aria-label="Reading pane">
      <div className="toolbar">
        {stacked && <IconButton label="Back to list" onClick={onBack}><ArrowLeft size={16} /></IconButton>}
        {!stacked && listHidden && <IconButton label="Show message list" onClick={onShowList}><PanelLeftOpen size={16} /></IconButton>}
        <IconButton label="Reply (r)" onClick={() => onReply("reply")}><Reply size={16} /></IconButton>
        <IconButton label="Reply all (a)" onClick={() => onReply("replyAll")}><ReplyAll size={16} /></IconButton>
        <IconButton label="Forward (f)" onClick={() => onReply("forward")}><Forward size={16} /></IconButton>
        <span className="sep" />
        <IconButton label="Archive (e)" onClick={() => dispatch({ type: "archive", ids })}><Archive size={16} /></IconButton>
        <IconButton label="Delete (#)" onClick={() => dispatch({ type: "trash", ids })}><Trash2 size={16} /></IconButton>
        <IconButton label={m.read ? "Mark unread (u)" : "Mark read (u)"} onClick={() => dispatch({ type: "setRead", ids, read: !m.read })}>{m.read ? <Mail size={16} /> : <MailOpen size={16} />}</IconButton>
        <IconButton label={account?.provider === "outlook" ? "Flag (s)" : "Star (s)"} active={m.starred} onClick={() => dispatch({ type: "toggleStar", ids })}><Star size={16} fill={m.starred ? "currentColor" : "none"} /></IconButton>
        <span className="grow" />
        {!stacked && <IconButton label={expanded ? "Restore layout (z)" : "Expand reading pane (z)"} active={expanded} onClick={onExpand}>{expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</IconButton>}
      </div>

      <div className="scroll">
        <article className="message">
          <h1>{m.subject}</h1>
          <header className="meta">
            <div className="avatar" aria-hidden="true">{initials(m.fromName)}</div>
            <div className="grow">
              <div className="from"><strong>{m.fromName}</strong> <span>&lt;{m.fromAddress}&gt;</span></div>
              <button type="button" className="to-line" onClick={() => setDetails(!details)} aria-expanded={details}>
                to {m.to.length ? (m.fromName === ME ? m.to[0] : "me") : "(no recipient)"}{m.to.length + (m.cc?.length ?? 0) > 1 ? `, +${m.to.length + (m.cc?.length ?? 0) - 1}` : ""}
                {details ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              {details && (
                <dl className="details">
                  <dt>From</dt><dd>{m.fromName} &lt;{m.fromAddress}&gt;</dd>
                  <dt>To</dt><dd>{to || "—"}</dd>
                  {m.cc && <><dt>Cc</dt><dd>{m.cc.join(", ")}</dd></>}
                  <dt>Date</dt><dd>{fullDate(m.date)}</dd>
                  <dt>Account</dt><dd><AccountDot account={account} /> {account?.name} · {account?.address}</dd>
                </dl>
              )}
            </div>
            <div className="when">{fullDate(m.date)}{account && <div className="via"><AccountDot account={account} /> {account.name}</div>}</div>
          </header>

          {m.remoteImages && (
            <div className="banner" role="status">
              <ImageOff size={15} />
              <span>{loaded === m.id ? "Remote images loaded for this message." : "Remote images are blocked to protect your privacy."}</span>
              {loaded !== m.id && <button type="button" onClick={() => setLoaded(m.id)}>Load images</button>}
            </div>
          )}

          <div className="body">
            {m.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
            {m.remoteImages && loaded === m.id && <div className="img-ph" role="img" aria-label="Placeholder for a remote image">remote image (mock)</div>}
          </div>

          {m.attachments.length > 0 && (
            <div className="attachments" aria-label="Attachments">
              <div className="att-title">{m.attachments.length} {m.attachments.length === 1 ? "attachment" : "attachments"}</div>
              <div className="att-list">
                {m.attachments.map((a) => (
                  <button key={a.name} type="button" className="att" onClick={() => onToast(`Mock: “${a.name}” would be saved, never auto-opened`)}>
                    <FileText size={18} strokeWidth={1.5} />
                    <span className="grow"><span className="att-name">{a.name}</span><span className="att-size">{a.size}</span></span>
                    <Download size={14} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="quick-replies">
            <button type="button" onClick={() => onReply("reply")}><Reply size={14} /> Reply</button>
            <button type="button" onClick={() => onReply("replyAll")}><ReplyAll size={14} /> Reply all</button>
            <button type="button" onClick={() => onReply("forward")}><Forward size={14} /> Forward</button>
          </div>
        </article>
      </div>
    </section>
  );
}
