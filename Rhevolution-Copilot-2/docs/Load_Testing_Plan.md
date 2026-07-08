# Plano de Testes de Carga com k6 (DocuGuide AI)

Para garantir que a nossa arquitetura RAG (FastAPI + PGVector + Redis Semantic Cache) suporte picos de acesso em ambiente corporativo, executaremos testes de estresse utilizando o **k6**.

## 1. Cenários de Teste

### Cenário A: Spike Test (Pico de Acessos Súbito)
Simula um cenário onde muitos usuários do suporte técnico acessam a plataforma simultaneamente durante um incidente (ex: sistema fiscal fora do ar).
- **Carga:** 500 VUs (Virtual Users) em menos de 1 minuto.
- **Objetivo:** Verificar se o PGVector e a API FastAPI sobrevivem a uma rajada de consultas simultâneas sem dar erro 502/503.

### Cenário B: Soak Test (Teste de Resistência)
Simula o tráfego normal de uma jornada de trabalho de 8 horas.
- **Carga:** 50 VUs contínuos por 4 horas.
- **Objetivo:** Identificar *memory leaks* (vazamentos de memória) no Python/FastAPI ou no Celery Worker.

### Cenário C: Avaliação do Cache Semântico
Gera consultas propositalmente repetidas (similares) para forçar o acionamento do Redis.
- **Objetivo:** Validar a promessa de redução de latência. A resposta da API deve cair de ~1.5s para < 50ms quando houver *Cache Hit*.

## 2. Script de Teste Base (k6)

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 50 },  // Ramp-up para 50 usuários
    { duration: '2m', target: 50 },   // Mantém 50 usuários por 2 minutos
    { duration: '30s', target: 0 },   // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% das requisições devem demorar menos de 2s
    http_req_failed: ['rate<0.01'],    // Taxa de erro menor que 1%
  },
};

const ORG_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3d4b2d';

export default function () {
  const url = 'http://localhost:8000/api/v1/chat/query';
  
  const payload = JSON.stringify({
    conversation_id: '123e4567-e89b-12d3-a456-426614174000',
    message: 'Como faço para resetar minha senha no sistema Oracle?',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'X-Org-ID': ORG_ID,
    },
  };

  const res = http.post(url, payload, params);

  check(res, {
    'status é 200': (r) => r.status === 200,
    'tempo de resposta < 2s': (r) => r.timings.duration < 2000,
  });

  sleep(1); // Simula o tempo de leitura do usuário
}
```

## 3. Monitoramento durante o Teste
- Acompanhar `pg_stat_statements` no PostgreSQL para verificar queries lentas de vetor.
- Monitorar o consumo de CPU/Memória do container do Redis Stack.
- Avaliar os logs do FastAPI em busca de gargalos na thread assíncrona.
