// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CreateMobileEbookTicketInput {
  id: string;
  action: "read" | "download";
}
export interface CreateMobileEbookTicketOutput {
  ticket: string;
}
export function createMobileEbookTicket(input: CreateMobileEbookTicketInput): Promise<CreateMobileEbookTicketOutput> {
  const { id, ...rest } = input;
  return api.post<CreateMobileEbookTicketOutput>(`/api/public/mobile-ebook/${encodeURIComponent(String(id))}`, rest);
}

export interface CreateMobileSupportTicketInput {
  category: "access" | "payment" | "refund" | "content" | "account" | "other";
  subject: string;
  body: string;
}
export interface CreateMobileSupportTicketOutput {
  id: string;
  ticketNumber: number;
}
export function createMobileSupportTicket(input: CreateMobileSupportTicketInput): Promise<CreateMobileSupportTicketOutput> {
  return api.post<CreateMobileSupportTicketOutput>(`/api/public/mobile-support`, input);
}

export interface DeleteMobileAccountInput {
  confirm: "EXCLUIR";
}
export interface DeleteMobileAccountOutput {
  ok: boolean;
}
export function deleteMobileAccount(input: DeleteMobileAccountInput): Promise<DeleteMobileAccountOutput> {
  return api.post<DeleteMobileAccountOutput>(`/api/public/mobile-account`, input);
}

export interface GetMobileCatalogInput {
  type?: "all" | "course" | "ebook" | "bundle";
  q?: string;
}
export interface GetMobileCatalogOutput {
  items: {
    id: string;
    title: string;
    slug: string;
    shortDescription: string;
    type: string;
    coverUrl: string | null;
    categoryName: string | null;
  }[];
}
export function getMobileCatalog(input: GetMobileCatalogInput = {}): Promise<GetMobileCatalogOutput> {
  return api.get<GetMobileCatalogOutput>(`/api/public/catalog` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetMobileCourseDetailInput {
  id: string;
}
export interface GetMobileCourseDetailOutput {
  productId: string;
  title: string;
  instructorName: string | null;
  modules: {
    id: string;
    title: string;
    lessons: {
      id: string;
      title: string;
      description: string | null;
      youtubeVideoId: string | null;
    }[];
  }[];
}
export function getMobileCourseDetail(input: GetMobileCourseDetailInput): Promise<GetMobileCourseDetailOutput> {
  const { id, ...rest } = input;
  return api.get<GetMobileCourseDetailOutput>(`/api/public/mobile-course/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMobileEbookDetailInput {
  id: string;
}
export interface GetMobileEbookDetailOutput {
  productId: string;
  title: string;
  author: string | null;
  shortDescription: string;
  allowRead: boolean;
  allowDownload: boolean;
  fileName: string | null;
}
export function getMobileEbookDetail(input: GetMobileEbookDetailInput): Promise<GetMobileEbookDetailOutput> {
  const { id, ...rest } = input;
  return api.get<GetMobileEbookDetailOutput>(`/api/public/mobile-ebook/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMobileMyContentsOutput {
  fullName: string;
  email: string;
  courses: {
    productId: string;
    title: string;
    shortDescription: string;
    type: "course" | "ebook" | "__unknown__";
    coverUrl: string | null;
    author: string | null;
    grantedAt: string;
  }[];
  ebooks: {
    productId: string;
    title: string;
    shortDescription: string;
    type: "course" | "ebook" | "__unknown__";
    coverUrl: string | null;
    author: string | null;
    grantedAt: string;
  }[];
}
export function getMobileMyContents(): Promise<GetMobileMyContentsOutput> {
  return api.get<GetMobileMyContentsOutput>(`/api/public/mobile-contents`).then((data) => _knownEnums(data, {"props":{"courses":{"items":{"props":{"type":{"enum":["course","ebook"]}}}},"ebooks":{"items":{"props":{"type":{"enum":["course","ebook"]}}}}}}) as GetMobileMyContentsOutput);
}

export interface GetMobileSupportTicketsOutput {
  tickets: {
    id: string;
    ticketNumber: number;
    category: string;
    subject: string;
    status: string;
    updatedAt: string;
  }[];
}
export function getMobileSupportTickets(): Promise<GetMobileSupportTicketsOutput> {
  return api.get<GetMobileSupportTicketsOutput>(`/api/public/mobile-support`);
}
