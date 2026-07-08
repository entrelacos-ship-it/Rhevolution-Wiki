# Arquitetura do Worker de Processamento RAG (DocuGuide AI)

## 1. Visão Geral do Pipeline (Assíncrono)

O pipeline de processamento é projetado para lidar com o upload e a fragmentação (chunking) de manuais de forma assíncrona, usando um worker para não bloquear o servidor principal.

```mermaid
graph TD
    A[Upload do Usuário via UI] --> B[S3/GCS Storage]
    B --> C[FastAPI Principal - POST /upload]
    C --> D{Enfileirar Task}
    D --> |RabbitMQ / Redis Queue| E(Worker Assíncrono)
    E --> F[PDF Parser / OCR]
    F --> G[Text Splitter]
    G --> H[OpenAI / text-embedding-3-small]
    H --> I[(PostgreSQL + pgvector)]
    I -.-> |RLS Policy| J[Disponível para Busca (Chat)]
```

## 2. Diagrama de Fluxo de Código (FastAPI Worker)

Este é o fluxo lógico do script `worker.py`, responsável pela ingestão pesada.

```python
# Pseudo-código de fluxo lógico (Python/FastAPI Worker Pattern)

import asyncio
from sentence_transformers import SentenceTransformer
from langchain.text_splitter import RecursiveCharacterTextSplitter

async def process_document_task(document_id: str, org_id: str, file_path: str):
    # 1. Atualizar status na tabela documents
    await db.execute(
        "UPDATE documents SET status = 'PROCESSING' WHERE id = $1", 
        (document_id,)
    )
    
    try:
        # 2. Extração de Texto (Ex: PyMuPDF)
        raw_text_pages = extract_text_from_pdf(file_path)
        
        # 3. Estratégia de Fragmentação (Chunking)
        # Tamanhos projetados para maximizar contexto no embedding
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            separators=["\n\n", "\n", ".", " ", ""]
        )
        
        chunks_to_insert = []
        
        for page_num, text in raw_text_pages:
            chunks = splitter.split_text(text)
            
            for chunk_content in chunks:
                # 4. Geração do Embedding Vetorial (Batch API se possível)
                embedding = await generate_embedding(chunk_content, model="text-embedding-3-small")
                
                chunks_to_insert.append({
                    "document_id": document_id,
                    "org_id": org_id,
                    "page_number": page_num,
                    "content": chunk_content,
                    "embedding": embedding
                })
        
        # 5. Ingestão em Massa no PostgreSQL com pgvector
        # Usa psycopg3 executemany ou copy para alta performance
        await db.execute_batch(
            """
            INSERT INTO document_chunks 
            (document_id, org_id, page_number, content, embedding)
            VALUES ($1, $2, $3, $4, $5)
            """,
            [(c["document_id"], c["org_id"], c["page_number"], c["content"], c["embedding"]) for c in chunks_to_insert]
        )
        
        # 6. Concluir processo
        await db.execute(
            "UPDATE documents SET status = 'ACTIVE' WHERE id = $1",
            (document_id,)
        )
        
    except Exception as e:
        # Rollback implícito pela transação do DB + Logging de Erro
        await db.execute(
            "UPDATE documents SET status = 'ERROR', error_message = $1 WHERE id = $2",
            (str(e), document_id)
        )
```

## 3. Considerações Críticas de Arquitetura

1. **Sobreposição (*Overlap*) de 200 caracteres**: Essencial para não quebrar frases ou tabelas ao meio, garantindo que o contexto semântico não se perca na fronteira de um chunk.
2. **Propagação de RLS**: O *Worker* injeta explicitamente o `org_id` (recebido na carga da fila) em cada chunk processado. Isso garante que a política RLS (Row Level Security) estabelecida no PRD anterior seja 100% honrada, isolando dados sem esforço extra do banco na hora da busca.
3. **Resiliência e Retentativas**: Sendo um worker de fila (Celery ou RQ/Redis), falhas transitórias da API da OpenAI são mitigadas com um backoff exponencial simples antes de marcar como `ERROR`.

