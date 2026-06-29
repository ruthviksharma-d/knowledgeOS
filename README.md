# KnowledgeOS

**The AI Brain for Modern Organizations**

KnowledgeOS is a production-quality AI-powered knowledge management platform. Upload documents, ask questions in plain English, and get cited, accurate answers grounded in your actual knowledge base.

---

## Architecture

```
┌─────────────────────────────────────────────┐
│  React + TypeScript + Tailwind (Port 5173)   │
└───────────────┬─────────────────────────────┘
                │ REST
┌───────────────▼─────────────────────────────┐
│       Spring Boot API (Port 8080)            │
│  Auth │ Documents │ Chat │ Analytics         │
└──────┬────────────────────────┬─────────────┘
       │ PostgreSQL              │ HTTP
┌──────▼────────┐   ┌───────────▼─────────────┐
│  PostgreSQL   │   │  FastAPI AI Service      │
│  (Port 5432)  │   │  (Port 8000)             │
└───────────────┘   │  LangChain + Claude      │
                    │  Qdrant Vector Search    │
┌───────────────┐   └───────────┬─────────────┘
│   Redis       │               │
│  (Port 6379)  │   ┌───────────▼─────────────┐
└───────────────┘   │  Qdrant (Port 6333)      │
                    └──────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Framer Motion |
| Backend | Spring Boot 3.2, Spring Security, JWT, JPA/Hibernate, Flyway |
| AI Service | Python, FastAPI, LangChain, sentence-transformers, Claude API |
| Database | PostgreSQL 16 |
| Vector DB | Qdrant |
| Cache | Redis 7 |
| DevOps | Docker, Docker Compose, GitHub Actions, Nginx |

---

## Features

- **JWT Authentication** with refresh token rotation, RBAC (ADMIN/USER)
- **Document Upload** — PDF, DOCX, PPTX, TXT, Markdown, CSV, XLSX (up to 50MB)
- **AI Processing Pipeline** — text extraction → chunking → embedding → vector storage
- **RAG Chat** — semantic search + BM25 hybrid retrieval, cited answers from Claude
- **Semantic Search** — direct Qdrant vector search across all documents
- **Analytics Dashboard** — document counts, storage, processing health
- **Conversation History** — persistent chat sessions with message history
- **Modern UI** — dark mode, animations, responsive design

---

## Quick Start

### Prerequisites

- Docker + Docker Compose
- An Anthropic API key (or OpenAI API key)

### 1. Clone & configure

```bash
git clone <repo>
cd knowledgeos
cp .env.example .env
# Edit .env — add your ANTHROPIC_API_KEY
```

### 2. Start all services

```bash
docker compose up -d
```

This starts:
- PostgreSQL on 5432
- Redis on 6379
- Qdrant on 6333
- Spring Boot backend on 8080
- FastAPI AI service on 8000
- React frontend on 3000
- Nginx reverse proxy on 80

### 3. Open the app

Navigate to [http://localhost:3000](http://localhost:3000)

Register a new account, upload documents, and start chatting.

---

## Local Development (without Docker)

### Backend

```bash
cd backend

# Start dependencies only
docker compose up -d postgres redis qdrant

# Run Spring Boot
./mvnw spring-boot:run
# Backend available at http://localhost:8080
```

### AI Service

```bash
cd ai-service
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Add your ANTHROPIC_API_KEY

uvicorn main:app --reload --port 8000
# AI service available at http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Frontend available at http://localhost:5173
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Claude API key | — |
| `OPENAI_API_KEY` | OpenAI API key (fallback) | — |
| `LLM_PROVIDER` | `anthropic` or `openai` | `anthropic` |
| `JWT_SECRET` | JWT signing secret (32+ chars) | Included default |
| `DB_PASSWORD` | PostgreSQL password | `knowledgeos123` |

---

## API Endpoints

### Auth (`/api/v1/auth`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/register` | Create account |
| POST | `/login` | Login, get tokens |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Revoke refresh token |
| GET | `/me` | Get current user |
| PUT | `/me` | Update profile |

### Documents (`/api/v1/documents`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/` | Upload document (multipart) |
| GET | `/` | List documents (paginated, filterable) |
| GET | `/{id}` | Get document by ID |
| DELETE | `/{id}` | Delete document |

### Chat (`/api/v1/chat`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/query` | Send a question, get AI answer |
| GET | `/conversations` | List conversations |
| GET | `/conversations/{id}` | Get conversation with messages |
| DELETE | `/conversations/{id}` | Delete conversation |

### Analytics (`/api/v1/analytics`) — Admin only
| Method | Path | Description |
|--------|------|-------------|
| GET | `/overview` | Platform metrics |

### AI Service (`http://localhost:8000`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/documents/process` | Process document → embed → store |
| POST | `/api/v1/chat/query` | RAG query |
| GET | `/api/v1/search/semantic` | Semantic search |

---

## Project Structure

```
knowledgeos/
├── backend/                    # Spring Boot API
│   └── src/main/java/com/knowledgeos/
│       ├── domain/
│       │   ├── auth/           # User, JWT, registration
│       │   ├── document/       # Document CRUD + processing
│       │   ├── chat/           # Conversations + RAG chat
│       │   └── analytics/      # Metrics
│       ├── security/           # JWT filter, RBAC
│       ├── infrastructure/     # Storage, AI client
│       └── common/             # Shared DTOs, exceptions
├── frontend/                   # React + TypeScript
│   └── src/
│       ├── pages/              # All page components
│       ├── features/           # Auth, docs, chat, analytics
│       ├── components/         # UI primitives + layout
│       └── lib/                # API client, utils
├── ai-service/                 # Python FastAPI
│   └── app/
│       ├── services/           # DocumentProcessor, VectorStore, RAG
│       ├── api/v1/endpoints/   # REST endpoints
│       └── models/             # Pydantic schemas
├── infrastructure/
│   └── nginx/                  # Nginx config
├── docker-compose.yml
└── .env.example
```

---

## Database Schema

Core tables in PostgreSQL:

- `users` — auth, profile, role
- `refresh_tokens` — token rotation
- `documents` — document metadata, status, tags
- `document_chunks` — chunked text with Qdrant IDs
- `conversations` — chat session headers
- `chat_messages` — individual messages + source citations
- `search_history` — query audit log
- `audit_logs` — immutable action log

---

## RAG Pipeline

```
User Query
    → Vector search (Qdrant cosine similarity, top 10)
    → BM25 re-ranking (rank_bm25, combined score)
    → Top 5 chunks selected
    → Context assembled with citations
    → Claude generates grounded answer
    → Sources returned with response
```

---

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Open a pull request

---

## License

MIT
