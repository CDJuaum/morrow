import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type MouseEvent } from "react";
import { Archive, Forward, Mail, MailOpen, Reply, ReplyAll, Star, Trash2 } from "lucide-react";
import { initialState, reducer, visibleMessages } from "./state/mail";
import type { Folder, Message } from "./state/types";
import { accountOf, fullDate, useWindowWidth } from "./lib";
import { Nav } from "./components/Nav";
import { MessageList } from "./components/MessageList";
import { ReadingPane, type ReplyKind } from "./components/ReadingPane";
import { Composer, type Draft } from "./components/Composer";
import { Settings, type Prefs } from "./components/Settings";
import { call } from "./bridge";
import { ContextMenu, type MenuItem } from "./components/ContextMenu";

const NAV_W = 232, NAV_W_COLLAPSED = 56, LIST_MIN = 300, READING_MIN = 420;
const DEFAULT_PREFS: Prefs = { theme: "dark", density: "comfortable", notifyAll: true, syncMode: "adaptive", syncOnStart: true };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function usePrefs(): [Prefs, (p: Partial<Prefs>) => void] {
  const [prefs, set] = useState<Prefs>(() => { try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem("morrow.prefs") ?? "{}") }; } catch { return DEFAULT_PREFS; } });
  // In the desktop app the database is the source of truth for settings; localStorage is the browser-only fallback.
  useEffect(() => {
    call<string | null>("get_setting", { key: "prefs" }).then((v) => { if (v) try { set((x) => ({ ...x, ...JSON.parse(v) })); } catch { /* ignore corrupt value */ } }).catch(() => {});
  }, []);
  return [prefs, (p) => set((x) => {
    const n = { ...x, ...p };
    localStorage.setItem("morrow.prefs", JSON.stringify(n));
    call("set_setting", { key: "prefs", value: JSON.stringify(n) }).catch(() => {});
    return n;
  })];
}

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [prefs, setPrefs] = usePrefs();
  const W = useWindowWidth();
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [listHidden, setListHidden] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [listW, setListW] = useState(400);
  const [dragging, setDragging] = useState(false);
  const [readingOpen, setReadingOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const searchRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => visibleMessages(state), [state]);
  const selected = state.messages.find((m) => m.id === state.selectedId) ?? null;
  const isDark = prefs.theme === "system" ? systemDark : prefs.theme === "dark";

  useEffect(() => { document.documentElement.dataset.theme = isDark ? "dark" : "light"; }, [isDark]);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)"), f = () => setSystemDark(mq.matches);
    mq.addEventListener("change", f); return () => mq.removeEventListener("change", f);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);

  // Layout maths. The reading pane never gets narrower than READING_MIN; the list yields first.
  const stacked = W < 820;
  const autoCollapse = W < 1100;
  const navIcons = navCollapsed || autoCollapse || expanded;
  const navW = stacked ? 0 : navIcons ? NAV_W_COLLAPSED : NAV_W;
  const avail = W - navW;
  let listPx = 0;
  if (!stacked && !listHidden) {
    listPx = expanded ? Math.max(LIST_MIN - 20, avail - Math.round(W * 0.75)) : Math.min(Math.max(listW, LIST_MIN), Math.max(LIST_MIN, avail - READING_MIN));
    if (expanded) listPx = Math.min(listPx, avail - READING_MIN) || listPx;
  }
  const cols = stacked ? "1fr" : `${navW}px ${listPx}px minmax(0, 1fr)`;

  const open = useCallback((id: string) => {
    dispatch({ type: "select", id });
    dispatch({ type: "setRead", ids: [id], read: true });
    setReadingOpen(true);
  }, []);

  const toView = (folder: Folder, accountId: string | null, label?: string) => {
    dispatch({ type: "setView", view: { folder, label }, accountId });
    setReadingOpen(false); setDrawer(false);
  };

  const startDraft = useCallback((kind: ReplyKind | null, m?: Message | null) => {
    const accountId = m?.accountId ?? state.accountFilter ?? state.accounts[0]?.id ?? "";
    const mine = new Set(state.accounts.map((a) => a.address));
    let to: string[] = [], cc: string[] = [], subject = "", html = "", heading = "New message";
    if (kind && m) {
      const re = (s: string, p: string) => (s.toLowerCase().startsWith(p) ? s : `${p === "re:" ? "Re" : "Fwd"}: ${s}`);
      const quote = `<br><br><blockquote>On ${esc(fullDate(m.date))}, ${esc(m.fromName)} wrote:<br>${m.body.split("\n").map(esc).join("<br>")}</blockquote>`;
      if (kind === "forward") { subject = re(m.subject, "fwd:"); heading = "Forward"; html = quote; }
      else {
        subject = re(m.subject, "re:"); heading = kind === "reply" ? "Reply" : "Reply all"; html = quote;
        to = m.folder === "sent" ? m.to : [m.fromAddress];
        if (kind === "replyAll") cc = [...m.to, ...(m.cc ?? [])].filter((a) => !mine.has(a) && !to.includes(a));
      }
    }
    setDraft({ id: `d${Date.now()}`, accountId, to, cc, bcc: [], subject, html, heading });
  }, [state.accountFilter, state.accounts]);

  const idsFor = (id: string) => (state.multi.includes(id) ? state.multi : [id]);

  const menuItems = (id: string): MenuItem[] => {
    const m = state.messages.find((x) => x.id === id)!;
    const ids = idsFor(id);
    return [
      { label: "Reply", icon: <Reply size={14} />, onSelect: () => startDraft("reply", m) },
      { label: "Reply all", icon: <ReplyAll size={14} />, onSelect: () => startDraft("replyAll", m) },
      { label: "Forward", icon: <Forward size={14} />, onSelect: () => startDraft("forward", m) },
      { label: m.read ? "Mark unread" : "Mark read", icon: m.read ? <Mail size={14} /> : <MailOpen size={14} />, separatorBefore: true, onSelect: () => dispatch({ type: "setRead", ids, read: !m.read }) },
      { label: m.starred ? "Remove star / flag" : "Star / flag", icon: <Star size={14} />, onSelect: () => dispatch({ type: "toggleStar", ids }) },
      { label: "Archive", icon: <Archive size={14} />, separatorBefore: true, onSelect: () => dispatch({ type: "archive", ids }) },
      { label: "Delete", icon: <Trash2 size={14} />, danger: true, onSelect: () => dispatch({ type: "trash", ids }) },
    ];
  };

  // Keyboard foundations. Ignored while typing or when a dialog is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.matches("input, textarea, select, [contenteditable='true']");
      if (e.key === "Escape") {
        if (menu) return setMenu(null);
        if (settingsOpen) return setSettingsOpen(false);
        if (draft) return;
        if (drawer) return setDrawer(false);
        if (state.multi.length) return dispatch({ type: "clearMulti" });
        if (readingOpen && stacked) return setReadingOpen(false);
        return;
      }
      if (typing || settingsOpen || draft || e.ctrlKey || e.metaKey || e.altKey) return;
      const idx = list.findIndex((m) => m.id === state.selectedId);
      const go = (i: number) => { const m = list[Math.min(Math.max(i, 0), list.length - 1)]; if (m) { open(m.id); document.querySelector(`[data-id="${m.id}"]`)?.scrollIntoView({ block: "nearest" }); } };
      const id = state.selectedId;
      const act = (f: () => void) => { if (id || state.multi.length) { e.preventDefault(); f(); } };
      const ids = state.multi.length ? state.multi : id ? [id] : [];
      switch (e.key) {
        case "j": case "ArrowDown": e.preventDefault(); return go(idx + 1);
        case "k": case "ArrowUp": e.preventDefault(); return go(idx < 0 ? 0 : idx - 1);
        case "Enter": if (id) setReadingOpen(true); return;
        case "c": e.preventDefault(); return startDraft(null);
        case "r": return act(() => startDraft("reply", selected));
        case "a": return act(() => startDraft("replyAll", selected));
        case "f": return act(() => startDraft("forward", selected));
        case "e": return act(() => dispatch({ type: "archive", ids }));
        case "#": case "Delete": return act(() => dispatch({ type: "trash", ids }));
        case "s": return act(() => dispatch({ type: "toggleStar", ids }));
        case "u": return act(() => dispatch({ type: "setRead", ids, read: !selected?.read }));
        case "x": return act(() => dispatch({ type: "toggleMulti", id: id! }));
        case "z": return setExpanded((x) => !x);
        case "/": e.preventDefault(); return searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, list, selected, menu, settingsOpen, draft, drawer, readingOpen, stacked, open, startDraft]);

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault(); setDragging(true);
    const x0 = e.clientX, w0 = listPx;
    const move = (ev: PointerEvent) => setListW(Math.min(Math.max(w0 + ev.clientX - x0, LIST_MIN), Math.max(LIST_MIN, W - navW - READING_MIN)));
    const up = () => { setDragging(false); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };

  const onMenuButton = () => (stacked || autoCollapse ? setDrawer(true) : setNavCollapsed(false));
  const showList = !stacked || !readingOpen;
  const showReading = !stacked || readingOpen;
  const navProps = { state, isDark, onView: toView, onCompose: () => startDraft(null), onSettings: () => { setDrawer(false); setSettingsOpen(true); }, onToggleTheme: () => setPrefs({ theme: isDark ? "light" : "dark" }) };

  return (
    <div className={`shell ${dragging ? "dragging" : ""} ${expanded ? "is-expanded" : ""}`} data-density={prefs.density} style={{ gridTemplateColumns: cols }}>
      {!stacked && <Nav {...navProps} collapsed={navIcons} onToggleCollapse={() => (autoCollapse || expanded ? setExpanded(false) : setNavCollapsed(!navCollapsed))} />}

      {showList && (
        <div className={`list-wrap ${listHidden && !stacked ? "hidden" : ""}`}>
          <MessageList ref={searchRef} state={state} list={list} dispatch={dispatch} onOpen={open} showMenu={stacked || navIcons} onMenu={onMenuButton} onCollapse={() => setListHidden(true)}
            onContext={(e: MouseEvent, id) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, id }); }} />
          {!stacked && !listHidden && !expanded && <div className="resizer" role="separator" aria-orientation="vertical" aria-label="Resize message list" onPointerDown={startResize} />}
        </div>
      )}

      {showReading && (
        <ReadingPane message={selected} account={selected ? accountOf(state.accounts, selected) : undefined} dispatch={dispatch} expanded={expanded}
          onExpand={() => setExpanded(!expanded)} listHidden={listHidden} onShowList={() => setListHidden(false)} stacked={stacked} onBack={() => setReadingOpen(false)}
          onReply={(k) => startDraft(k, selected)} onToast={setToast} />
      )}

      {drawer && (
        <div className="drawer-scrim" onMouseDown={() => setDrawer(false)}>
          <div className="drawer" onMouseDown={(e) => e.stopPropagation()}><Nav {...navProps} collapsed={false} onToggleCollapse={() => setDrawer(false)} /></div>
        </div>
      )}
      {draft && <Composer key={draft.id} accounts={state.accounts} initial={draft} dispatch={dispatch} onClose={() => setDraft(null)} onToast={setToast} stacked={stacked} />}
      {settingsOpen && <Settings state={state} dispatch={dispatch} prefs={prefs} setPrefs={setPrefs} onClose={() => setSettingsOpen(false)} onToast={setToast} />}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menuItems(menu.id)} onClose={() => setMenu(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
