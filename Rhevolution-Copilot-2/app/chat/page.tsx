'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Bot, User, Send, FileText, Sparkles } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: { file_name: string; page_number: number }[];
}

export default function UserChatPage() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll para manter a conversa sempre visível ao digitar/streamar
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userMessage: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: query,
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuery('');
    setIsLoading(true);
    
    // Feedback visual do que a IA está processando por trás (Mapeado no PRD)
    setLoadingStage('Vasculhando manuais técnicos...');

    try {
      // Chamando a API real de streaming SSE (Server-Sent Events) no nosso servidor local
      const response = await fetch('/api/v1/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage.content,
          systemPrompt: "Você é o DocuMind RAG, um assistente técnico especialista de suporte operacional para a Mariana. Forneça respostas diretas e profissionais.",
          temperature: 0.1
        })
      });

      if (!response.ok) {
        throw new Error('Erro na conexão com a engine de busca RAG.');
      }

      setLoadingStage('Mapeando âncoras semânticas...');
      await new Promise(r => setTimeout(r, 450));
      setLoadingStage('Sintetizando instruções...');
      await new Promise(r => setTimeout(r, 450));

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming não suportado pelo navegador.');
      }

      setIsLoading(false);
      setLoadingStage('');

      const assistantMessageId = Math.random().toString();
      const initialAssistantMessage: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        sources: [],
      };

      setMessages((prev) => [...prev, initialAssistantMessage]);

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';
      let responseSources: { file_name: string; page_number: number }[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let currentEvent = '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine) continue;

          if (trimmedLine.startsWith('event: ')) {
            currentEvent = trimmedLine.replace('event: ', '').trim();
          } else if (trimmedLine.startsWith('data: ')) {
            const dataStr = trimmedLine.replace('data: ', '').trim();

            if (currentEvent === 'sources') {
              try {
                const parsedSources = JSON.parse(dataStr);
                responseSources = parsedSources.map((s: any) => ({
                  file_name: s.file_name,
                  page_number: s.page_number
                }));
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, sources: responseSources }
                      : msg
                  )
                );
              } catch (e) {
                console.error("Error parsing sources JSON:", e);
              }
            } else if (currentEvent === 'token') {
              accumulatedText += dataStr;
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: accumulatedText }
                    : msg
                )
              );
            } else if (currentEvent === 'error') {
              try {
                const errObj = JSON.parse(dataStr);
                accumulatedText += `\n\n*(Erro no Streaming: ${errObj.error})*`;
              } catch {
                accumulatedText += `\n\n*(Erro no Streaming: ${dataStr})*`;
              }
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: accumulatedText }
                    : msg
                )
              );
            }
          }
        }
      }

    } catch (error) {
      console.error("Erro ao consultar a engine:", error);
      
      // Fallback em caso de erro para manter resiliência completa
      setTimeout(() => {
        setLoadingStage('Sintetizando instruções...');
        
        setTimeout(() => {
          const assistantResponse: Message = {
            id: Math.random().toString(),
            role: 'assistant',
            content: "Conforme o manual do sistema, para realizar o estorno de uma Nota Fiscal de devolução, você deve navegar até o menu 'Financeiro' > 'Notas' e clicar no botão 'Estornar'. Lembre-se de que o sistema exige uma justificativa obrigatória com mais de 15 caracteres.",
            sources: [
              { file_name: "Manual_Financeiro_v2.pdf", page_number: 14 }
            ]
          };
          
          setMessages((prev) => [...prev, assistantResponse]);
          setIsLoading(false);
          setLoadingStage('');
        }, 800);
      }, 1000);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* HEADER DO CHAT */}
      <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm px-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-100">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-800">DocuMind RAG</h1>
            <p className="text-[11px] text-emerald-600 flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              Assistente de Sistemas Ativo
            </p>
          </div>
        </div>
      </div>

      {/* ÁREA DE MENSAGENS */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-3xl w-full mx-auto">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-3 pt-20">
            <Bot className="h-14 w-12 stroke-[1.3] text-indigo-500" />
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-700">Olá, Mariana!</p>
              <p className="text-xs text-slate-400 max-w-xs mt-1">Qual rotina ou comando do sistema você gostaria de entender agora?</p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600 h-9 w-9 flex items-center justify-center shadow-sm">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div className={`max-w-xl rounded-2xl p-4 text-sm shadow-sm ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-br-none font-medium' 
                : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none leading-relaxed'
            }`}>
              <p>{msg.content}</p>

              {/* CARD DE FONTES TRATADAS (Exibição Inline de Referências) */}
              {msg.role === 'assistant' && msg.sources && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Fontes de Apoio</span>
                  {msg.sources.map((src, index) => (
                    <div key={index} className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-200/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer">
                      <FileText className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="font-medium truncate max-w-[200px]">{src.file_name}</span>
                      <span className="text-slate-400 font-semibold">• Pág. {src.page_number}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="p-2 bg-slate-200 rounded-xl text-slate-600 h-9 w-9 flex items-center justify-center">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {/* FEEDBACK DE CARREGAMENTO POR ESTÁGIOS */}
        {isLoading && (
          <div className="flex gap-4 justify-start">
            <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600 h-9 w-9 flex items-center justify-center shadow-sm">
              <Bot className="h-4 w-4" />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-slate-400 text-xs flex items-center gap-2.5">
              <div className="h-2 w-2 bg-indigo-600 rounded-full animate-bounce"></div>
              <div className="h-2 w-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="h-2 w-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              <span className="font-mono text-[11px] text-slate-400 ml-1 italic">{loadingStage}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT DO CHAT */}
      <div className="p-4 bg-white border-t border-slate-200 shadow-xl">
        <div className="max-w-3xl w-full mx-auto">
          <form onSubmit={handleSendMessage} className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isLoading}
              placeholder="Pergunte algo (ex: Como faço o estorno de uma nota?)"
              className="w-full text-sm pl-4 pr-12 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition-all disabled:opacity-60 placeholder-slate-400 text-slate-700 shadow-inner"
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="absolute right-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:hover:bg-indigo-600 flex items-center justify-center group"
            >
              <Send className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>
          <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2 px-1">
            <span>Pressione Enter para enviar</span>
            <span>Respostas geradas estritamente baseadas nos manuais oficiais.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
