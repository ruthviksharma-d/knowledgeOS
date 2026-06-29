import { api } from '@/lib/api'
import type { AnalyticsOverview, ApiResponse } from '@/types'

export const analyticsApi = {
  getOverview: async () => {
    const res = await api.get<ApiResponse<AnalyticsOverview>>('/analytics/overview')
    return res.data.data
  },
}
