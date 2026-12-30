import { z } from "zod/v4";
import { agentTicketStatuses } from "../constants/ticket-status";
import { ticketCategories } from "../constants/ticket-category";

const MAX_HEADER_LENGTH = 255;
const MAX_BODY_LENGTH = 50_000;
const MAX_HTML_LENGTH = 500_000;

function truncate(text: string, maxLength: number, suffix = ""): string {
  if (text.length <= maxLength) return text;
  // Don't leave half of a surrogate pair (e.g. an emoji) at the cut
  return text.slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, "") + suffix;
}

// A rejected email is lost for good, so shorten long values instead of failing
export const inboundEmailSchema = z.object({
  from: z.email("Invalid email address"),
  fromName: z.string().trim().min(1, "Sender name is required").overwrite((v) => truncate(v, MAX_HEADER_LENGTH)),
  subject: z.string().trim().min(1, "Subject is required").overwrite((v) => truncate(v, MAX_HEADER_LENGTH)),
  body: z.string().min(1, "Body is required").overwrite((v) => truncate(v, MAX_BODY_LENGTH, "\n\n[Message truncated]")),
  // Cutting HTML could break it, so fall back to the plain-text body instead
  bodyHtml: z.string().transform((v) => (v.length > MAX_HTML_LENGTH ? undefined : v)).optional(),
});

export type InboundEmailInput = z.infer<typeof inboundEmailSchema>;

const sortableColumns = [
  "subject",
  "senderName",
  "status",
  "category",
  "createdAt",
] as const;

export type TicketSortField = (typeof sortableColumns)[number];

export const updateTicketSchema = z.object({
  assignedToId: z.string().nullable().optional(),
  status: z.enum(agentTicketStatuses).optional(),
  category: z.enum(ticketCategories).nullable().optional(),
});

export const ticketListQuerySchema = z.object({
  sortBy: z.enum(sortableColumns).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  status: z.enum(agentTicketStatuses).optional(),
  category: z.enum(ticketCategories).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});
