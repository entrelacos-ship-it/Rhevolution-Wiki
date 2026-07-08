# DocuGuide AI

Um sistema de IA focado em Suporte de Sistemas Corporativos, baseado em RAG e Cache Semântico.

## Arquitetura de Cache Semântico

- **Objetivo**: Recuperar respostas previamente computadas que sejam matematicamente similares à nova pergunta.
- **Vantagem**: Redução de tempo de processamento de ~1.5s para menos de 50ms (Cache Hit) e redução de custos de API em torno de 40%.
- **Tecnologia**: Redis Stack (Vector Search) com `text-embedding-3-small`.
