import { useState, useCallback, useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, FileText, CheckCircle, Loader2, Tag } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { documentsApi } from '@/features/documents/api/documentsApi'
import { formatBytes, FILE_TYPE_COLORS } from '@/lib/utils'
import { getErrorMessage } from '@/lib/api'

const ACCEPTED_EXTENSIONS = ['pdf', 'docx', 'pptx', 'txt', 'md', 'csv', 'xlsx', 'html']
const ACCEPTED_TYPES_DISPLAY = ACCEPTED_EXTENSIONS.map(e => e.toUpperCase()).join(', ')
const MAX_SIZE = 50 * 1024 * 1024

function getFileType(fileName: string): string {
  return (fileName.split('.').pop() ?? 'OTHER').toUpperCase()
}

export function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cleanup navigation timer on unmount
  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current)
    }
  }, [])

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('file', file!)
      if (title) fd.append('title', title)
      if (description) fd.append('description', description)
      if (tags) fd.append('tags', tags)
      return documentsApi.upload(fd)
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast({ title: 'Document uploaded!', description: `"${doc.title}" is being processed.` })
      navTimerRef.current = setTimeout(() => navigate('/documents'), 1500)
    },
    onError: (err) => {
      toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' })
    },
  })

  const validateAndSet = useCallback((f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      toast({
        title: 'Unsupported file type',
        description: `Accepted formats: ${ACCEPTED_TYPES_DISPLAY}`,
        variant: 'destructive',
      })
      return
    }
    if (f.size > MAX_SIZE) {
      toast({ title: 'File too large', description: 'Maximum file size is 50MB', variant: 'destructive' })
      return
    }
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ''))
  }, [title, toast])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) validateAndSet(dropped)
  }, [validateAndSet])

  const fileType = file ? getFileType(file.name) : null

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Upload Document</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Supports {ACCEPTED_TYPES_DISPLAY} files up to 50MB.
        </p>
      </div>

      {/* Drop zone */}
      <Card
        className={`border-2 border-dashed transition-colors cursor-pointer ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
        }`}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !file && document.getElementById('file-input')?.click()}
      >
        <CardContent className="py-12 text-center">
          <input
            id="file-input"
            type="file"
            accept={ACCEPTED_EXTENSIONS.map(e => `.${e}`).join(',')}
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) validateAndSet(f) }}
          />
          <AnimatePresence mode="wait">
            {file ? (
              <motion.div
                key="file"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10">
                  <FileText className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {fileType && <span className={`font-medium ${FILE_TYPE_COLORS[fileType] ?? ''}`}>{fileType}</span>}
                    {' • '}{formatBytes(file.size)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-muted-foreground"
                  onClick={e => { e.stopPropagation(); setFile(null); setTitle('') }}
                >
                  <X className="h-3.5 w-3.5" />Remove
                </Button>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-muted">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium">Drop your file here</p>
                  <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
                </div>
                <p className="text-xs text-muted-foreground">{ACCEPTED_TYPES_DISPLAY}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Metadata form */}
      {file && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Document Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Document title" />
              </div>
              <div className="space-y-2">
                <Label>Description <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Brief description of this document..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  Tags <span className="text-muted-foreground text-xs">(comma-separated)</span>
                </Label>
                <Input
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                  placeholder="engineering, policy, q4-2025"
                />
              </div>
            </CardContent>
          </Card>

          <Button
            className="w-full gap-2"
            size="lg"
            onClick={() => mutate()}
            disabled={isPending || isSuccess}
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSuccess && <CheckCircle className="h-4 w-4" />}
            {isPending ? 'Uploading...' : isSuccess ? 'Uploaded! Redirecting...' : 'Upload & Process'}
          </Button>
        </motion.div>
      )}
    </div>
  )
}
