import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Bold, Italic, List, Paperclip, Send, Trash2, Type, Underline, X } from "lucide-react";
import type { Account, Message } from "../state/types";
import type { Action } from "../state/mail";
import { AccountDot, IconButton } from "./ui";

export interface Draft {
  id: string; accountId: string; to: string[]; cc: string[]; bcc: string[]; subject: string; html: string; heading: string;
}

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const htmlToText = (html: string) => { const d = document.createElement("div"); d.innerHTML = html.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, "\n"); return d.textContent ?? ""; };

function Chips({ label, values, onChange, autoFocus }: { label: string; values: string[]; onChange: (v: string[]) => void; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const commit = () => { const t = text.trim().replace(/[,;]$/, ""); if (t) onChange([...values, t]); setText(""); };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (["Enter", ",", ";", " "].includes(e.key) && text.trim()) { e.preventDefault(); commit(); }
    else if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
  };
  return (
    <div className="field">
      <label>{label}</label>
      <div className="chips-in">
        {values.map((v, i) => (
          <span key={i} className={`chip ${isEmail(v) ? "" : "bad"}`}>{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((_, j) => j !== i))}><X size={11} /></button></span>
        ))}
        <input value={text} autoFocus={autoFocus} aria-label={label} onChange={(e) => setText(e.target.value)} onKeyDown={key} onBlur={commit} />
      </div>
    </div>
  );
}

export function Composer({ accounts, initial, dispatch, onClose, onToast, stacked }: {
  accounts: Account[]; initial: Draft; dispatch: (a: Action) => void; onClose: () => void; onToast: (t: string) => void; stacked: boolean;
}) {
  const [d, setD] = useState(initial);
  const [showCc, setShowCc] = useState(initial.cc.length > 0);
  const [showBcc, setShowBcc] = useState(initial.bcc.length > 0);
  const [plain, setPlain] = useState(false);
  const [files, setFiles] = useState<{ name: string; size: string }[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<string>("");
  const editor = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const account = accounts.find((a) => a.id === d.accountId) ?? accounts[0]!;

  useEffect(() => {
    if (!editor.current) return;
    editor.current.innerHTML = initial.html;
    if (initial.to.length) { editor.current.focus(); getSelection()?.collapse(editor.current, 0); } // replies start in the body
  }, [initial.html, initial.to.length]);

  const toMessage = (): Message => ({
    id: d.id, accountId: d.accountId, folder: "drafts", fromName: "Sam Lindgren", fromAddress: account.address, to: d.to, cc: d.cc.length ? d.cc : undefined,
    subject: d.subject || "(no subject)", body: htmlToText(editor.current?.innerHTML ?? d.html).trim(), date: Date.now(), read: true, starred: false, attachments: files,
  });

  // Autosave: debounce edits and write the draft locally (a real build would sync it to the provider).
  useEffect(() => {
    if (!dirty.current) return;
    setSaved("Saving…");
    const t = setTimeout(() => { dispatch({ type: "upsert", message: toMessage() }); setSaved(`Draft saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}`); }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, files]);

  const edit = (patch: Partial<Draft>) => { dirty.current = true; setD((x) => ({ ...x, ...patch })); };
  const cmd = (c: string) => { editor.current?.focus(); document.execCommand(c); edit({}); };

  const send = () => {
    const bad = [...d.to, ...d.cc, ...d.bcc].find((r) => !isEmail(r));
    if (!d.to.length) return setError("Add at least one recipient.");
    if (bad) return setError(`“${bad}” is not a valid address.`);
    dispatch({ type: "upsert", message: { ...toMessage(), folder: "sent", id: `s${Date.now()}` } });
    dispatch({ type: "removeMessage", id: d.id });
    onToast(`Sent from ${account.name} (mock: nothing left this device)`);
    onClose();
  };
  const discard = () => { dispatch({ type: "removeMessage", id: d.id }); onClose(); };
  const close = () => { if (dirty.current) { dispatch({ type: "upsert", message: toMessage() }); onToast("Draft saved"); } onClose(); };

  return (
    <div className={`composer ${stacked ? "full" : ""}`} role="dialog" aria-label={d.heading}>
      <header>
        <span className="grow">{d.heading}</span>
        <IconButton label="Close (saves draft)" onClick={close}><X size={16} /></IconButton>
      </header>

      <div className="field from">
        <label htmlFor="from">From</label>
        <AccountDot account={account} />
        <select id="from" value={d.accountId} onChange={(e) => edit({ accountId: e.target.value })}>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.address}</option>)}
        </select>
        <span className="cc-toggles">
          {!showCc && <button type="button" onClick={() => setShowCc(true)}>Cc</button>}
          {!showBcc && <button type="button" onClick={() => setShowBcc(true)}>Bcc</button>}
        </span>
      </div>
      <Chips label="To" values={d.to} onChange={(to) => edit({ to })} autoFocus={d.to.length === 0} />
      {showCc && <Chips label="Cc" values={d.cc} onChange={(cc) => edit({ cc })} />}
      {showBcc && <Chips label="Bcc" values={d.bcc} onChange={(bcc) => edit({ bcc })} />}
      <div className="field"><label htmlFor="subj">Subject</label><input id="subj" value={d.subject} onChange={(e) => edit({ subject: e.target.value })} /></div>

      <div className="fmt">
        <IconButton label="Bold" onClick={() => cmd("bold")} disabled={plain}><Bold size={15} /></IconButton>
        <IconButton label="Italic" onClick={() => cmd("italic")} disabled={plain}><Italic size={15} /></IconButton>
        <IconButton label="Underline" onClick={() => cmd("underline")} disabled={plain}><Underline size={15} /></IconButton>
        <IconButton label="Bulleted list" onClick={() => cmd("insertUnorderedList")} disabled={plain}><List size={15} /></IconButton>
        <span className="grow" />
        <IconButton label={plain ? "Rich text" : "Plain text"} active={plain} onClick={() => {
          if (editor.current) editor.current.innerHTML = plain ? editor.current.innerHTML : htmlToText(editor.current.innerHTML).replace(/\n/g, "<br>");
          setPlain(!plain);
        }}><Type size={15} /></IconButton>
      </div>
      <div ref={editor} className={`editor ${plain ? "plain" : ""}`} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Message body" onInput={() => edit({})} />

      {files.length > 0 && (
        <div className="files">
          {files.map((f, i) => <span key={i} className="chip"><Paperclip size={11} />{f.name} · {f.size}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => { dirty.current = true; setFiles(files.filter((_, j) => j !== i)); }}><X size={11} /></button></span>)}
        </div>
      )}
      {error && <div className="err" role="alert">{error}</div>}

      <footer>
        <button type="button" className="send" onClick={send}><Send size={15} /> Send</button>
        <label className="icon-btn" title="Attach files">
          <Paperclip size={16} /><input type="file" multiple hidden onChange={(e) => { dirty.current = true; setFiles([...files, ...Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB` }))]); e.target.value = ""; }} />
        </label>
        <span className="saved" aria-live="polite">{saved}</span>
        <span className="grow" />
        <IconButton label="Discard draft" onClick={discard}><Trash2 size={16} /></IconButton>
      </footer>
    </div>
  );
}
