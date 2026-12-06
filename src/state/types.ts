export type Provider = "gmail" | "outlook";
export type Folder = "inbox" | "starred" | "drafts" | "sent" | "archive" | "trash";
export type Sort = "newest" | "oldest" | "sender";

export interface Account {
  id: string;
  name: string;
  address: string;
  provider: Provider;
  colorIndex: 1 | 2 | 3 | 4; // maps to --account-N token
  syncEnabled: boolean;
  notify: boolean;
  notifyPreview: boolean;
  needsReauth: boolean;
  /** Gmail labels / Outlook folders. Kept per account: they are not the same concept. */
  labels: string[];
}

export interface Attachment { name: string; size: string }

export interface Message {
  id: string;
  accountId: string;
  folder: Exclude<Folder, "starred">;
  label?: string;
  fromName: string;
  fromAddress: string;
  to: string[];
  cc?: string[];
  subject: string;
  body: string; // paragraphs separated by blank lines
  date: number;
  read: boolean;
  starred: boolean; // Gmail star / Outlook flag
  attachments: Attachment[];
  remoteImages?: boolean;
}

export interface View { folder: Folder; label?: string }

export interface MailState {
  accounts: Account[];
  messages: Message[];
  view: View;
  accountFilter: string | null;
  selectedId: string | null;
  multi: string[];
  query: string;
  unreadOnly: boolean;
  sort: Sort;
}
