import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Brain, Zap, Search, Lock, ArrowRight, FileText, MessageSquare, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'

const features = [
  {
    icon: FileText,
    title: 'Smart Document Processing',
    desc: 'Upload PDFs, Word docs, presentations, and more. AI extracts, chunks, and indexes every word automatically.',
  },
  {
    icon: MessageSquare,
    title: 'Conversational AI Search',
    desc: 'Ask questions in plain English. Get precise answers with source citations, not just a list of links.',
  },
  {
    icon: Search,
    title: 'Hybrid Semantic Search',
    desc: 'Combines vector similarity and keyword search for the most relevant results every time.',
  },
  {
    icon: BarChart3,
    title: 'Knowledge Analytics',
    desc: 'Understand how your knowledge base is being used. Track queries, document coverage, and gaps.',
  },
  {
    icon: Zap,
    title: 'Instant Answers',
    desc: 'Sub-second retrieval across thousands of documents. No more digging through folders.',
  },
  {
    icon: Lock,
    title: 'Enterprise Security',
    desc: 'JWT authentication, RBAC, and audit logs ensure your knowledge stays private and compliant.',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <Brain className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold">KnowledgeOS</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild>
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link to="/register">Get started</Link>
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center text-center px-6 pt-24 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 text-sm text-primary">
            <Zap className="h-3.5 w-3.5" />
            Powered by Claude AI
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 max-w-4xl">
            The AI Brain for{' '}
            <span className="bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">
              Modern Organizations
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mb-10">
            Stop searching. Start knowing. KnowledgeOS indexes all your documents and lets you
            ask questions in plain language — with cited, accurate answers.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="gap-2">
              <Link to="/register">
                Start for free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-8 py-20 max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-4">Everything your team needs</h2>
          <p className="text-muted-foreground text-lg">
            One platform to store, search, and chat with all your organizational knowledge.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border bg-card p-6 hover:border-primary/30 transition-colors"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-8 py-20 text-center">
        <div className="mx-auto max-w-2xl rounded-2xl border border-primary/20 bg-primary/5 p-12">
          <Brain className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">Ready to unlock your knowledge?</h2>
          <p className="text-muted-foreground mb-8">
            Upload your first document and get AI-powered answers in minutes.
          </p>
          <Button size="lg" asChild className="gap-2">
            <Link to="/register">
              Create your account <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <p>© 2026 KnowledgeOS. Built for teams who move fast.</p>
      </footer>
    </div>
  )
}
