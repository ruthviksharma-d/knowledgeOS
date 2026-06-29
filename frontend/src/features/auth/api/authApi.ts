import { api } from '@/lib/api'
import type { AuthResponse, ApiResponse, User } from '@/types'

export const authApi = {
  register: async (data: { fullName: string; email: string; password: string }) => {
    const res = await api.post<ApiResponse<AuthResponse>>('/auth/register', data)
    return res.data.data
  },

  login: async (data: { email: string; password: string }) => {
    const res = await api.post<ApiResponse<AuthResponse>>('/auth/login', data)
    return res.data.data
  },

  logout: async () => {
    await api.post('/auth/logout')
  },

  getMe: async () => {
    const res = await api.get<ApiResponse<User>>('/auth/me')
    return res.data.data
  },

  updateProfile: async (data: { fullName: string; avatarUrl?: string }) => {
    const res = await api.put<ApiResponse<User>>('/auth/me', data)
    return res.data.data
  },
}
