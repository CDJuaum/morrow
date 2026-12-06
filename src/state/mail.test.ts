import { describe, expect, it } from "vitest";
import { initialState, reducer, unreadCount, visibleMessages } from "./mail";

const s0 = initialState;

describe("mail state", () => {
  it("unified inbox only shows inbox messages from every account", () => {
    const v = visibleMessages(s0);
    expect(v.every((m) => m.folder === "inbox")).toBe(true);
    expect(new Set(v.map((m) => m.accountId)).size).toBe(3);
  });

  it("account filter scopes the list", () => {
    const v = visibleMessages(reducer(s0, { type: "setAccountFilter", accountId: "a2" }));
    expect(v.length).toBeGreaterThan(0);
    expect(v.every((m) => m.accountId === "a2")).toBe(true);
  });

  it("unread-only and search narrow the list", () => {
    const unread = visibleMessages(reducer(s0, { type: "setUnreadOnly", value: true }));
    expect(unread.every((m) => !m.read)).toBe(true);
    const found = visibleMessages(reducer(s0, { type: "setQuery", query: "wholesale" }));
    expect(found.length).toBe(1);
  });

  it("archiving only changes the targeted message and selects the next one", () => {
    const first = visibleMessages(s0)[0];
    const s1 = reducer({ ...s0, selectedId: first.id }, { type: "archive", ids: [first.id] });
    expect(s1.messages.find((m) => m.id === first.id)!.folder).toBe("archive");
    expect(s1.messages.filter((m) => m.folder === "archive").length).toBe(s0.messages.filter((m) => m.folder === "archive").length + 1);
    expect(s1.selectedId).not.toBe(first.id);
    expect(s1.selectedId).not.toBeNull();
  });

  it("starring and read state only touch the given ids", () => {
    const [a, b] = visibleMessages(s0);
    const s1 = reducer(s0, { type: "toggleStar", ids: [a.id] });
    expect(s1.messages.find((m) => m.id === a.id)!.starred).not.toBe(a.starred);
    expect(s1.messages.find((m) => m.id === b.id)!.starred).toBe(b.starred);
    const s2 = reducer(s0, { type: "setRead", ids: [a.id], read: true });
    expect(unreadCount(s2.messages)).toBeLessThanOrEqual(unreadCount(s0.messages));
  });

  it("range selection covers the visible span", () => {
    const ids = visibleMessages(s0).map((m) => m.id);
    const s1 = reducer(reducer(s0, { type: "toggleMulti", id: ids[1] }), { type: "rangeMulti", id: ids[4], visibleIds: ids });
    expect(s1.multi).toEqual(ids.slice(1, 5));
  });

  it("removing an account removes only its messages", () => {
    const s1 = reducer(s0, { type: "removeAccount", id: "a3" });
    expect(s1.messages.some((m) => m.accountId === "a3")).toBe(false);
    expect(s1.messages.some((m) => m.accountId === "a1")).toBe(true);
  });
});
