import os
import pytest
import psycopg2
from uuid import uuid4

# Configuração da URL de testes (indicar um banco de testes isolado em produção)
DATABASE_URL = os.getenv("TEST_DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/docuguide_db")

@pytest.fixture(scope="module")
def db_connection():
    """Fixture que gerencia a conexão com o banco de dados durante os testes."""
    conn = psycopg2.connect(DATABASE_URL)
    yield conn
    conn.close()

@pytest.fixture(scope="module")
def setup_mock_data(db_connection):
    """Cria dois ambientes isolados (Alfa e Beta) e insere documentos e vetores falsos."""
    cursor = db_connection.cursor()
    
    # 1. Gerar UUIDs para os dois Tenants diferentes
    org_alfa_id = str(uuid4())
    org_beta_id = str(uuid4())
    
    # 2. Criar as Organizações
    cursor.execute("INSERT INTO organizations (id, name) VALUES (%s, 'Empresa Alfa'), (%s, 'Empresa Beta')", (org_alfa_id, org_beta_id))
    
    # 3. Criar os Manuais correspondentes
    doc_alfa_id = str(uuid4())
    doc_beta_id = str(uuid4())
    cursor.execute(
        "INSERT INTO documents (id, org_id, name, s3_url, file_hash, status) VALUES (%s, %s, %s, %s, %s, 'ACTIVE')",
        (doc_alfa_id, org_alfa_id, 'manual_secreto_alfa.pdf', 's3://alfa', 'hash1')
    )
    cursor.execute(
        "INSERT INTO documents (id, org_id, name, s3_url, file_hash, status) VALUES (%s, %s, %s, %s, %s, 'ACTIVE')",
        (doc_beta_id, org_beta_id, 'manual_secreto_beta.pdf', 's3://beta', 'hash2')
    )
    
    # 4. Inserir Chunks de Texto e Vetores Dummy (1536 dimensões)
    # Criamos um vetor simples preenchido com 0.1 para Alfa e 0.9 para Beta
    embedding_alfa = [0.1] * 1536
    embedding_beta = [0.9] * 1536
    
    cursor.execute(
        "INSERT INTO document_chunks (id, document_id, org_id, content, page_number, embedding) VALUES (%s, %s, %s, %s, %s, %s)",
        (str(uuid4()), doc_alfa_id, org_alfa_id, "CONTEÚDO CONFIDENCIAL DA EMPRESA ALFA: Faturamento interno.", 1, embedding_alfa)
    )
    cursor.execute(
        "INSERT INTO document_chunks (id, document_id, org_id, content, page_number, embedding) VALUES (%s, %s, %s, %s, %s, %s)",
        (str(uuid4()), doc_beta_id, org_beta_id, "DADOS ESTRATÉGICOS DA EMPRESA BETA: Segredos industriais.", 1, embedding_beta)
    )
    
    db_connection.commit()
    cursor.close()
    
    return {
        "org_alfa": org_alfa_id,
        "org_beta": org_beta_id
    }


# ==============================================================================
# CASO DE TESTE 1: Validar que o RLS bloqueia vazamento em consultas relacionais
# ==============================================================================
def test_rls_blocks_relational_leakage(db_connection, setup_mock_data):
    org_alfa = setup_mock_data["org_alfa"]
    cursor = db_connection.cursor()
    
    # Simula o comportamento do Backend definindo a sessão para a Empresa Alfa
    cursor.execute(f"SET LOCAL app.current_org_id = '{org_alfa}';")
    
    # Tenta fazer um SELECT geral sem passar a cláusula WHERE
    cursor.execute("SELECT content FROM document_chunks;")
    results = cursor.fetchall()
    
    # O RLS precisa filtrar no motor do Postgres. Deve retornar APENAS 1 registro (o de Alfa)
    assert len(results) == 1
    assert "EMPRESA ALFA" in results[0][0]
    assert "EMPRESA BETA" not in results[0][0]
    
    cursor.close()


# ==============================================================================
# CASO DE TESTE 2: Validar o isolamento estrito na Busca Vetorial (IA)
# ==============================================================================
def test_rls_blocks_vector_search_leakage(db_connection, setup_mock_data):
    org_beta = setup_mock_data["org_beta"]
    cursor = db_connection.cursor()
    
    # Simula o login e sessão da Empresa Beta
    cursor.execute(f"SET LOCAL app.current_org_id = '{org_beta}';")
    
    # Geramos um vetor de busca próximo ao formato do vetor da Empresa Alfa
    # para tentar forçar o banco vetorial a trazer dados de Alfa por similaridade
    query_vector = [0.11] * 1536 
    
    # Executa a busca por similaridade de cosseno (operador <=> do pgvector)
    cursor.execute(
        "SELECT content FROM document_chunks ORDER BY embedding <=> %s::vector LIMIT 5;",
        (query_vector,)
    )
    results = cursor.fetchall()
    
    # Mesmo forçando um vetor parecido com o de Alfa, o RLS da tabela deve ignorá-lo 
    # e trazer apenas dados do próprio escopo de Beta (ou vazio caso não seja similar)
    for row in results:
        assert "EMPRESA ALFA" not in row[0], "CRÍTICO: Vazamento de dados vetoriais detectado!"
        
    cursor.close()
