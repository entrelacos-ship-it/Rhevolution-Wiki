import json
from llama_index.core.schema import TextNode
from llama_index.core import StorageContext, VectorStoreIndex
from llama_index.vector_stores.postgres import PGVectorStore
import psycopg2

# O prompt do AI Studio transformado em variável de sistema
PROMPT_TRATAMENTO_TEMATICO = """
Você é um Engenheiro de Dados especialista em RAG. Sua tarefa é receber o texto bruto de uma página de um manual e transformá-lo em blocos (chunks) otimizados.
Analise o texto, identifique os subtemas operacionais e divida-o em blocos lógicos (procedimentos e tabelas não podem ser cortados).

Retorne ESTRITAMENTE um array JSON válido, sem textos introdutórios, no formato:
[
  {{
    "theme_topic": "NOME_DO_TEMA_OU_MENU_DETECTADO",
    "context_summary": "RESUMO_CONTEUDISTA_DO_BLOCO",
    "keywords": ["tag1", "tag2"],
    "chunk_content": "O texto literal extraído da página"
  }}
]

DADOS DA PÁGINA ATUAL PARA PROCESSAMENTO:
{page_text}
"""

def pipeline_rag_tematico_worker(file_path: str, org_id: str, document_id: str, file_name: str, llm=None, embed_model=None):
    """
    Worker para processamento e faturamento temático (Semantic Chunking) de manuais técnicos.
    
    Args:
        file_path (str): Caminho físico do arquivo.
        org_id (str): Identificador da organização proprietária do documento.
        document_id (str): Identificador do registro do documento no banco.
        file_name (str): Nome original do arquivo.
        llm: Instância da LLM configurada para geração de respostas.
        embed_model: Modelo de embedding utilizado para calcular vetores no indexador.
    """
    try:
        # 1. Carrega o documento usando o Reader padrão
        from llama_index.core import SimpleDirectoryReader
        reader = SimpleDirectoryReader(input_files=[file_path])
        llama_docs = reader.load_data()
        
        nodes_para_indexar = []
        
        # 2. Loop por página do documento para aplicar o Prompt do AI Studio
        for doc in llama_docs:
            page_num = doc.metadata.get("page_label", str(doc.metadata.get("page_number", 1)))
            
            # Formata o prompt com o texto bruto da página atual
            prompt_final = PROMPT_TRATAMENTO_TEMATICO.format(page_text=doc.text)
            
            # Dispara para a LLM com Temperatura 0 para garantir resposta estruturada
            # Caso não seja injetado, assume que uma instância global ou configurada está acessível
            if llm is None:
                # Fallback ou carregamento padrão se necessário
                raise ValueError("Instância de LLM (llm) é obrigatória para processar o parsing temático.")
                
            response = llm.complete(prompt_final)
            
            try:
                # Limpa e valida a resposta em JSON estruturado
                chunks_tematicos = json.loads(response.text.strip())
                
                # 3. Transforma o retorno do Prompt do AI Studio em Nós do LlamaIndex (TextNodes)
                for chunk in chunks_tematicos:
                    # Enriquece o conteúdo textual adicionando o resumo e o tópico.
                    # Isso cria uma "âncora semântica" excelente para buscas híbridas ou densas.
                    conteudo_enriquecido = (
                        f"TÓPICO: {chunk.get('theme_topic', 'Geral')}\n"
                        f"CONTEXTO: {chunk.get('context_summary', '')}\n"
                        f"CONTEÚDO: {chunk.get('chunk_content', '')}"
                    )
                    
                    # Cria o nó com os metadados estruturados que populam o banco de dados vetorial
                    node = TextNode(
                        text=conteudo_enriquecido,
                        metadata={
                            "document_id": str(document_id),
                            "org_id": str(org_id),
                            "page_number": int(page_num) if str(page_num).isdigit() else 1,
                            "file_name": file_name,
                            "keywords": chunk.get("keywords", []) # Usado para busca híbrida posterior
                        }
                    )
                    nodes_para_indexar.append(node)
                    
            except json.JSONDecodeError:
                print(f"[Aviso] Falha ao parsear JSON na página {page_num}. Pulando para contingência.")
                continue

        if not nodes_para_indexar:
            print("[Aviso] Nenhum nó semântico foi extraído com sucesso do documento.")
            atualizar_status_documento(document_id, "ERROR", "Nenhum bloco semântico extraído.")
            return

        # 4. Conexão e persistência em Lote no PGVector
        vector_store = PGVectorStore.from_params(
            database="docuguide_db", host="localhost", password="postgres", user="postgres", port=5432,
            table_name="document_chunks", embed_dim=1536
        )
        storage_context = StorageContext.from_defaults(vector_store=vector_store)
        
        # O LlamaIndex calcula os embeddings do conteúdo enriquecido e salva no Postgres
        VectorStoreIndex.from_documents(
            nodes_para_indexar, 
            storage_context=storage_context, 
            embed_model=embed_model
        )
        
        # 5. Atualiza status no banco relacional para ativo
        atualizar_status_documento(document_id, "ACTIVE")
        
    except Exception as e:
        atualizar_status_documento(document_id, "ERROR", str(e))

def atualizar_status_documento(document_id: str, status: str, error_message: str = ""):
    """
    Função auxiliar para atualizar o status do documento no banco de dados relacional.
    """
    print(f"[Status] Atualizando documento {document_id} para status {status}. Erro se houver: {error_message}")
    # Implementação de update de banco de dados SQL usando psycopg2 ou SQLAlchemy:
    # try:
    #     conn = psycopg2.connect("dbname=docuguide_db user=postgres password=postgres host=localhost port=5432")
    #     cur = conn.cursor()
    #     cur.execute(
    #         "UPDATE documents SET status = %s, error_log = %s, updated_at = NOW() WHERE id = %s",
    #         (status, error_message, document_id)
    #     )
    #     conn.commit()
    #     cur.close()
    #     conn.close()
    # except Exception as db_err:
    #     print(f"[Erro DB] Erro ao atualizar status no Postgres: {db_err}")
