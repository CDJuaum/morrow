import { accounts, messages } from "../data/mock";
import type { Account, MailState, Message, Sort, View } from "./types";

export const initialState: MailState = {
  accounts, messages, view: { folder: "inbox" }, accountFilter: null,
  selectedId: null, multi: [], query: "", unreadOnly: false, sort: "newest",
};

export type Action =
  | { type: "setView"; view: View; accountId?: string | null }
  | { type: "setAccountFilter"; accountId: string | null }
  | { type: "select"; id: string | null }
  | { type: "toggleMulti"; id: string }
  | { type: "rangeMulti"; id: string; visibleIds: string[] }
  | { type: "clearMulti" }
  | { type: "selectAll"; ids: string[] }
  | { type: "setQuery"; query: string }
  | { type: "setUnreadOnly"; value: boolean }
  | { type: "setSort"; sort: Sort }
  | { type: "archive" | "trash" | "restore"; ids: string[] }
  | { type: "setRead"; ids: string[]; read: boolean }
  | { type: "toggleStar"; ids: string[] }
  | { type: "add"; message: Message }
  | { type: "upsert"; message: Message }
  | { type: "removeMessage"; id: string }
  | { type: "patchAccount"; id: string; patch: Partial<Account> }
  | { type: "removeAccount"; id: string }
  | { type: "addAccount"; account: Account };

/** Messages that pass the current view, account filter, unread filter and search, sorted. */
export function visibleMessages(s: MailState): Message[] {
  const q = s.query.trim().toLowerCase();
  const out = s.messages.filter((m) => {
    if (s.accountFilter && m.accountId !== s.accountFilter) return false;
    if (s.view.folder === "starred") { if (!m.starred || m.folder === "trash") return false; }
    else if (m.folder !== s.view.folder) return false;
    if (s.view.label && m.label !== s.view.label) return false;
    if (s.unreadOnly && m.read) return false;
    if (q && !`${m.fromName} ${m.fromAddress} ${m.subject} ${m.body}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by: Record<Sort, (a: Message, b: Message) => number> = {
    newest: (a, b) => b.date - a.date,
    oldest: (a, b) => a.date - b.date,
    sender: (a, b) => a.fromName.localeCompare(b.fromName) || b.date - a.date,
  };
  return out.sort(by[s.sort]);
}

export function unreadCount(msgs: Message[], accountId?: string): number {
  return msgs.filter((m) => m.folder === "inbox" && !m.read && (!accountId || m.accountId === accountId)).length;
}

const patch = (s: MailState, ids: string[], f: (m: Message) => Message): MailState => {
  const set = new Set(ids);
  return { ...s, messages: s.messages.map((m) => (set.has(m.id) ? f(m) : m)) };
};

/** After items leave the visible list, keep a sensible selection. */
function afterRemoval(s: MailState, removed: string[]): MailState {
  const set = new Set(removed);
  const multi = s.multi.filter((i) => !set.has(i));
  if (!s.selectedId || !set.has(s.selectedId)) return { ...s, multi };
  const list = visibleMessages(s);
  const idx = list.findIndex((m) => m.id === s.selectedId);
  const next = list.slice(idx + 1).concat(list.slice(0, idx)).find((m) => !set.has(m.id));
  return { ...s, multi, selectedId: next?.id ?? null };
}

export function reducer(s: MailState, a: Action): MailState {
  switch (a.type) {
    case "setView": return { ...s, view: a.view, accountFilter: a.accountId === undefined ? s.accountFilter : a.accountId, selectedId: null, multi: [] };
    case "setAccountFilter": return { ...s, accountFilter: a.accountId, selectedId: null, multi: [] };
    case "select": return { ...s, selectedId: a.id, multi: [] };
    case "toggleMulti": return { ...s, multi: s.multi.includes(a.id) ? s.multi.filter((i) => i !== a.id) : [...s.multi, a.id] };
    case "rangeMulti": {
      const anchor = s.multi.at(-1) ?? s.selectedId ?? a.id;
      const i = a.visibleIds.indexOf(anchor), j = a.visibleIds.indexOf(a.id);
      if (i < 0 || j < 0) return { ...s, multi: [a.id] };
      const [lo, hi] = i < j ? [i, j] : [j, i];
      return { ...s, multi: a.visibleIds.slice(lo, hi + 1) };
    }
    case "clearMulti": return { ...s, multi: [] };
    case "selectAll": return { ...s, multi: a.ids };
    case "setQuery": return { ...s, query: a.query };
    case "setUnreadOnly": return { ...s, unreadOnly: a.value };
    case "setSort": return { ...s, sort: a.sort };
    case "archive": return afterRemoval(patch(s, a.ids, (m) => ({ ...m, folder: "archive" })), a.ids);
    case "trash": return afterRemoval(patch(s, a.ids, (m) => ({ ...m, folder: "trash" })), a.ids);
    case "restore": return afterRemoval(patch(s, a.ids, (m) => ({ ...m, folder: "inbox" })), a.ids);
    case "setRead": return patch(s, a.ids, (m) => ({ ...m, read: a.read }));
    case "toggleStar": {
      const all = s.messages.filter((m) => a.ids.includes(m.id)).every((m) => m.starred);
      return patch(s, a.ids, (m) => ({ ...m, starred: !all }));
    }
    case "add": return { ...s, messages: [a.message, ...s.messages] };
    case "upsert": return s.messages.some((m) => m.id === a.message.id) ? { ...s, messages: s.messages.map((m) => (m.id === a.message.id ? a.message : m)) } : { ...s, messages: [a.message, ...s.messages] };
    case "removeMessage": return afterRemoval({ ...s, messages: s.messages.filter((m) => m.id !== a.id) }, [a.id]);
    case "patchAccount": return { ...s, accounts: s.accounts.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case "removeAccount": return { ...s, accounts: s.accounts.filter((x) => x.id !== a.id), messages: s.messages.filter((m) => m.accountId !== a.id), accountFilter: s.accountFilter === a.id ? null : s.accountFilter, selectedId: null, multi: [] };
    case "addAccount": return { ...s, accounts: [...s.accounts, a.account] };
  }
}
