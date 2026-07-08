import { relations } from 'drizzle-orm';
import { boolean, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar, index } from 'drizzle-orm/pg-core';
import { customType } from "drizzle-orm/pg-core";

const vector = customType<{ data: number[] }>({
  dataType() {
    return 'vector(1536)';
  },
});

export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'USER']);
export const docStatusEnum = pgEnum('doc_status', ['PROCESSING', 'ACTIVE', 'ERROR']);
export const messageRoleEnum = pgEnum('message_role', ['USER', 'ASSISTANT']);
export const feedbackTypeEnum = pgEnum('feedback_type', ['POSITIVE', 'NEGATIVE', 'NONE']);

// 1. Organizações (Tenants)
export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// 2. Usuários
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  role: userRoleEnum('role').notNull().default('USER'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  orgEmailIdx: uniqueIndex('idx_user_org_email').on(table.orgId, table.email),
}));

// 3. Documentos (Manuais/Apostilas)
export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  s3Url: text('s3_url').notNull(),
  fileHash: varchar('file_hash', { length: 64 }).notNull(),
  status: docStatusEnum('status').notNull().default('PROCESSING'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  orgStatusIdx: index('idx_documents_org_status').on(table.orgId, table.status),
}));

// 4. Chunks Vetoriais
export const documentChunks = pgTable('document_chunks', {
  id: uuid('id').primaryKey().defaultRandom(),
  documentId: uuid('document_id').references(() => documents.id, { onDelete: 'cascade' }).notNull(),
  orgId: uuid('org_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  content: text('content').notNull(),
  pageNumber: integer('page_number').notNull(),
  embedding: vector('embedding').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// 5. Sessões de Chat
export const chatSessions = pgTable('chat_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  orgId: uuid('org_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).default('Nova conversa'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  userCreatedAtIdx: index('idx_chat_sessions_user').on(table.userId, table.createdAt),
}));

// 6. Mensagens do Chat
export const chatMessages = pgTable('chat_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').references(() => chatSessions.id, { onDelete: 'cascade' }).notNull(),
  role: messageRoleEnum('role').notNull(),
  content: text('content').notNull(),
  promptTokens: integer('prompt_tokens').default(0),
  completionTokens: integer('completion_tokens').default(0),
  isFallback: boolean('is_fallback').default(false),
  feedback: feedbackTypeEnum('feedback').notNull().default('NONE'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// 7. Lacunas de Conhecimento (Knowledge Gaps)
export const knowledgeGaps = pgTable('knowledge_gaps', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  queryText: text('query_text').notNull(),
  hitCount: integer('hit_count').default(1),
  lastOccurrence: timestamp('last_occurrence', { withTimezone: true }).defaultNow(),
}, (table) => ({
  orgQueryIdx: uniqueIndex('idx_org_query').on(table.orgId, table.queryText),
}));
