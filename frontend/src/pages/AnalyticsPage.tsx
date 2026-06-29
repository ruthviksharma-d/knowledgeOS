import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { BarChart3, FileText, Users, MessageSquare, HardDrive, CheckCircle, Clock, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { analyticsApi } from '@/features/analytics/api/analyticsApi'
import { formatBytes } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

export function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: analyticsApi.getOverview,
  })

  if (isLoading || !data) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-muted-foreground animate-pulse">Loading analytics...</div>
      </div>
    )
  }

  const statusData = [
    { name: 'Ready', value: Number(data.documentsReady), color: '#22c55e' },
    { name: 'Processing', value: Number(data.documentsProcessing), color: '#f59e0b' },
    { name: 'Failed', value: Number(data.documentsFailed), color: '#ef4444' },
  ].filter(d => d.value > 0)

  const overviewCards = [
    { label: 'Total Documents', value: data.totalDocuments, icon: FileText, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Total Users', value: data.totalUsers, icon: Users, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Conversations', value: data.totalConversations, icon: MessageSquare, color: 'text-green-400', bg: 'bg-green-400/10' },
    { label: 'Storage Used', value: data.storageUsedFormatted, icon: HardDrive, color: 'text-orange-400', bg: 'bg-orange-400/10' },
  ]

  const docStatusCards = [
    { label: 'Ready', value: data.documentsReady, icon: CheckCircle, color: 'text-green-400' },
    { label: 'Processing', value: data.documentsProcessing, icon: Clock, color: 'text-yellow-400' },
    { label: 'Failed', value: data.documentsFailed, icon: XCircle, color: 'text-red-400' },
  ]

  const readyPct = data.totalDocuments > 0 ? (Number(data.documentsReady) / Number(data.totalDocuments)) * 100 : 0

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your knowledge base health and usage.</p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {overviewCards.map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{card.label}</p>
                    <p className="text-3xl font-bold mt-1">{card.value}</p>
                  </div>
                  <div className={`rounded-lg p-2.5 ${card.bg}`}>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document health */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Document Processing Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Processing success rate</span>
                <span className="font-medium">{readyPct.toFixed(1)}%</span>
              </div>
              <Progress value={readyPct} className="h-2" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              {docStatusCards.map(s => (
                <div key={s.label} className="text-center p-4 rounded-lg bg-muted/30">
                  <s.icon className={`h-6 w-6 mx-auto mb-2 ${s.color}`} />
                  <p className="text-2xl font-bold">{s.value.toString()}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pie chart */}
        {statusData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Document Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [v, 'Documents']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {statusData.map(s => (
                  <div key={s.name} className="flex items-center gap-1.5 text-sm">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                    <span className="text-muted-foreground">{s.name}</span>
                    <span className="font-medium">{s.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
