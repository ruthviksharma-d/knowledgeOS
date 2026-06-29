import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Trash2, FileText, RefreshCw, Upload, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { documentsApi } from '@/features/documents/api/documentsApi'
import { formatBytes, formatRelativeTime, STATUS_COLORS, FILE_TYPE_COLORS } from '@/lib/utils'
import { getErrorMessage } from '@/lib/api'

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

const FILE_TYPES = ['PDF', 'DOCX', 'PPTX', 'TXT', 'MD', 'CSV', 'XLSX']
const STATUSES = ['PENDING', 'PROCESSING', 'READY', 'FAILED']

export function DocumentsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [fileType, setFileType] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Debounce search to avoid request per keystroke
  const search = useDebounce(searchInput, 300)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['documents', search, fileType, status, page],
    queryFn: () => documentsApi.list({
      search: search || undefined,
      fileType: fileType || undefined,
      status: status || undefined,
      page,
      size: 20,
    }),
  })

  const deleteMutation = useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast({ title: 'Document deleted' })
      setConfirmDelete(null)
    },
    onError: (err) => toast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'destructive' }),
  })

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {data?.totalElements ?? 0} total documents
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button asChild className="gap-2">
            <Link to="/upload"><Upload className="h-4 w-4" />Upload</Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            className="pl-9"
            value={searchInput}
            onChange={e => { setSearchInput(e.target.value); setPage(0) }}
          />
        </div>
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={fileType}
          onChange={e => { setFileType(e.target.value); setPage(0) }}
        >
          <option value="">All types</option>
          {FILE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={status}
          onChange={e => { setStatus(e.target.value); setPage(0) }}
        >
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-3 p-4 rounded-lg border border-destructive/30 bg-destructive/5"
          >
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
            <p className="text-sm flex-1">Are you sure you want to delete this document? This cannot be undone.</p>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => deleteMutation.mutate(confirmDelete)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-4">
                  <div className="w-12 h-4 rounded bg-muted animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-64 rounded bg-muted animate-pulse" />
                    <div className="h-3 w-32 rounded bg-muted animate-pulse" />
                  </div>
                  <div className="h-5 w-16 rounded-full bg-muted animate-pulse" />
                </div>
              ))}
            </div>
          ) : data?.content.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No documents found</p>
              <p className="text-sm mt-1">Try adjusting your filters or upload a new document</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.content.map((doc, i) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-muted/30 transition-colors group"
                >
                  <div className={`text-xs font-bold w-12 ${FILE_TYPE_COLORS[doc.fileType] ?? 'text-gray-400'}`}>
                    {doc.fileType}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatBytes(doc.fileSize)} • {doc.chunkCount ?? 0} chunks • {doc.uploadedBy}
                    </p>
                  </div>
                  {doc.tags.length > 0 && (
                    <div className="hidden md:flex gap-1 flex-wrap max-w-[200px]">
                      {doc.tags.slice(0, 3).map(tag => (
                        <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  )}
                  <Badge className={`text-xs ${STATUS_COLORS[doc.status]}`} variant="outline">
                    {doc.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground hidden lg:block w-24 text-right">
                    {formatRelativeTime(doc.createdAt)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmDelete(doc.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {page * 20 + 1}–{Math.min((page + 1) * 20, data.totalElements)} of {data.totalElements}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={data.last} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
