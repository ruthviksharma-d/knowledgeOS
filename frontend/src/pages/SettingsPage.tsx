import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Brain, Database, Zap, Shield } from 'lucide-react'

const settings = [
  {
    section: 'AI Configuration',
    icon: Brain,
    items: [
      { label: 'LLM Provider', value: 'Claude (Anthropic)', badge: 'Active' },
      { label: 'Embedding Model', value: 'all-MiniLM-L6-v2', badge: 'Local' },
      { label: 'Max Context Tokens', value: '2,048', badge: null },
    ],
  },
  {
    section: 'Vector Database',
    icon: Database,
    items: [
      { label: 'Provider', value: 'Qdrant', badge: 'Connected' },
      { label: 'Collection', value: 'knowledgeos_docs', badge: null },
      { label: 'Retrieval Top-K', value: '10 candidates → 5 final', badge: null },
    ],
  },
  {
    section: 'Processing',
    icon: Zap,
    items: [
      { label: 'Chunk Size', value: '512 tokens', badge: null },
      { label: 'Chunk Overlap', value: '64 tokens', badge: null },
      { label: 'Max File Size', value: '50 MB', badge: null },
    ],
  },
  {
    section: 'Security',
    icon: Shield,
    items: [
      { label: 'Authentication', value: 'JWT + Refresh Tokens', badge: 'Enabled' },
      { label: 'Access Control', value: 'Role-Based (RBAC)', badge: 'Enabled' },
      { label: 'Token Expiry', value: '15 min access / 7 day refresh', badge: null },
    ],
  },
]

export function SettingsPage() {
  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">System configuration and platform settings.</p>
      </div>

      {settings.map(section => (
        <Card key={section.section}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <section.icon className="h-4 w-4 text-primary" />
              {section.section}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {section.items.map(item => (
                <div key={item.label} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{item.value}</span>
                    {item.badge && (
                      <Badge variant="secondary" className="text-xs">{item.badge}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
