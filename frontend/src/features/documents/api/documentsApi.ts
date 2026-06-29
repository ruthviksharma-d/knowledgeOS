import { api } from '@/lib/api'
import type { Document, PageResponse, ApiResponse } from '@/types'

export const documentsApi = {
  list: async (params: {
    search?: string
    fileType?: string
    status?: string
    page?: number
    size?: number
  }) => {
    const res = await api.get<ApiResponse<PageResponse<Document>>>('/documents', { params })
    return res.data.data
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Document>>(`/documents/${id}`)
    return res.data.data
  },

  upload: async (formData: FormData) => {
    const res = await api.post<ApiResponse<Document>>('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data.data
  },

  delete: async (id: string) => {
    await api.delete(`/documents/${id}`)
  },
}
