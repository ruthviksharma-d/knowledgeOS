import { api } from '@/lib/api'
import type { ChatMessage, Conversation, PageResponse, ApiResponse } from '@/types'

export const chatApi = {
  query: async (data: { query: string; conversationId?: string }) => {
    const res = await api.post<ApiResponse<ChatMessage>>('/chat/query', data)
    return res.data.data
  },

  listConversations: async (params?: { page?: number; size?: number }) => {
    const res = await api.get<ApiResponse<PageResponse<Conversation>>>('/chat/conversations', { params })
    return res.data.data
  },

  getConversation: async (id: string) => {
    const res = await api.get<ApiResponse<Conversation>>(`/chat/conversations/${id}`)
    return res.data.data
  },

  deleteConversation: async (id: string) => {
    await api.delete(`/chat/conversations/${id}`)
  },
}
