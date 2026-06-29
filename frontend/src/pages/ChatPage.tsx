import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Bot, User, Loader2, Plus, Trash2, ChevronRight, FileText } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { chatApi } from '@/features/chat/api/chatApi'
import { formatRelativeTime } from '@/lib/utils'
import { getErrorMessage } from '@/lib/api'
import type { ChatMessage } from '@/types'

export function ChatPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [query, setQuery] = useState('')
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [activeConvId, setActiveConvId] = useState<string | undefined>(conversationId)
  const bottomRef = useRef<HTMLDivElement>(null)
  // Track which conversation's messages we've loaded to avoid overwriting on refetch
  const loadedConvIdRef = useRef<string | undefined>(undefined)

  // Sync activeConvId when URL route param changes (e.g. sidebar navigation)
  useEffect(() => {
    setActiveConvId(conversationId)
  }, [conversationId])

  const { data: conversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatApi.listConversations({ size: 30 }),
  })

  const { data: currentConv } = useQuery({
    queryKey: ['conversation', activeConvId],
    queryFn: () => chatApi.getConversation(activeConvId!),
    enabled: !!activeConvId,
  })

  // Only sync messages when switching to a different conversation, not on background refetch
  useEffect(() => {
    if (currentConv?.messages && currentConv.id !== loadedConvIdRef.current) {
      setLocalMessages(currentConv.messages)
      loadedConvIdRef.current = currentConv.id
    }
  }, [currentConv])

  const { mutate: sendMessage, isPending } = useMutation({
    mutationFn: (q: string) => chatApi.query({ query: q, conversationId: activeConvId }),
    onMutate: (q) => {
      // Optimistic: add user message immediately
      const userMsg: ChatMessage = {
        id: `temp-user-${Date.now()}`,
        role: 'user',
        content: q,
        createdAt: new Date().toISOString(),
      }
      setLocalMessages(prev => [...prev, userMsg])
      setQuery('')
    },
    onSuccess: (aiMsg) => {
      // Replace optimistic user message + add real assistant response
      setLocalMessages(prev => {
        const withoutTemp = prev.filter(m => !m.id.startsWith('temp-user-'))
        // Re-add the confirmed user message (inferred from history) + the assistant reply
        return [...withoutTemp, aiMsg]
      })

      // If this was a new conversation, sync the ID and update URL
      if (!activeConvId && aiMsg.conversationId) {
        setActiveConvId(aiMsg.conversationId)
        loadedConvIdRef.current = aiMsg.conversationId
        navigate(`/chat/${aiMsg.conversationId}`, { replace: true })
      }

      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: (err) => {
      // Remove the optimistic message on failure
      setLocalMessages(prev => prev.filter(m => !m.id.startsWith('temp-user-')))
      toast({ title: 'Failed to send', description: getErrorMessage(err), variant: 'destructive' })
    },
  })

  const { mutate: deleteConv } = useMutation({
    mutationFn: chatApi.deleteConversation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      setActiveConvId(undefined)
      setLocalMessages([])
      loadedConvIdRef.current = undefined
      navigate('/chat')
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [localMessages])

  const handleSend = () => {
    if (!query.trim() || isPending) return
    sendMessage(query.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const startNewChat = () => {
    setActiveConvId(undefined)
    setLocalMessages([])
    loadedConvIdRef.current = undefined
    navigate('/chat')
  }

  return (
    <div className="flex h-full">
      {/* Conversation sidebar */}
      <div className="w-64 border-r border-border flex flex-col bg-card/50">
        <div className="p-4 border-b border-border">
          <Button className="w-full gap-2" size="sm" onClick={startNewChat}>
            <Plus className="h-4 w-4" />
            New conversation
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {!conversations ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">Loading...</div>
            ) : conversations.content.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                No conversations yet.<br />Ask your first question below.
              </div>
            ) : (
              conversations.content.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => { setActiveConvId(conv.id); navigate(`/chat/${conv.id}`) }}
                  className={`w-full flex items-start gap-2 p-3 rounded-lg text-left text-sm transition-colors group ${
                    conv.id === activeConvId ? 'bg-primary/10 text-primary' : 'hover:bg-accent text-muted-foreground'
                  }`}
                >
                  <ChevronRight className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium text-foreground">{conv.title}</p>
                    <p className="text-xs">{formatRelativeTime(conv.updatedAt)}</p>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteConv(conv.id) }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-destructive transition"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        <ScrollArea className="flex-1 p-6">
          {localMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Ask anything</h2>
              <p className="text-muted-foreground max-w-sm text-sm">
                I'll search your knowledge base and give you precise, cited answers from your uploaded documents.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-2 max-w-sm w-full">
                {['What are our Q4 goals?', 'Summarize the onboarding process', 'What is our refund policy?'].map(s => (
                  <button
                    key={s}
                    onClick={() => setQuery(s)}
                    className="text-left text-sm p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-3xl mx-auto">
              <AnimatePresence initial={false}>
                {localMessages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                        <Bot className="h-4 w-4 text-primary" />
                      </div>
                    )}
                    <div className={`max-w-[80%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm ${
                          msg.role === 'user'
                            ? 'bg-primary text-primary-foreground ml-auto'
                            : 'bg-card border border-border'
                        }`}
                      >
                        {msg.role === 'assistant' ? (
                          <ReactMarkdown className="prose prose-sm dark:prose-invert max-w-none">
                            {msg.content}
                          </ReactMarkdown>
                        ) : (
                          <p>{msg.content}</p>
                        )}
                      </div>
                      {msg.sourceDocuments && msg.sourceDocuments.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.sourceDocuments.map((src, j) => (
                            <Badge key={j} variant="outline" className="text-xs gap-1">
                              <FileText className="h-2.5 w-2.5" />
                              [{j + 1}] {(src as any).title || (src as any).documentId?.slice(0, 8)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-1">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
              {isPending && (
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-card border border-border rounded-2xl px-4 py-3">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border p-4">
          <div className="max-w-3xl mx-auto flex gap-3 items-end">
            <Textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about your knowledge base... (Enter to send, Shift+Enter for new line)"
              className="resize-none min-h-[48px] max-h-32"
              rows={1}
            />
            <Button onClick={handleSend} disabled={!query.trim() || isPending} size="icon" className="shrink-0 h-12 w-12">
              {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Answers are grounded in your uploaded documents. Always verify critical information.
          </p>
        </div>
      </div>
    </div>
  )
}
