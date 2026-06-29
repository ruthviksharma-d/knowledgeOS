import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { FileText, MessageSquare, HardDrive, Users, TrendingUp, Clock, ArrowRight, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { documentsApi } from '@/features/documents/api/documentsApi'
import { chatApi } from '@/features/chat/api/chatApi'
import { analyticsApi } from '@/features/analytics/api/analyticsApi'
import { useAuthStore } from '@/features/auth/store/authStore'
import { formatBytes, formatRelativeTime, STATUS_COLORS, FILE_TYPE_COLORS } from '@/lib/utils'

function StatCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="h-3 w-20 rounded bg-muted animate-pulse" />
            <div className="h-8 w-16 rounded bg-muted animate-pulse" />
            <div className="h-3 w-24 rounded bg-muted animate-pulse" />
          </div>
          <div className="h-10 w-10 rounded-lg bg-muted animate-pulse" />
        </div>
      </CardContent>
    </Card>
  )
}

function DocumentRowSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
      <div className="w-10 h-4 rounded bg-muted animate-pulse" />
      <div className="flex-1 space-y-1">
        <div className="h-4 w-48 rounded bg-muted animate-pulse" />
        <div className="h-3 w-24 rounded bg-muted animate-pulse" />
      </div>
      <div className="h-5 w-16 rounded-full bg-muted animate-pulse" />
    </div>
  )
}

export function DashboardPage() {
  const user = useAuthStore(s => s.user)
  const isAdmin = user?.role === 'ADMIN'

  const { data: docs, isLoading: docsLoading } = useQuery({
    queryKey: ['documents', 'recent'],
    queryFn: () => documentsApi.list({ size: 5 }),
  })

  const { data: conversations, isLoading: convsLoading } = useQuery({
    queryKey: ['conversations', 'recent'],
    queryFn: () => chatApi.listConversations({ size: 5 }),
  })

  const { data: analytics } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: analyticsApi.getOverview,
    enabled: isAdmin,
  })

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const storageDisplay = isAdmin && analytics
    ? analytics.storageUsedFormatted
    : docs?.totalElements
    ? `${docs.totalElements} docs`
    : '—'

  const stats = [
    {
      label: 'Documents',
      value: docs?.totalElements ?? '—',
      icon: FileText,
      color: 'text-blue-400',
      bg: 'bg-blue-400/10',
      sub: docsLoading ? 'Loading...' : `${docs?.content.filter(d => d.status === 'READY').length ?? 0} ready`,
    },
    {
      label: 'Conversations',
      value: conversations?.totalElements ?? '—',
      icon: MessageSquare,
      color: 'text-purple-400',
      bg: 'bg-purple-400/10',
      sub: 'Total chats',
    },
    {
      label: isAdmin ? 'Storage' : 'Knowledge',
      value: storageDisplay,
      icon: HardDrive,
      color: 'text-green-400',
      bg: 'bg-green-400/10',
      sub: isAdmin ? 'Total used' : 'Documents indexed',
    },
    {
      label: 'Account',
      value: user?.role ?? '—',
      icon: Users,
      color: 'text-orange-400',
      bg: 'bg-orange-400/10',
      sub: user?.email ?? '',
    },
  ]

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold">{greeting}, {user?.fullName?.split(' ')[0]} 👋</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening in your knowledge base.</p>
      </motion.div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3">
        <Button asChild className="gap-2">
          <Link to="/upload"><Zap className="h-4 w-4" />Upload document</Link>
        </Button>
        <Button variant="outline" asChild className="gap-2">
          <Link to="/chat"><MessageSquare className="h-4 w-4" />Ask a question</Link>
        </Button>
        <Button variant="outline" asChild className="gap-2">
          <Link to="/search"><TrendingUp className="h-4 w-4" />Search knowledge</Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {docsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{s.label}</p>
                      <p className="text-2xl font-bold mt-1">{s.value}</p>
                      <p className="text-xs text-muted-foreground mt-1 truncate max-w-[120px]">{s.sub}</p>
                    </div>
                    <div className={`rounded-lg p-2.5 ${s.bg}`}>
                      <s.icon className={`h-5 w-5 ${s.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent documents */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Documents</CardTitle>
            <Button variant="ghost" size="sm" asChild className="gap-1 text-xs">
              <Link to="/documents">View all <ArrowRight className="h-3 w-3" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {docsLoading ? (
              Array.from({ length: 3 }).map((_, i) => <DocumentRowSkeleton key={i} />)
            ) : docs?.content.length ? (
              docs.content.map(doc => (
                <div key={doc.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className={`text-xs font-bold w-10 text-center ${FILE_TYPE_COLORS[doc.fileType] ?? 'text-gray-400'}`}>
                    {doc.fileType}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(doc.fileSize)}</p>
                  </div>
                  <Badge className={`text-xs ${STATUS_COLORS[doc.status]}`} variant="outline">
                    {doc.status}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No documents yet</p>
                <Button size="sm" variant="outline" asChild className="mt-3">
                  <Link to="/upload">Upload your first document</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent conversations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Conversations</CardTitle>
            <Button variant="ghost" size="sm" asChild className="gap-1 text-xs">
              <Link to="/chat">View all <ArrowRight className="h-3 w-3" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {convsLoading ? (
              Array.from({ length: 3 }).map((_, i) => <DocumentRowSkeleton key={i} />)
            ) : conversations?.content.length ? (
              conversations.content.map(conv => (
                <Link
                  key={conv.id}
                  to={`/chat/${conv.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <MessageSquare className="h-4 w-4 text-purple-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{conv.title}</p>
                    <p className="text-xs text-muted-foreground">{conv.messageCount} messages</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {formatRelativeTime(conv.updatedAt)}
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No conversations yet</p>
                <Button size="sm" variant="outline" asChild className="mt-3">
                  <Link to="/chat">Start chatting</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
