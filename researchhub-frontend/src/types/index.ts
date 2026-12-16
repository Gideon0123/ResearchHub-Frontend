export type Role = "ADMIN" | "RESEARCHER" | "STUDENT" | "REVIEWER" | "LECTURER" | string;
export interface User {
  id?: number;
  userId?: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  email: string;
  phoneNo?: string;
  role?: Role;
  department?: string;
  faculty?: string;
  institution?: string;
  status?: string;
  emailVerified?: boolean;
  accountNonLocked?: boolean;
}
export interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  status?: number;
  data: T;
  errors?: unknown;
  path?: string;
  traceId?: string;
  timestamp?: string;
}
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty?: boolean;
}
export interface ResearchPaper {
  id: number;
  title: string;
  abstractText?: string;
  keywords?: string;
  categoryId?: number;
  categoryName?: string;
  authorId?: number;
  authorName?: string;
  status?: string;
  visibility?: string;
  createdAt?: string;
  updatedAt?: string;
  fileName?: string;
}
export interface Review {
  id: number;
  paperId: number;
  reviewerId?: number;
  revisionNumber?: number;
  status?: string;
  recommendation?: string;
  overallScore?: string;
  deadline?: string;
  commentsForAuthor?: string;
  commentsForEditor?: string;
}
export interface Notification {
  id: number;
  title: string;
  message: string;
  type?: string;
  status?: string;
  read?: boolean;
  createdAt?: string;
}
export interface Conversation {
  id: number;
  participantOneId: number;
  participantTwoId: number;
  createdAt?: string;
  updatedAt?: string;
  unreadCount?: number;
}
export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  createdAt: string;
  recipientId?: number | null;
  deliveredAt?: string | null;
  readAt?: string | null;
}
