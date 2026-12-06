// All people, companies and addresses below are invented. Domains are reserved (example.*).
import type { Account, Message } from "../state/types";

export const ME = "Sam Lindgren";

export const accounts: Account[] = [
  { id: "a1", name: "Personal", address: "sam.lindgren@example.com", provider: "gmail", colorIndex: 1, syncEnabled: true, notify: true, notifyPreview: true, needsReauth: false, labels: ["Receipts", "Travel"] },
  { id: "a2", name: "Studio", address: "sam@pinepixel.example.org", provider: "outlook", colorIndex: 2, syncEnabled: true, notify: true, notifyPreview: false, needsReauth: false, labels: ["Projects", "Clients"] },
  { id: "a3", name: "Side project", address: "hello@fieldmakes.example.net", provider: "gmail", colorIndex: 3, syncEnabled: true, notify: false, notifyPreview: true, needsReauth: false, labels: ["Orders"] },
];

const H = 3_600_000;
const now = Date.now();
let n = 0;

function m(
  accountId: string, fromName: string, fromAddress: string, subject: string, hoursAgo: number, body: string,
  o: Partial<Message> = {},
): Message {
  const mine = accountId === "a1" ? "sam.lindgren@example.com" : accountId === "a2" ? "sam@pinepixel.example.org" : "hello@fieldmakes.example.net";
  return {
    id: `m${++n}`, accountId, folder: "inbox", fromName, fromAddress, to: [mine], subject, body,
    date: now - hoursAgo * H, read: false, starred: false, attachments: [], ...o,
  };
}

const long = `Thanks for the thoughtful notes on the draft. I went through all of them over the weekend and I think we are closer than it feels.

On the navigation: I agree that three levels is one too many. I would rather collapse "Archive" and "Saved" into a single place and let people filter inside it. That removes a decision from the very first screen, which is where people hesitate most.

On the empty states: the current copy tries to be funny and it is not landing. Plain beats clever here. "Nothing here yet" with one sentence about what will appear is enough.

On performance: the list feels fast on my laptop and slow on the older tablet. I measured it and the culprit is the avatar loading, not the list itself. We can render initials first and swap in images after the first paint.

On the colour: the violet works, but the secondary text in the sidebar is too dim on the darker surface. I bumped it a couple of steps and it reads much better without losing the calm.

A few smaller things:
• The date column should align to the same baseline as the sender.
• Unread rows need a stronger weight difference, not a dot.
• Keep the toolbar quiet until hover; it competes with the subject line.

If you can send the updated file by Thursday I will review it before the Friday sync and pull in Priya for the accessibility pass. No rush on the rest.

Warmly,
Tessa`;

export const messages: Message[] = [
  m("a2", "Tessa Okafor", "tessa.okafor@example.com", "Notes on the draft: navigation, empty states, colour", 0.4, long, { attachments: [{ name: "draft-v3-notes.pdf", size: "1.2 MB" }], label: "Projects" }),
  m("a1", "Harbor Coffee Roasters", "orders@harborcoffee.example.com", "Your beans have shipped", 1.2, "Good news: your order is on its way.\n\nTwo bags of the Alder Creek blend (ground for filter) left our roastery this morning and should reach you within three working days.\n\nTrack your parcel with reference HC-48213 on our site. If anything arrives damaged, reply to this email and we will send a replacement.", { label: "Receipts", remoteImages: true }),
  m("a3", "Mira Castellanos", "mira@brightloop.example.org", "Re: Wholesale pricing for the spring batch", 2.5, "Hi Sam,\n\nThe tiered pricing works for us. Could we lock the 200-unit tier and revisit the 500 tier once we have seen how the first batch sells?\n\nI have attached the purchase order for the first run. Let me know if anything needs correcting.\n\nBest,\nMira", { attachments: [{ name: "PO-2231.pdf", size: "88 KB" }], starred: true, label: "Orders" }),
  m("a2", "Marcus Bell", "marcus.bell@example.net", "Sprint review moved to 15:30", 3.8, "Quick heads-up: the sprint review is now at 15:30 because the design crit is running over. Same room, same link.\n\nIf you need to drop something into the agenda, add it to the doc before 14:00."),
  m("a1", "Juniper Credit Union", "no-reply@juniper.example.org", "Your statement is ready", 5, "Your October statement is now available in online banking.\n\nFor your security we never include account numbers in email. Sign in on our website to view or download it.", { read: true }),
  m("a1", "Nora Whitfield", "nora.whitfield@example.com", "Weekend hike?", 6.5, "Weather looks decent on Saturday. Thinking the ridge trail, leaving around 8 so we beat the crowds. Bring the good boots, the last stretch is muddy.\n\nLet me know and I will sort the car.", { starred: true }),
  m("a3", "Pixel & Pine Studio", "team@pinepixel.example.org", "Invoice 0142 is overdue", 9, "Hello,\n\nInvoice 0142 for the October brand sprint was due last Friday. A copy is attached for convenience.\n\nIf it has already been paid, thank you, and please ignore this note.", { attachments: [{ name: "invoice-0142.pdf", size: "64 KB" }], read: true }),
  m("a2", "Lumen Design Weekly", "issue@lumenweekly.example.com", "Issue 214: Quiet interfaces and the case against badges", 12, "This week: why calm software feels faster, a teardown of three inbox designs, and a short guide to type scales that do not fight each other.\n\nPlus our reader survey results.", { remoteImages: true }),
  m("a1", "Oakhaven Library", "loans@oakhaven.example.org", "2 items due in three days", 20, "Reminder: two items on your card are due on Thursday.\n\n• The Slow Web (hardcover)\n• Field Guide to Urban Birds\n\nYou can renew online unless another reader has requested them.", { read: true, label: "Receipts" }),
  m("a2", "Priya Raman", "priya.raman@example.org", "Accessibility pass: contrast results", 26, "Ran the contrast checks on the latest build. Everything in the list and reading pane passes AA. Two spots need attention: the timestamp colour on the light theme and the focus ring on the compose button.\n\nFull table is attached.", { attachments: [{ name: "contrast-report.csv", size: "12 KB" }, { name: "screens.zip", size: "4.8 MB" }], label: "Projects" }),
  m("a1", "Northline Rail", "bookings@northline.example.com", "Your e-ticket: Lisbon to Porto, 14 Nov", 30, "Your booking is confirmed.\n\nOutbound: Lisbon Oriente 08:12, Porto Campanhã 10:51. Seat 41, coach 3.\n\nShow the attached QR code to the conductor. Tickets are non-transferable.", { attachments: [{ name: "eticket-NR90214.pdf", size: "212 KB" }], label: "Travel", starred: true }),
  m("a3", "Dev Patel", "dev@example.net", "Can you check the checkout copy?", 34, "Hey, I rewrote the checkout confirmation text. It is shorter and says exactly what happens next. Could you read it once and tell me if anything sounds off?\n\nI will merge it tomorrow morning if there are no objections.", { read: true }),
  m("a2", "Elin Sorensen", "elin@clientco.example.org", "Contract: final redlines", 50, "Attached is the version with our last redlines. The only open point is clause 7 (termination notice). We can live with 30 days if you can live with the revised liability cap.\n\nCall me if easier.", { attachments: [{ name: "services-agreement-v6.docx", size: "148 KB" }], label: "Clients" }),
  m("a1", "Tomas Reyes", "tomas.reyes@example.com", "Photos from Saturday", 56, "Finally got around to sorting them. The sunset ones came out better than I expected. Link below, it expires in 30 days.\n\nSorry about the blurry ones, I left them in for the memories.", { read: true, remoteImages: true }),
  m("a2", "Studio Ops", "ops@pinepixel.example.org", "Scheduled maintenance, Sunday 02:00 UTC", 70, "We will be upgrading the file server on Sunday between 02:00 and 03:00 UTC. Shared drives will be unavailable for about 20 minutes.\n\nNo action needed.", { read: true }),
  m("a3", "Fieldnotes Newsletter", "hello@fieldnotes.example.com", "Ten small shops worth following", 78, "A short list of independent makers we keep coming back to, with a line on why each one is good.\n\nRead on the web if this looks odd in your client.", { remoteImages: true, read: true }),
  m("a1", "Ines Duarte", "ines.duarte@example.net", "Dinner on the 22nd?", 96, "Are you around on the 22nd? We are trying to get everyone together before the holidays swallow December.\n\nI can book the place by the river if you are in.", { read: true }),
  m("a2", "Rowan Hale", "rowan.hale@example.com", "Intro: Sam <> Jonah", 120, "Sam, meet Jonah. Jonah runs a small type foundry and is looking for someone to rethink his specimen site. I told him you would be the person.\n\nI will let you two take it from here.", { read: true }),
  m("a1", "Harbor Coffee Roasters", "orders@harborcoffee.example.com", "Order confirmed: Alder Creek blend x2", 170, "Thanks for your order. We will email again when it ships.\n\nOrder total: 28.00", { read: true, folder: "archive", label: "Receipts" }),
  m("a2", "Marcus Bell", "marcus.bell@example.net", "Q4 planning notes", 200, "Notes from this morning are in the shared doc. Action items are bolded.\n\nI will follow up on the hiring one.", { read: true, folder: "archive" }),
  m("a1", "Deals Daily", "offers@dealsdaily.example.com", "Last chance: 40% off everything", 240, "Hurry, the sale ends tonight. Terms apply.", { read: true, folder: "trash" }),
  m("a1", "Sam Lindgren", "sam.lindgren@example.com", "Re: Weekend hike?", 6, "Count me in. Saturday at 8 works. I will bring coffee and the thermos.\n\nSam", { folder: "sent", read: true, to: ["nora.whitfield@example.com"] }),
  m("a2", "Sam Lindgren", "sam@pinepixel.example.org", "Invoice for the brand sprint", 110, "Hi Elin,\n\nPlease find invoice 0142 attached. Payment terms are 14 days.\n\nThanks,\nSam", { folder: "sent", read: true, to: ["elin@clientco.example.org"], attachments: [{ name: "invoice-0142.pdf", size: "64 KB" }] }),
  m("a3", "Sam Lindgren", "hello@fieldmakes.example.net", "Wholesale pricing for the spring batch", 140, "Hi Mira,\n\nHere is the tiered pricing we discussed. Happy to adjust the 500 tier.\n\nSam", { folder: "sent", read: true, to: ["mira@brightloop.example.org"] }),
  m("a1", "Sam Lindgren", "sam.lindgren@example.com", "(Draft) Thoughts on the trip", 48, "Started writing this on the train. Need to add the part about the market.", { folder: "drafts", read: true, to: [] }),
];
