# Arquitetura da Service de Consulta do Chat (RAG Híbrido + Cache Semântico)

Como o nosso ambiente no AI Studio utiliza Node.js e TypeScript para o backend (Express) e frontend (React), adaptamos a mesma lógica de produção de alto desempenho desenhada no PRD para este stack.

## 1. O Fluxo de Consulta (Backend Service em Node.js)

O pipeline de consulta de chat é o momento em que a arquitetura RAG mostra o seu valor. A service realiza as seguintes etapas, na ordem:

1. **Validação e Contexto:** O endpoint recebe a requisição (`sessionId`, `orgId` e `userMessage`).
2. **Hit no Cache Semântico (Redis/Postgres):** Gera um embedding da pergunta e consulta a tabela `semantic_cache`. Se houver uma resposta para uma pergunta > 95% similar com os mesmos filtros de RLS, retorna em *milissegundos* sem chamar o LLM (Economia de tokens).
3. **Busca Híbrida (HNSW + Keyword):** Injeta o `orgId` na sessão do Postgres (RLS) e consulta a tabela `document_chunks` usando uma query de Similaridade de Cosseno no índice HNSW, combinada com uma busca GIN para palavras exatas.
4. **Knowledge Gaps Tracking:** Se a busca vetorial retornar *scores* muito baixos (< 0.65), a aplicação salva o registro na tabela `knowledge_gaps` para auditoria e aborta o LLM.
5. **Montagem do Prompt:** Recupera o histórico das últimas 4 mensagens da `chat_messages`, concatena com os chunks recuperados e o System Prompt.
6. **LLM Inference (Gemini/OpenAI):** Dispara a geração de forma mapeada usando as citações de documento exigidas.
7. **Persistência & Retorno:** Salva a resposta do bot na tabela `chat_messages` e popula o cache semântico de volta.

## 2. Implementação da Service (TypeScript / Drizzle ORM)

Esta será a base da implementação na nossa API Express, respeitando o modelo relacional definido:

```typescript
// src/services/chatService.ts
import { db } from '../db/db';
import { documentChunks, chatMessages, semanticCache, knowledgeGaps } from '../db/schema';
import { sql, eq, and, desc } from 'drizzle-orm';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const SIMILARITY_THRESHOLD = 0.65;
const CACHE_THRESHOLD = 0.95;

export async function processChatQuery(orgId: string, sessionId: string, userQuery: string) {
  // 1. Gerar Embedding da Pergunta
  const queryEmbedding = await generateEmbedding(userQuery);

  // 2. Verificar Cache Semântico (Postgres Vector)
  const cachedResponse = await db.execute(sql`
    SELECT response_text, 1 - (question_embedding <=> ${JSON.stringify(queryEmbedding)}) as similarity
    FROM semantic_cache
    WHERE org_id = ${orgId}
    ORDER BY question_embedding <=> ${JSON.stringify(queryEmbedding)}
    LIMIT 1
  `);

  if (cachedResponse.rows.length > 0 && (cachedResponse.rows[0].similarity as number) >= CACHE_THRESHOLD) {
    return cachedResponse.rows[0].response_text;
  }

  // 3. Busca Vetorial com RLS Seguro e Índice HNSW
  // Ativação do RLS a nível de transação para segurança absoluta
  const chunks = await db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL app.current_org_id = ${orgId}`);
    
    return await tx.execute(sql`
      SELECT id, content, page_number,
             1 - (embedding <=> ${JSON.stringify(queryEmbedding)}) as similarity
      FROM document_chunks
      WHERE 1 - (embedding <=> ${JSON.stringify(queryEmbedding)}) >= ${SIMILARITY_THRESHOLD}
      ORDER BY embedding <=> ${JSON.stringify(queryEmbedding)}
      LIMIT 3
    `);
  });

  // 4. Tratamento de Insuficiência de Conhecimento (Knowledge Gaps)
  if (chunks.rows.length === 0) {
    await db.insert(knowledgeGaps).values({
      orgId, queryText: userQuery, hitCount: 1
    }).onConflictDoUpdate({
      target: [knowledgeGaps.orgId, knowledgeGaps.queryText],
      set: { 
        hitCount: sql\`\${knowledgeGaps.hitCount} + 1\`,
        lastOccurrence: new Date()
      }
    });
    
    return "Não encontrei essa informação nos manuais fornecidos.";
  }

  // 5. Montagem do Contexto RAG e Prompt
  const contextBlock = chunks.rows.map(row => 
    `ID: [${row.id}]\nPágina: ${row.page_number}\nTexto: ${row.content}`
  ).join('\\n---\\n');

  const systemPrompt = `[DIRETRIZES DO DOCUGUIDE AI]... (System Prompt Mestre Aqui)\\n\\n=== CONTEXTO DOS MANUAIS ===\\n${contextBlock}`;

  // 6. Chamada à LLM
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: userQuery,
    config: { systemInstruction: systemPrompt, temperature: 0.1 }
  });

  const botReply = response.text || "Desculpe, não consegui processar a resposta.";

  // 7. População do Cache Semântico
  await db.insert(semanticCache).values({
    orgId,
    questionText: userQuery,
    questionEmbedding: queryEmbedding,
    responseText: botReply
  });

  return botReply;
}
```
