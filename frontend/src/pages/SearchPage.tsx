import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Loader2, FileText, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { api, getErrorMessage } from '@/lib/api'

interface SearchResult {
  document_id: string
  title: string
  content: string
  score: number
  chunk_index: number
}

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [searched, setSearched] = useState(false)
  const [lastQuery, setLastQuery] = useState('')
  const { toast } = useToast()

  const { mutate, isPending } = useMutation({
    mutationFn: async (q: string) => {
      // Route through backend proxy — do NOT call AI service directly
      const res = await api.get('/search/semantic', { params: { q, top_k: 10 } })
      return res.data.results as SearchResult[]
    },
    onSuccess: (data, q) => {
      setResults(data)
      setLastQuery(q)
      setSearched(true)
    },
    onError: (err) => {
      setSearched(true)
      setResults([])
      toast({
        title: 'Search failed',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    },
  })

  const handleSearch = () => {
    if (!query.trim()) return
    mutate(query.trim())
  }

  return (
    <div className="p-8 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Semantic Search</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Search across all your documents using AI-powered semantic similarity.
        </p>
      </div>

      {/* Search input */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 h-11"
            placeholder='Try "What is our vacation policy?" or "Q4 product roadmap"...'
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <Button onClick={handleSearch} disabled={!query.trim() || isPending} className="gap-2 h-11">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
          Search
        </Button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {searched && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm text-muted-foreground mb-4">
              {results.length} result{results.length !== 1 ? 's' : ''} for &ldquo;{lastQuery}&rdquo;
            </p>
            {results.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Search className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p className="font-medium">No results found</p>
                <p className="text-sm mt-1">Try a different query or upload more documents</p>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((r, i) => (
                  <motion.div
                    key={`${r.document_id}-${r.chunk_index}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card className="hover:border-primary/30 transition-colors">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                            <p className="font-semibold text-sm">{r.title || 'Untitled Document'}</p>
                          </div>
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {(r.score * 100).toFixed(0)}% match
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                          {r.content}
                        </p>
                        <p className="text-xs text-muted-foreground mt-3">
                          Chunk {r.chunk_index + 1} · Doc {r.document_id.slice(0, 8)}…
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!searched && (
        <div className="text-center py-20 text-muted-foreground">
          <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-primary/60" />
          </div>
          <p className="font-medium">Search your knowledge base</p>
          <p className="text-sm mt-1">Enter a query above to find relevant content across all your documents</p>
        </div>
      )}
    </div>
  )
}
