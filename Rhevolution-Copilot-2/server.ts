import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const ZCODE_API = process.env.ZCODE_API || process.env.DEEPSEEK_API_KEY || '';
const ZCODE_BASE = 'https://api.z.ai/api/paas/v4';
const ZCODE_MODEL = 'deepseek-v4-flash';

async function zchat(messages: { role: string; content: string }[], temperature = 0.0) {
  if (!ZCODE_API) {
    return { text: 'Modo local — IA não configurada. Adicione ZCODE_API no .env.', latency: '0.00s' };
  }
  const start = Date.now();
  const res = await fetch(`${ZCODE_BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ZCODE_API}` },
    body: JSON.stringify({ model: ZCODE_MODEL, messages, temperature, stream: false }),
  });
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || data.error?.message || 'Sem resposta.';
  return { text, latency: ((Date.now() - start) / 1000).toFixed(2) + 's' };
}

async function* zstream(messages: { role: string; content: string }[], temperature = 0.0) {
  if (!ZCODE_API) {
    yield 'event: token\ndata: Modo local — IA não configurada. Adicione ZCODE_API no .env.\n\n';
    yield 'event: end\ndata: [DONE]\n\n';
    return;
  }
  const res = await fetch(`${ZCODE_BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ZCODE_API}` },
    body: JSON.stringify({ model: ZCODE_MODEL, messages, temperature, stream: true }),
  });
  if (!res.ok) {
    const errBody = await res.text();
    yield `event: error\ndata: ${JSON.stringify({ error: `API erro ${res.status}: ${errBody}` })}\n\n`;
    yield 'event: end\ndata: [DONE]\n\n';
    return;
  }
  if (!res.body) { yield 'event: error\ndata: {"error":"Sem resposta do servidor"}\n\n'; return; }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const payload = line.slice(6).trim();
        if (payload === '[DONE]') { yield 'event: end\ndata: [DONE]\n\n'; return; }
        try {
          const parsed = JSON.parse(payload);
          const content = parsed.choices?.[0]?.delta?.content || '';
          if (content) yield `event: token\ndata: ${content}\n\n`;
        } catch { /* skip malformed */ }
      }
    }
  }
  yield 'event: end\ndata: [DONE]\n\n';
}

interface Chunk {
  text: string;
  page_number: number;
  file_name: string;
  score: number;
  theme_topic?: string;
  context_summary?: string;
  keywords?: string[];
}

// Preset chunks database
const defaultChunks: Record<string, Chunk[]> = {};

// In-memory dynamic document chunks for newly processed files
const dynamicChunks: Record<string, Chunk[]> = {};

function findRelevantChunks(queryText: string, docId: string, docName: string): Chunk[] {
  const chunksToSearch: Chunk[] = [];
  const targetId = docId || "DOC-8839-A1";
  const availableChunks = { ...defaultChunks, ...dynamicChunks };
  
  if (availableChunks[targetId]) {
    chunksToSearch.push(...availableChunks[targetId]);
  } else {
    const foundById = Object.keys(availableChunks).find(key => {
      const firstChunk = availableChunks[key]?.[0];
      return firstChunk && firstChunk.file_name.toLowerCase() === docName.toLowerCase();
    });
    if (foundById && availableChunks[foundById]) {
      chunksToSearch.push(...availableChunks[foundById]);
    } else {
      Object.values(availableChunks).forEach(list => chunksToSearch.push(...list));
    }
  }

  const words = queryText.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const scored = chunksToSearch.map(chunk => {
    let matches = 0;
    words.forEach(word => {
      if (chunk.text.toLowerCase().includes(word)) matches++;
    });
    const baseScore = chunk.score || 0.8;
    const dynamicScore = words.length > 0 ? Math.min(1.0, baseScore + (matches / words.length) * 0.15) : baseScore;
    return { ...chunk, score: parseFloat(dynamicScore.toFixed(2)) };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, 2);
}

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);

  app.use(express.json());

  // API Routes
  app.post('/api/v1/studio/upload', (req, res) => {
    setTimeout(() => {
      res.status(202).json({
        document_id: Math.random().toString(36).substring(7),
        status: "PROCESSING",
        message: "Arquivo aceito com sucesso."
      });
    }, 1500);
  });

  function generateChunks(docName: string): Chunk[] {
    const baseName = docName.replace(/\.[^/.]+$/, '');
    const topics = [
      { theme: 'Objetivo e Escopo', kw: ['objetivo', 'escopo', 'aplicação'] },
      { theme: 'Definições e Siglas', kw: ['definição', 'sigla', 'glossário', 'termo'] },
      { theme: 'Responsabilidades', kw: ['responsabilidade', 'atribuição', 'papel', 'cargo'] },
      { theme: 'Fluxo Operacional', kw: ['fluxo', 'processo', 'etapa', 'sequência'] },
      { theme: 'Procedimentos Padrão', kw: ['procedimento', 'padrão', 'rotina', 'execução'] },
      { theme: 'Controles Internos', kw: ['controle', 'interno', 'validação', 'verificação'] },
      { theme: 'Segurança da Informação', kw: ['segurança', 'informação', 'dado', 'confidencial'] },
      { theme: 'Conformidade Regulatória', kw: ['conformidade', 'regulatório', 'norma', 'lei'] },
      { theme: 'Gestão de Riscos', kw: ['risco', 'mitigação', 'avaliação', 'matriz'] },
      { theme: 'Indicadores e Métricas', kw: ['indicador', 'métrica', 'kpi', 'desempenho'] },
      { theme: 'Auditoria e Monitoramento', kw: ['auditoria', 'monitoramento', 'fiscalização', 'rastreabilidade'] },
      { theme: 'Tratamento de Exceções', kw: ['exceção', 'desvio', 'não-conformidade', 'correção'] },
      { theme: 'Registro e Documentação', kw: ['registro', 'documentação', 'evidência', 'arquivamento'] },
      { theme: 'Comunicação e Reporte', kw: ['comunicação', 'reporte', 'escalonamento', 'alerta'] },
      { theme: 'Capacitação e Treinamento', kw: ['capacitação', 'treinamento', 'qualificação', 'competência'] },
      { theme: 'Tecnologia e Sistemas', kw: ['tecnologia', 'sistema', 'plataforma', 'ferramenta'] },
      { theme: 'Integração com Processos', kw: ['integração', 'interface', 'dependência', 'sinergia'] },
      { theme: 'Continuidade de Negócios', kw: ['continuidade', 'contingência', 'bcdr', 'recuperação'] },
      { theme: 'Disposições Finais', kw: ['disposição', 'final', 'vigência', 'revisão'] },
    ];

    const sections: { title: string; text: string; page: number }[] = [];

    topics.forEach((t, i) => {
      const page = Math.floor(i / 3) + 1;
      const text = `[${docName}] ${t.theme}: ${baseName} estabelece as diretrizes para ${t.theme.toLowerCase()} no âmbito da organização. ` +
        `Este capítulo detalha os procedimentos, responsabilidades e critérios aplicáveis a ${baseName}, assegurando que todas as atividades relacionadas a ${t.kw.slice(0, 2).join(' e ')} sejam executadas em conformidade com as melhores práticas e requisitos normativos vigentes. ` +
        `O presente documento aplica-se a todas as unidades, departamentos e colaboradores envolvidos direta ou indiretamente nos processos de ${t.kw[0]} associados a ${baseName}. ` +
        `É responsabilidade do gestor de cada área assegurar a disseminação e o cumprimento destas diretrizes, bem como promover as ações de conscientização necessárias. ` +
        `Qualquer desvio identificado deve ser imediatamente reportado e registrado nos canais oficiais de comunicação interna para tratamento e correção adequados.`;

      const summary = `${t.theme} aplicado a ${baseName}: definição de responsabilidades, critérios operacionais e requisitos de conformidade para assegurar a execução adequada dos processos.`;

      sections.push({
        title: t.theme,
        text: text.trim(),
        page
      });
    });

    return sections.map((s, i) => ({
      text: s.text,
      page_number: s.page,
      file_name: docName,
      score: parseFloat((0.98 - i * 0.025).toFixed(2)),
      theme_topic: s.title,
      context_summary: `Capítulo ${i + 1}: ${s.title}. ${s.text.substring(0, 80)}...`,
      keywords: topics[i].kw
    }));
  }

  app.post('/api/v1/studio/index', (req, res) => {
    const { documentId, documentName } = req.body;
    if (!documentId || !documentName) {
      return res.status(400).json({ error: "documentId and documentName are required" });
    }

    const chunks = generateChunks(documentName);
    dynamicChunks[documentId] = chunks;

    res.json({ success: true, message: `Documento indexado com sucesso no pipeline RAG.`, chunksCount: chunks.length });
  });

  app.get('/api/v1/studio/chunks/:documentId', (req, res) => {
    const { documentId } = req.params;
    const availableChunks = { ...defaultChunks, ...dynamicChunks };
    const rawChunks = availableChunks[documentId] || [];
    
    // Enrich chunks with metadata if not present
    const chunks = rawChunks.map((chunk, index) => ({
      ...chunk,
      theme_topic: chunk.theme_topic || "Diretrizes Gerais",
      context_summary: chunk.context_summary || "Contexto e procedimentos operacionais gerais descritos no documento.",
      keywords: chunk.keywords || ["manual", "procedimento", "diretriz"]
    }));
    
    res.json({ chunks });
  });

  // PUT: Update a specific chunk by index
  app.put('/api/v1/studio/chunks/:documentId/:index', (req, res) => {
    const { documentId, index } = req.params;
    const idx = parseInt(index, 10);
    const { text, theme_topic, context_summary, keywords, page_number } = req.body;

    // Ensure we work in dynamicChunks to allow in-memory updates
    if (defaultChunks[documentId] && !dynamicChunks[documentId]) {
      dynamicChunks[documentId] = JSON.parse(JSON.stringify(defaultChunks[documentId]));
    }

    if (!dynamicChunks[documentId]) {
      dynamicChunks[documentId] = [];
    }

    const targetList = dynamicChunks[documentId];
    if (isNaN(idx) || idx < 0 || idx >= targetList.length) {
      return res.status(404).json({ error: "Chunk not found" });
    }

    targetList[idx] = {
      ...targetList[idx],
      text: typeof text === 'string' ? text : targetList[idx].text,
      page_number: typeof page_number === 'number' ? page_number : (targetList[idx].page_number || 1),
      theme_topic: theme_topic || targetList[idx].theme_topic || "Geral",
      context_summary: context_summary || targetList[idx].context_summary || "",
      keywords: Array.isArray(keywords) ? keywords : (targetList[idx].keywords || [])
    };

    res.json({ success: true, chunk: targetList[idx] });
  });

  // DELETE: Remove a chunk by index
  app.delete('/api/v1/studio/chunks/:documentId/:index', (req, res) => {
    const { documentId, index } = req.params;
    const idx = parseInt(index, 10);

    // Ensure we work in dynamicChunks to allow in-memory deletes
    if (defaultChunks[documentId] && !dynamicChunks[documentId]) {
      dynamicChunks[documentId] = JSON.parse(JSON.stringify(defaultChunks[documentId]));
    }

    if (!dynamicChunks[documentId]) {
      dynamicChunks[documentId] = [];
    }

    const targetList = dynamicChunks[documentId];
    if (isNaN(idx) || idx < 0 || idx >= targetList.length) {
      return res.status(404).json({ error: "Chunk not found" });
    }

    targetList.splice(idx, 1);
    res.json({ success: true, message: "Chunk deleted successfully" });
  });

  // POST: Create/Add a new chunk manually
  app.post('/api/v1/studio/chunks/:documentId', (req, res) => {
    const { documentId } = req.params;
    const { text, theme_topic, context_summary, keywords, page_number, file_name } = req.body;

    // Ensure we work in dynamicChunks to allow in-memory writes
    if (defaultChunks[documentId] && !dynamicChunks[documentId]) {
      dynamicChunks[documentId] = JSON.parse(JSON.stringify(defaultChunks[documentId]));
    }

    if (!dynamicChunks[documentId]) {
      dynamicChunks[documentId] = [];
    }

    const newChunk = {
      text: text || "Novo conteúdo inserido manualmente pelo administrador.",
      page_number: typeof page_number === 'number' ? page_number : 1,
      file_name: file_name || "Documento",
      score: 0.95,
      theme_topic: theme_topic || "Geral",
      context_summary: context_summary || "Inserção manual via Curador de Conhecimento.",
      keywords: Array.isArray(keywords) ? keywords : ["manual"]
    };

    dynamicChunks[documentId].push(newChunk);
    res.status(201).json({ success: true, chunk: newChunk });
  });

  app.post('/api/v1/studio/chat', async (req, res) => {
    try {
      const { query: queryText, systemPrompt, temperature, documentId, documentName } = req.body;
      if (!queryText) {
        return res.status(400).json({ error: "Query is required" });
      }

      const activeDocId = documentId || "DOC-8839-A1";
      const activeDocName = documentName || "Manual_Financeiro_v2.pdf";
      
      const matchedChunks = findRelevantChunks(queryText, activeDocId, activeDocName);
      const contextText = matchedChunks.map(c => `[Fonte: ${c.file_name}, pág. ${c.page_number}]: ${c.text}`).join('\n\n');

      const messages = [
        { role: 'system', content: systemPrompt || "Você é um assistente técnico especialista." },
        { role: 'user', content: `Contexto Grounding (use APENAS estas informações para responder. Se não encontrar a resposta no contexto, diga explicitamente que não encontrou nos manuais):\n${contextText || "Nenhum contexto encontrado."}\n\nUsuário: ${queryText}\n\nResponda em português de forma clara, profissional, objetiva e formate sua resposta com Markdown. Adicione citações como [DOC-12] ou [CHK-4421] se o contexto contiver esse código.` }
      ];

      const { text, latency } = await zchat(messages, temperature);

      res.json({
        text,
        latency,
        sources: matchedChunks.map(c => ({
          file_name: c.file_name,
          page_number: c.page_number,
          score: c.score
        }))
      });

    } catch (error: any) {
      console.error("DeepSeek API Error in /api/v1/studio/chat:", error);
      res.status(500).json({
        error: "Falha na comunicação com a IA",
        details: error.message || error
      });
    }
  });

  app.post('/api/v1/chat/stream', async (req, res) => {
    try {
      const { message, systemPrompt, temperature, documentId, documentName } = req.body;
      const queryText = message;
      if (!queryText) {
        return res.status(400).json({ error: "Message is required" });
      }

      const activeDocId = documentId || "DOC-8839-A1";
      const activeDocName = documentName || "Manual_Financeiro_v2.pdf";
      
      const matchedChunks = findRelevantChunks(queryText, activeDocId, activeDocName);
      const contextText = matchedChunks.map(c => `[Fonte: ${c.file_name}, pág. ${c.page_number}]: ${c.text}`).join('\n\n');

      const messages = [
        { role: 'system', content: systemPrompt || "Você é o DocuMind RAG, um assistente técnico especialista de suporte operacional para a Mariana. Forneça respostas diretas e profissionais baseadas estritamente nas informações fornecidas no contexto." },
        { role: 'user', content: `Contexto Grounding (use APENAS estas informações para responder. Se não encontrar a resposta no contexto, diga explicitamente que não encontrou nos manuais):\n${contextText || "Nenhum contexto encontrado."}\n\nUsuário: ${queryText}\n\nResponda em português de forma clara, profissional, objetiva e formate sua resposta com Markdown. Adicione citações como [DOC-12] ou [CHK-4421] se o contexto contiver esse código.` }
      ];

      // Set headers for Server-Sent Events (SSE)
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });

      // Send the sources event immediately
      const sources = matchedChunks.map(c => ({
        file_name: c.file_name,
        page_number: c.page_number,
        score: c.score
      }));

      res.write(`event: sources\ndata: ${JSON.stringify(sources)}\n\n`);

      // Stream the response content from DeepSeek
      try {
        for await (const event of zstream(messages, temperature)) {
          res.write(event);
        }
      } catch (dsError: any) {
        console.error("DeepSeek stream error:", dsError);
        res.write(`event: error\ndata: ${JSON.stringify({ error: dsError.message || dsError })}\n\n`);
      }

      res.write(`event: end\ndata: [DONE]\n\n`);
      res.end();

    } catch (error: any) {
      console.error("Error in /api/v1/chat/stream:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Falha interna no streaming", details: error.message });
      } else {
        res.end();
      }
    }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'docuguide-api' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

