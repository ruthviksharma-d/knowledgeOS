export interface User {
  id: string
  email: string
  fullName: string
  avatarUrl?: string
  role: 'ADMIN' | 'USER'
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  user: User
}

export interface Document {
  id: string
  title: string
  description?: string
  fileName: string
  fileSize: number
  mimeType: string
  fileType: string
  tags: string[]
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED'
  chunkCount?: number
  wordCount?: number
  language?: string
  errorMessage?: string
  uploadedBy: string
  createdAt: string
  updatedAt: string
}

export interface ChatMessage {
  id: string
  conversationId?: string
  role: 'user' | 'assistant'
  content: string
  sourceDocuments?: SourceDoc[]
  createdAt: string
}

export interface SourceDoc {
  documentId: string
  title: string
  chunk: string
  score: number
  chunkIndex: number
}

export interface Conversation {
  id: string
  title: string
  messageCount: number
  createdAt: string
  updatedAt: string
  messages?: ChatMessage[]
}

export interface AnalyticsOverview {
  totalDocuments: number
  totalUsers: number
  totalConversations: number
  storageUsedBytes: number
  documentsReady: number
  documentsProcessing: number
  documentsFailed: number
  storageUsedFormatted: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
  error?: string
}
