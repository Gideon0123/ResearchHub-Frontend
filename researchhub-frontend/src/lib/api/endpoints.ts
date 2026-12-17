import { api, unwrap } from "./client";
import type {
  Conversation,
  Notification,
  Page,
  ResearchPaper,
  Review,
  User,
  ChatMessage,
} from "@/types";

const get = async <T>(url: string, params?: object) =>
  unwrap<T>((await api.get(url, { params })).data);
const post = async <T>(url: string, body?: unknown, idempotent = false) =>
  unwrap<T>((await api.post(url, body, { idempotent })).data);
const put = async <T>(url: string, body?: unknown, idempotent = false) =>
  unwrap<T>((await api.put(url, body, { idempotent })).data);
const patch = async <T>(url: string, body?: unknown, idempotent = false) =>
  unwrap<T>((await api.patch(url, body, { idempotent })).data);
const del = async <T>(url: string, idempotent = false) =>
  unwrap<T>((await api.delete(url, { idempotent })).data);

export const authApi = {
  login: (body: { email: string; password: string }) =>
    api.post("/auth/login", body, { withCredentials: true }),
  register: (body: object) => post<string>("/auth/register", body),
  me: () => get<User>("/auth/me"),
  getCurrentLoggedInUser: () => get<User>("/auth/me"),
  logout: () => post("/auth/logout"),
  logoutAll: () => post("/auth/logout-all"),
  verifyEmail: (token: string) => get("/auth/verify-email", { token }),
  resendVerification: (email: string) => post("/auth/resend-verification", { email }),
  forgotPassword: (email: string) => post("/auth/forgot-password", { email }),
  resetPassword: (token: string, newPassword: string) =>
    post("/auth/reset-password", { token, newPassword }),
  changePassword: (oldPassword: string, newPassword: string) =>
    post("/auth/change-password", { oldPassword, newPassword }),
  updateUserRole: (id: number, role: string) => patch(`/auth/users/${id}/role`, { role }),
  updateUser: (id: number, body: object) => put(`/users/${id}`, body),
  deleteUser: (id: number) => del(`/users/${id}`),
};

export const researchApi = {
  papers: (params?: object) => get<Page<ResearchPaper>>("/research/papers", params),
  myPapers: (params?: object) =>
    get<Page<ResearchPaper> | ResearchPaper[]>("/research/papers/my-papers", params),
  paper: (id: number) => get<ResearchPaper>(`/research/papers/${id}`),
  search: (params: object) => get<Page<ResearchPaper>>("/research/papers/search", params),
  createPaper: (body: object) => post<ResearchPaper>("/research/papers", body, true),
  updatePaper: (id: number, body: object) =>
    put<ResearchPaper>(`/research/papers/${id}`, body, true),
  deletePaper: (id: number) => del(`/research/papers/${id}`),
  submitPaper: (id: number) => patch(`/research/papers/${id}/submit`, {}, true),
  uploadPaper: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/research/papers/${id}/upload`, form, { idempotent: true })
      .then(r => unwrap(r.data));
  },
  downloadPaper: (id: number) =>
    api.get(`/research/papers/${id}/download`, { responseType: "blob" }),
  categories: (params?: object) =>
    get<Page<{ id: number; name: string; description?: string }>>("/research/categories", params),
  category: (id: number) =>
    get<{ id: number; name: string; description?: string }>(`/research/categories/${id}`),
  fetchCategoryById: (id: number) =>
    get<{ id: number; name: string; description?: string }>(`/research/categories/${id}`),
  searchCategories: (params: object) =>
    get<Page<{ id: number; name: string; description?: string }>>(
      "/research/categories/search",
      params,
    ),
  updateCategory: (id: number, body: object) => put(`/research/categories/${id}`, body, true),
  deleteCategory: (id: number) => del(`/research/categories/${id}`),
  createCategory: (body: object) => post("/research/categories", body, true),
  publish: (id: number) => patch(`/research/papers/${id}/publish`, {}, true),
  assignReviewer: (id: number, reviewerId: number) =>
    patch(`/research/papers/${id}/assign-reviewer`, { reviewerId }, true),
  summary: (id: number) => get(`/research/papers/${id}/summary`),
  papersByAuthor: (id: number, params?: object) =>
    get<Page<ResearchPaper>>(`/research/papers/author/${id}`, params),
  changeStatus: (id: number, status: string) =>
    patch(`/research/papers/${id}/status`, { status }, true),
  deleteFile: (id: number) => del(`/research/papers/${id}/file`, true),
  fileMetadata: (id: number) => get(`/research/papers/${id}/file/metadata`),
};

export const reviewApi = {
  mine: (params?: object) => get<Page<Review>>("/review/me", params),
  stats: () =>
    get<{ pendingReviews: number; completedReviews: number; overdueReviews: number }>(
      "/review/me/statistics",
    ),
  get: (id: number) => get<Review>(`/review/${id}`),
  forPaper: (id: number, params?: object) => get<Page<Review>>(`/review/papers/${id}`, params),
  dashboard: (id: number) => get(`/review/papers/${id}/dashboard`),
  history: (id: number) => get(`/review/papers/${id}/revision-history`),
  assign: (paperId: number, reviewerId: number, deadline: string) =>
    post("/review/assign", { paperId, reviewerId, deadline }, true),
  accept: (id: number) => patch(`/review/${id}/accept`, {}, true),
  decline: (id: number) => patch(`/review/${id}/decline`, {}),
  submit: (id: number, body: object) => post(`/review/${id}/submit`, body, true),
  update: (id: number, body: object) => put(`/review/${id}`, body, true),
  remove: (id: number) => del(`/review/${id}`, true),
  editorDecision: (id: number, body: object) => post(`/review/${id}/editor-decision`, body, true),
  fetchRevisionHistory: (paperId: number) =>
    get<any[]>(`/review/papers/${paperId}/revision-history`),
  fetchPaperReviews: (paperId: number, params?: object) =>
    get<Page<Review>>(`/review/papers/${paperId}`, params),
  fetchAttachmentMetadata: (reviewId: number, attachmentId: number) =>
    get<any>(`/review/${reviewId}/attachments/${attachmentId}`),
  attachmentExists: (reviewId: number, attachmentId: number) =>
    get<boolean>(`/review/${reviewId}/attachments/${attachmentId}/exists`),
  attachmentUrl: (reviewId: number, attachmentId: number) =>
    get<string>(`/review/${reviewId}/attachments/${attachmentId}/url`),
  downloadAttachment: (reviewId: number, attachmentId: number) =>
    api.get(`/review/${reviewId}/attachments/${attachmentId}/download`, { responseType: "blob" }),
  deleteAttachment: (reviewId: number) => del(`/review/${reviewId}/attachments`),
  uploadAttachment: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/review/${id}/attachments`, form, { idempotent: true })
      .then(r => unwrap(r.data));
  },
};

export const plagiarismApi = {
  mine: (params?: object) => get<Page<any>>("/plagiarism/check/my", params),
  all: (params?: object) => get<Page<any>>("/plagiarism/check", params),
  byPaper: (id: number, params?: object) => get<Page<any>>(`/plagiarism/check/paper/${id}`, params),
  getCheck: (id: number) => get<any>(`/plagiarism/check/${id}`),
  latest: (id: number) => get<any>(`/plagiarism/check/paper/${id}/latest`),
  statusByPaper: (paperId: number) => get<any>(`/plagiarism/check/paper/${paperId}/status`),
  check: (paperId: number) => post<any>("/plagiarism/check", { paperId }, true),
  rerun: (id: number) => post<any>(`/plagiarism/check/${id}/rerun`, {}, true),
  status: (id: number) => get<any>(`/plagiarism/check/${id}/status`),
  report: (id: number) => get<any>(`/plagiarism/${id}/report`),
  downloadReport: (id: number) =>
    api.get(`/plagiarism/${id}/report/download`, { responseType: "blob" }),
  matches: (id: number, params?: object) =>
    get<Page<any>>(`/plagiarism/match/${id}/matches`, params),
  match: (id: number) => get<any>(`/plagiarism/match/${id}`),
  extract: (paperId: number) => get<any>(`/plagiarism/extract/${paperId}`),
  statistics: () => get<any>("/plagiarism/check/statistics"),
  deleteCheck: (id: number) => del(`/plagiarism/check/${id}`, true),
};

export const notificationApi = {
  mine: (params?: object) => get<Page<Notification>>("/notification/my", params),
  unread: (params?: object) => get<Page<Notification>>("/notification/unread", params),
  unreadCount: () => get<number>("/notification/unread-count"),
  get: (id: number) => get<Notification>(`/notification/${id}`),
  markRead: (id: number) => patch(`/notification/${id}/read`, {}, true),
  readAll: () => patch("/notification/read-all", {}, true),
  remove: (id: number) => del(`/notification/${id}`, true),
};

export const collaborationApi = {
  sent: (params?: object) => get<Page<any>>("/collaboration/sent", params),
  received: (params?: object) => get<Page<any>>("/collaboration/received", params),
  connections: (params?: object) => get<Page<any>>("/collaboration/connections", params),
  researchers: (params?: object) => get<Page<any>>("/collaboration/researchers/search", params),
  researcher: (id: number) => get<any>(`/collaboration/researchers/${id}`),
  request: (receiverId: number, message: string) =>
    post("/collaboration/request", { receiverId, message }, true),
  accept: (id: number) => put(`/collaboration/${id}/accept`, {}, true),
  reject: (id: number) => put(`/collaboration/${id}/reject`, {}, true),
  cancel: (id: number) => del(`/collaboration/${id}`, true),
  messages: (id: number, params?: object) =>
    get<Page<any>>(`/collaboration/${id}/messages`, params),
};

export const conversationApi = {
  mine: () => get<Conversation[]>("/conversations"),
  create: (participantId: number) => post<Conversation>("/conversations", { participantId }),
  get: (id: number) => get<Conversation>(`/conversations/${id}`),
  messages: (id: number, params?: object) =>
    get<Page<ChatMessage>>(`/conversations/${id}/messages`, params),
  unreadCount: () => get<number>("/conversations/unread-count"),
  unreadByConversation: (id: number) => get<number>(`/conversations/${id}/unread-count`),
  presence: (id: number) => get<any>(`/conversations/${id}/presence`),
  markRead: (id: number) => patch(`/conversations/${id}/read`, {}),
};

export const adminApi = {
  users: (params?: object) => get<Page<User>>("/users", params),
  searchUsers: (params?: object) => get<Page<User>>("/admin/users/search", params),
  user: (id: number) => get<User>(`/admin/users/${id}`),
  updateUser: (id: number, body: object) => put<User>(`/users/${id}`, body, true),
  deleteUser: (id: number) => del(`/users/${id}`, true),
  updateRole: (id: number, role: string) => patch(`/auth/users/${id}/role`, { role }),
  suspend: (id: number, days: number) => patch(`/admin/users/${id}/suspend`, { days }),
  unlock: (id: number) => patch(`/admin/users/${id}/unlock`, {}),
  enable: (id: number) => patch(`/admin/users/${id}/enable`, {}),
  disable: (id: number) => patch(`/admin/users/${id}/disable`, {}),
  lock: (id: number) => patch(`/admin/users/${id}/lock`, {}),
};
