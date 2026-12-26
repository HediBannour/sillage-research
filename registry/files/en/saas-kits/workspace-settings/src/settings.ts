export const PAGES = {
  space: "General",
  people: "Members",
  assistant: "Assistant",
  alerts: "Alerts",
  safety: "Security",
  plan: "Plan and invoices",
  close: "Leave",
};
export type PageId = keyof typeof PAGES;

/**
 * Each setting has its address, `#page/name`: search leads to it, and your support team can send it.
 * `words`: the words people use. Anyone who wants to cancel must find it on the first try.
 */
export const SETTINGS: readonly { id: `${PageId}/${string}`; label: string; words: string }[] = [
  { id: "space/name", label: "Workspace name", words: "rename, title" },
  { id: "space/address", label: "Workspace address", words: "link, url, domain" },
  { id: "space/logo", label: "Logo", words: "photo, image, icon" },
  { id: "space/color", label: "Color", words: "brand, theme, style guide" },
  { id: "people/invite", label: "Invite someone", words: "add, team, colleague" },
  { id: "people/list", label: "Roles and rights", words: "permission, administrator, remove, member" },
  { id: "assistant/tools", label: "The assistant’s tools", words: "connection, integration, connect" },
  { id: "assistant/memory", label: "What the assistant remembers", words: "memory, forget, data" },
  { id: "alerts/events", label: "Alerts, by mail or in the app", words: "notification, message, notify" },
  { id: "alerts/quiet", label: "Quiet at night", words: "do not disturb, schedule, evening" },
  { id: "safety/two-step", label: "Two-step sign-in", words: "two-factor authentication, 2fa, mfa, password" },
  { id: "safety/devices", label: "Open devices", words: "session, sign out, lost phone" },
  { id: "plan/bill", label: "Next invoice", words: "price, subscription, card, payment" },
  { id: "plan/invoices", label: "Past invoices", words: "receipt, pdf, accounting" },
  { id: "close/export", label: "Take a copy with you", words: "export, archive, backup, data" },
  { id: "close/transfer", label: "Hand over the workspace", words: "owner, give, leave" },
  { id: "close/end", label: "Close the workspace", words: "delete, terminate, cancel subscription, unsubscribe, stop" },
];

/** `#people/invite`: the page, then the setting to show. An unknown address opens the first page. */
export function placeOf(hash: string): { page: PageId; setting: string | null } {
  const page = hash.split("/")[0] ?? "";
  if (!Object.hasOwn(PAGES, page)) return { page: "space", setting: null };
  return { page: page as PageId, setting: SETTINGS.some((s) => s.id === hash) ? hash : null };
}
