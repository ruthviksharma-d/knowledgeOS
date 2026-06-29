-- V2: Add composite indexes for common query patterns

-- chat_messages: queries filter by conversation_id and order by created_at
CREATE INDEX IF NOT EXISTS idx_messages_conv_created
    ON chat_messages(conversation_id, created_at ASC);

-- Drop the standalone created_at index (covered by composite above)
DROP INDEX IF EXISTS idx_messages_created_at;

-- conversations: queries filter by user_id and order by updated_at DESC
CREATE INDEX IF NOT EXISTS idx_conversations_user_updated
    ON conversations(user_id, updated_at DESC) WHERE deleted_at IS NULL;

-- documents: queries filter by user_id and order by created_at DESC
CREATE INDEX IF NOT EXISTS idx_documents_user_created
    ON documents(user_id, created_at DESC) WHERE deleted_at IS NULL;

-- search_history: queries filter by user_id and order by created_at
CREATE INDEX IF NOT EXISTS idx_search_history_user_created
    ON search_history(user_id, created_at DESC);
