import React, { useState, useEffect } from 'react';
import { Sliders, Play, Settings, Bot, User, FileText, Sparkles, AlertCircle, HelpCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, limit } from 'firebase/firestore';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  latency?: string;
  sources?: { file_name: string; page_number: number; score: number }[];
}

interface PlaygroundViewProps {
  docs?: any[];
  user?: any;
}

export default function PlaygroundView({ docs = [], user }: PlaygroundViewProps) {
  const [systemPrompt, setSystemPrompt] = useState(
    "Você é o DocuGuide AI, um assistente técnico especialista em suporte de sistemas.\nSua função é responder à dúvida do usuário baseando-se única e exclusivamente no contexto fornecido. Se não encontrar a informação, diga explicitamente: 'Não encontrei essa informação nos manuais fornecidos.'\nNão invente passos."
  );

  const [temperature, setTemperature] = useState(0.0);
  const [topK, setTopK] = useState(3);
  const [queryText, setQueryText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Selected Document for RAG Grounding
  const processedDocs = docs.filter(d => d.status === 'Processed');
  const [selectedDocId, setSelectedDocId] = useState<string>('');

  useEffect(() => {
    if (processedDocs.length > 0 && !selectedDocId) {
      setSelectedDocId(processedDocs[0].id);
    }
  }, [processedDocs, selectedDocId]);

  const handleTestChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim() || isLoading) return;

    const userMessageId = Math.random().toString();
    const assistantMessageId = Math.random().toString();

    const newUserMessage: Message = {
      id: userMessageId,
      role: 'user',
      content: queryText,
    };

    setMessages((prev) => [...prev, newUserMessage]);
    const currentQuery = queryText;
    setQueryText('');
    setIsLoading(true);

    // Find selected document context
    const currentDoc = processedDocs.find(d => d.id === selectedDocId) || processedDocs[0];
    const docName = currentDoc ? currentDoc.name : "Manual_Financeiro_v2.pdf";

    try {
      const response = await fetch('/api/v1/studio/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: currentQuery,
          systemPrompt,
          temperature,
          documentId: selectedDocId,
          documentName: docName
        })
      });

      if (!response.ok) {
        throw new Error('Erro ao obter resposta da engine RAG');
      }

      const data = await response.json();

      const assistantResponse: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: data.text,
        latency: data.latency,
        sources: data.sources
      };

      setMessages((prev) => [...prev, assistantResponse]);

      // Save RAG Chat tested log to Firestore under active user session if logged in
      if (user) {
        try {
          const chatLogRef = collection(db, 'users', user.uid, 'playground_logs');
          await addDoc(chatLogRef, {
            query: currentQuery,
            response: data.text,
            documentId: selectedDocId,
            documentName: docName,
            temperature,
            topK,
            timestamp: new Date().toISOString()
          });
        } catch (err) {
          console.error("Failed to log test chat to Firestore:", err);
        }
      }
    } catch (err: any) {
      console.error("Playground Chat Error:", err);
      const errorMsg: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: `Erro operacional: ${err.message || 'Falha na comunicação com a engine RAG.'}`,
        latency: '0.00s'
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full w-full bg-canvas overflow-hidden">
      {/* COLUNA ESQUERDA: CONFIGURAÇÕES DO MODELO & PROMPT MESTRE */}
      <div className="w-1/3 border-r border-hairline bg-surface-1 flex flex-col h-full">
        <div className="p-4 border-b border-hairline flex items-center gap-2">
          <Settings className="h-5 w-5 text-lavender" />
          <h2 className="font-semibold text-ink text-sm tracking-tight">Calibração da Engine RAG</h2>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-5">
          {/* Document Grounding Selector */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider flex items-center gap-1">
              Contexto de Grounding (Documento Ativo)
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full text-xs p-2.5 bg-surface-2 rounded-md border border-hairline focus:outline-none focus:border-hairline-strong text-ink font-medium"
            >
              {processedDocs.length === 0 ? (
                <option value="" className="bg-surface-2 text-ink">Nenhum documento processado disponível</option>
              ) : (
                processedDocs.map(doc => (
                  <option key={doc.id} value={doc.id} className="bg-surface-2 text-ink">
                    {doc.name} ({doc.size})
                  </option>
                ))
              )}
            </select>
            <p className="text-[10px] text-ink-subtle">Apenas documentos que passaram pelo pipeline de tratamento de dados podem ser selecionados.</p>
          </div>

          {/* Editor do System Prompt */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider flex items-center gap-1">
              System Prompt (Instruções do Sistema)
              <HelpCircle className="h-3.5 w-3.5 text-ink-subtle cursor-pointer" />
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={8}
              className="w-full text-xs p-3 bg-surface-2 text-ink font-mono rounded-md border border-hairline focus:outline-none focus:border-hairline-strong resize-none leading-relaxed"
              placeholder="Digite as instruções de comportamento da IA..."
            />
          </div>

          {/* Sliders de Hiperparâmetros */}
          <div className="space-y-4 pt-2 border-t border-hairline">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-ink-muted">
                <span className="flex items-center gap-1"><Sliders className="h-3.5 w-3.5" /> Temperatura</span>
                <span className="font-mono font-bold text-lavender">{temperature.toFixed(1)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.1" 
                value={temperature} onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-lavender"
              />
              <p className="text-[10px] text-ink-subtle">Valores baixos (0.0) mitigam alucinações e garantem respostas literais baseadas no contexto.</p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-ink-muted">
                <span>Top K (Chunks recuperados)</span>
                <span className="font-mono font-bold text-lavender">{topK}</span>
              </div>
              <input 
                type="range" min="1" max="10" step="1" 
                value={topK} onChange={(e) => setTopK(parseInt(e.target.value))}
                className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-lavender"
              />
            </div>
          </div>
        </div>
      </div>

      {/* COLUNA DIREITA: SANDBOX DE CHAT INTERATIVO */}
      <div className="w-2/3 flex flex-col h-full bg-canvas">
        <div className="p-4 bg-surface-1 border-b border-hairline flex justify-between items-center h-14 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-lavender" />
            <h2 className="font-semibold text-ink text-sm tracking-tight">Ambiente de Testes RAG (Sandbox)</h2>
          </div>
          <button 
            onClick={() => setMessages([])}
            className="text-xs text-ink-subtle hover:text-ink hover:underline font-semibold transition-colors cursor-pointer"
          >
            Limpar Histórico
          </button>
        </div>

        {/* Área de Histórico de Mensagens */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-ink-subtle space-y-2">
              <Bot className="h-12 w-12 stroke-[1.2] text-lavender opacity-60" />
              <p className="text-sm font-semibold text-ink">Sandbox de Grounding Inteligente</p>
              <p className="text-xs text-ink-subtle max-w-sm text-center">Digite uma pergunta operacional abaixo para ver a IA buscando no documento selecionado em tempo real.</p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-4 items-start ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="p-2 bg-surface-2 border border-hairline-strong rounded-md text-lavender shrink-0 shadow-sm">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div className={`max-w-xl rounded-lg p-4 text-sm leading-relaxed border ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-[#7A1C3C] to-[#591432] text-white border-transparent rounded-br-none' 
                  : 'bg-surface-1 border-hairline text-ink rounded-bl-none'
              }`}>
                <p>{msg.content}</p>

                {/* Inspetor de IA: Exibe Latência e Fontes das Chunks abaixo da resposta da IA */}
                {msg.role === 'assistant' && (msg.sources || msg.latency) && (
                  <div className="mt-4 pt-3 border-t border-hairline space-y-2">
                    <div className="flex justify-between items-center text-[10px] text-ink-subtle font-mono">
                      <span>Latência: {msg.latency}</span>
                      <span className="text-success font-semibold flex items-center gap-0.5">🟢 Grounding Ativo</span>
                    </div>
                    
                    {msg.sources && (
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-ink-subtle block">Chunks Recuperadas (Pós Re-ranking):</span>
                        {msg.sources.map((src, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs bg-surface-2 p-2.5 rounded border border-hairline text-ink-muted font-medium">
                            <span className="flex items-center gap-1.5 truncate">
                              <FileText className="h-3.5 w-3.5 text-ink-subtle flex-shrink-0" />
                              <span className="truncate">{src.file_name}</span> 
                              <span className="text-ink-subtle font-normal shrink-0">(pág. {src.page_number})</span>
                            </span>
                            <span className="font-mono text-[9px] bg-lavender/10 text-lavender font-bold px-1.5 py-0.5 rounded shrink-0">
                              Score: {src.score}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="p-2 bg-surface-2 border border-hairline rounded-md text-ink-muted shrink-0 shadow-sm">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-4 items-start">
              <div className="p-2 bg-surface-2 border border-hairline-strong rounded-md text-lavender shrink-0 shadow-sm">
                <Bot className="h-4 w-4" />
              </div>
              <div className="bg-surface-1 border border-hairline rounded-lg p-4 shadow-sm text-ink-muted text-sm flex items-center gap-3">
                <LoaderSpinner />
                <span className="font-medium">Buscando vetores e consultando LLM...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input de Envio inferior */}
        <div className="p-4 bg-surface-1 border-t border-hairline shrink-0">
          <form onSubmit={handleTestChat} className="flex gap-2">
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              disabled={isLoading}
              placeholder="Digite uma dúvida operacional para testar a engine..."
              className="flex-1 text-sm px-4 py-2.5 border border-hairline bg-surface-2 text-ink placeholder:text-ink-subtle rounded-md focus:outline-none focus:border-hairline-strong disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !queryText.trim()}
              className="bg-gradient-to-br from-[#7A1C3C] to-[#591432] text-white px-5 py-2.5 rounded-md font-semibold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Play className="h-4 w-4 fill-current animate-pulse" /> Testar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function LoaderSpinner() {
  return (
    <svg className="animate-spin h-4 w-4 text-lavender" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );
}
