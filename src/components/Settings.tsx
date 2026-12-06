import { useEffect, useState } from "react";
import { call, type StorageInfo } from "../bridge";
import { Bell, Database, HardDrive, Info, Keyboard, Palette, RefreshCw, Users, X } from "lucide-react";
import type { Account, MailState, Provider } from "../state/types";
import type { Action } from "../state/mail";
import { AccountDot, IconButton, Row, Segmented, Toggle } from "./ui";

export interface Prefs {
  theme: "dark" | "light" | "system"; density: "comfortable" | "compact";
  notifyAll: boolean; syncMode: "adaptive" | "1" | "5" | "manual"; syncOnStart: boolean;
}

const TABS = [
  { id: "accounts", label: "Accounts", icon: Users }, { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell }, { id: "sync", label: "Synchronisation", icon: RefreshCw },
  { id: "shortcuts", label: "Keyboard shortcuts", icon: Keyboard }, { id: "storage", label: "Local storage", icon: HardDrive },
  { id: "about", label: "About", icon: Info },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const SHORTCUTS: [string, string][] = [
  ["j / k", "Next / previous message"], ["Enter", "Open message"], ["c", "Compose"], ["r", "Reply"], ["a", "Reply all"], ["f", "Forward"],
  ["e", "Archive"], ["#  or  Delete", "Delete"], ["s", "Star / flag"], ["u", "Mark read / unread"], ["x", "Add to multi-selection"],
  ["z", "Expand / restore reading pane"], ["/", "Search"], ["Esc", "Close, clear selection"],
];

export function Settings({ state, dispatch, prefs, setPrefs, onClose, onToast }: {
  state: MailState; dispatch: (a: Action) => void; prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void; onClose: () => void; onToast: (t: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("accounts");
  const [adding, setAdding] = useState<Provider | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [info, setInfo] = useState<StorageInfo | null>(null);
  useEffect(() => { if (tab === "storage") call<StorageInfo>("storage_info").then(setInfo).catch(() => setInfo(null)); }, [tab]);

  const addAccount = (provider: Provider) => {
    setAdding(provider);
    setTimeout(() => {
      const n = state.accounts.length + 1;
      const acc: Account = {
        id: `a${Date.now()}`, name: provider === "gmail" ? `Google ${n}` : `Microsoft ${n}`, provider, colorIndex: ((n - 1) % 4 + 1) as Account["colorIndex"],
        address: `demo.user${n}@example.${provider === "gmail" ? "com" : "org"}`, syncEnabled: true, notify: true, notifyPreview: true, needsReauth: false,
        labels: provider === "gmail" ? ["Receipts"] : ["Projects"],
      };
      dispatch({ type: "addAccount", account: acc });
      setAdding(null);
      onToast("Mock account added. No real sign-in happened.");
    }, 1300);
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="settings" role="dialog" aria-label="Settings">
        <aside>
          <h2>Settings</h2>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={15} strokeWidth={1.75} />{label}</button>
          ))}
        </aside>
        <main>
          <IconButton label="Close settings" className="close" onClick={onClose}><X size={16} /></IconButton>

          {tab === "accounts" && (
            <>
              <h3>Connected accounts</h3>
              {state.accounts.map((a) => (
                <div key={a.id} className="acct-card">
                  <div className="acct-top">
                    <AccountDot account={a} size={10} />
                    <div className="grow"><div className="set-title">{a.name}</div><div className="set-hint">{a.address} · {a.provider === "gmail" ? "Gmail" : "Outlook / Microsoft 365"}</div></div>
                    {a.needsReauth && <span className="tag warn">Needs sign-in</span>}
                    <button type="button" className="btn" onClick={() => { dispatch({ type: "patchAccount", id: a.id, patch: { needsReauth: false } }); onToast(`Mock: ${a.name} re-authenticated`); }}>Reauthenticate</button>
                    {confirmRemove === a.id
                      ? <button type="button" className="btn danger" onClick={() => { dispatch({ type: "removeAccount", id: a.id }); setConfirmRemove(null); }}>Confirm remove</button>
                      : <button type="button" className="btn" onClick={() => setConfirmRemove(a.id)}>Remove</button>}
                  </div>
                  <Row title="Synchronise this account"><Toggle label={`Sync ${a.name}`} checked={a.syncEnabled} onChange={(v) => dispatch({ type: "patchAccount", id: a.id, patch: { syncEnabled: v } })} /></Row>
                  <Row title="Notifications"><Toggle label={`Notifications for ${a.name}`} checked={a.notify} onChange={(v) => dispatch({ type: "patchAccount", id: a.id, patch: { notify: v } })} /></Row>
                </div>
              ))}
              <div className="add-row">
                <button type="button" className="btn primary" disabled={!!adding} onClick={() => addAccount("gmail")}>Add Google account</button>
                <button type="button" className="btn primary" disabled={!!adding} onClick={() => addAccount("outlook")}>Add Microsoft account</button>
                {adding && <span className="set-hint" role="status">Waiting for browser sign-in (simulated)…</span>}
              </div>
              <p className="set-hint">Removing an account deletes its local cache only. Nothing is deleted at the provider.</p>
            </>
          )}

          {tab === "appearance" && (
            <>
              <h3>Appearance</h3>
              <Row title="Theme"><Segmented label="Theme" value={prefs.theme} onChange={(theme) => setPrefs({ theme })} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }]} /></Row>
              <Row title="Message list density" hint="Compact shows a single preview line."><Segmented label="Density" value={prefs.density} onChange={(density) => setPrefs({ density })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} /></Row>
            </>
          )}

          {tab === "notifications" && (
            <>
              <h3>Notifications</h3>
              <Row title="Desktop notifications" hint="Master switch for all accounts."><Toggle label="Desktop notifications" checked={prefs.notifyAll} onChange={(notifyAll) => setPrefs({ notifyAll })} /></Row>
              {state.accounts.map((a) => (
                <div key={a.id} className="acct-card">
                  <div className="acct-top"><AccountDot account={a} size={10} /><div className="grow"><div className="set-title">{a.name}</div><div className="set-hint">{a.address}</div></div></div>
                  <Row title="Notify for new mail"><Toggle label={`Notify ${a.name}`} checked={a.notify && prefs.notifyAll} onChange={(v) => dispatch({ type: "patchAccount", id: a.id, patch: { notify: v } })} /></Row>
                  <Row title="Show message preview" hint="Off shows only sender and account."><Toggle label={`Preview ${a.name}`} checked={a.notifyPreview} onChange={(v) => dispatch({ type: "patchAccount", id: a.id, patch: { notifyPreview: v } })} /></Row>
                </div>
              ))}
              <button type="button" className="btn" onClick={() => onToast("Mock notification: “Tessa Okafor · Studio” (preview depends on settings)")}>Send test notification</button>
            </>
          )}

          {tab === "sync" && (
            <>
              <h3>Synchronisation</h3>
              <Row title="Check for new mail" hint="Adaptive polls faster while the app is focused and backs off when idle."><Segmented label="Sync interval" value={prefs.syncMode} onChange={(syncMode) => setPrefs({ syncMode })} options={[{ value: "adaptive", label: "Adaptive" }, { value: "1", label: "1 min" }, { value: "5", label: "5 min" }, { value: "manual", label: "Manual" }]} /></Row>
              <Row title="Sync on startup"><Toggle label="Sync on startup" checked={prefs.syncOnStart} onChange={(syncOnStart) => setPrefs({ syncOnStart })} /></Row>
              <p className="set-hint">Prototype: no sync is performed. Real sync arrives with the Gmail and Outlook milestones.</p>
            </>
          )}

          {tab === "shortcuts" && (
            <>
              <h3>Keyboard shortcuts</h3>
              <table className="keys"><tbody>{SHORTCUTS.map(([k, d]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{d}</td></tr>)}</tbody></table>
            </>
          )}

          {tab === "storage" && (
            <>
              <h3>Local storage</h3>
              {info ? (
                <>
                  <Row title="Database" hint={info.dbPath}><span className="set-title"><Database size={14} /> Schema v{info.schemaVersion}</span></Row>
                  <Row title="Encryption at rest" hint="SQLCipher. The key is generated on first run and kept in the OS credential store."><span className="tag">{info.encrypted ? "Encrypted" : "Not encrypted"}</span></Row>
                  <Row title="Cached items"><span className="set-title">{info.accounts} accounts · {info.messages} messages</span></Row>
                </>
              ) : (
                <Row title="Cached mail" hint="Browser prototype: figures are mock. The desktop app shows the real database here."><span className="set-title"><Database size={14} /> 38.4 MB</span></Row>
              )}
              <Row title="Clear local cache" hint="Re-downloads headers on next sync. Does not touch the provider."><button type="button" className="btn" onClick={() => onToast("Mock: cache cleared")}>Clear cache</button></Row>
              <p className="set-hint">Planned: the local database is encrypted at rest with a key held in the operating system credential store.</p>
            </>
          )}

          {tab === "about" && (
            <>
              <h3>About Morrow</h3>
              <p className="set-hint">Version 0.0.0 · Milestone 1 interactive prototype.</p>
              <p className="set-hint">All messages, people and accounts shown are fictional mock data. No network requests are made and no mail is read or sent.</p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
