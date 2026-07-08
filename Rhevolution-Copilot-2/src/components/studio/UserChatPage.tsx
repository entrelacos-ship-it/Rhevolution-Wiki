import React, { useState, useRef, useEffect } from 'react';
import { Bot, User, Send, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';

interface Source {
  file_name: string;
  page_number: number;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  isStreaming?: boolean;
}

interface UserChatPageProps {
  docs?: any[];
  user?: any;
}

export default function UserChatPage({ docs = [], user }: UserChatPageProps) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to keep chat history visible
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle message sending and real word-by-word streaming effect
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userQuery = query;
    const userMessage: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: userQuery,
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuery('');
    setIsLoading(true);
    
    // Stage 1 of loading stage
    setLoadingStage('Vasculhando manuais técnicos...');

    // Save user query to firestore if logged in
    if (user) {
      try {
        const chatLogRef = collection(db, 'users', user.uid, 'conversations_history');
        await addDoc(chatLogRef, {
          role: 'user',
          content: userQuery,
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        console.error("Failed to save message to Firebase:", err);
      }
    }

    const activeDoc = docs.find(d => d.active) || docs.find(d => d.status === 'Processed') || docs[0];
    const documentId = activeDoc ? activeDoc.id : undefined;
    const documentName = activeDoc ? activeDoc.name : undefined;

    try {
      // Fetch response from the live server-side RAG engine using Server-Sent Events (SSE)
      const response = await fetch('/api/v1/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userQuery,
          systemPrompt: "Você é o DocuMind RAG, um assistente técnico especialista de suporte operacional para a Mariana. Forneça respostas diretas e profissionais.",
          temperature: 0.1,
          documentId,
          documentName
        })
      });

      if (!response.ok) {
        throw new Error('Erro na conexão com a engine de busca RAG.');
      }

      // Progress through loading stages for realistic feeling
      await new Promise(r => {
        setLoadingStage('Mapeando âncoras semânticas...');
        setTimeout(r, 450);
      });

      await new Promise(r => {
        setLoadingStage('Sintetizando instruções...');
        setTimeout(r, 450);
      });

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
        isStreaming: true
      };

      setMessages((prev) => [...prev, initialAssistantMessage]);

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';
      let responseSources: Source[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Keep the last partial line in the buffer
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
                    ? { ...msg, content: accumulatedText, isStreaming: false }
                    : msg
                )
              );
            }
          }
        }
      }

      // Mark streaming as completed
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: accumulatedText, isStreaming: false }
            : msg
        )
      );

      // Save final bot response to firestore if logged in
      if (user) {
        addDoc(collection(db, 'users', user.uid, 'conversations_history'), {
          role: 'assistant',
          content: accumulatedText,
          sources: responseSources,
          createdAt: new Date().toISOString()
        }).catch(e => console.error("Firebase save error:", e));
      }

    } catch (error: any) {
      console.error("Erro ao consultar a engine:", error);
      
      setTimeout(() => {
        setLoadingStage('');
        setIsLoading(false);

        const assistantMessageId = Math.random().toString();
        const errorMessageContent = "Infelizmente, ocorreu uma falha de comunicação com o servidor de processamento RAG. Por favor, confirme se você fez o upload de um manual técnico na aba 'Base de Conhecimento' e executou o tratamento dos dados antes de realizar novas buscas.";
        
        const initialAssistantMessage: Message = {
          id: assistantMessageId,
          role: 'assistant',
          content: errorMessageContent,
          sources: [],
          isStreaming: false
        };

        setMessages((prev) => [...prev, initialAssistantMessage]);
      }, 1000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative overflow-hidden">
      {/* HEADER DO CHAT */}
      <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm px-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-lavender text-white rounded-xl shadow-md shadow-lavender/10">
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

        {docs.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/50">
            <FileText className="w-3.5 h-3.5 text-lavender" />
            <span className="text-xs text-slate-600 font-medium truncate max-w-[150px]">
              {docs.find(d => d.active)?.name || docs[0].name}
            </span>
          </div>
        )}
      </div>

      {/* ÁREA DE MENSAGENS */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-3xl w-full mx-auto relative">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-4 pt-16">
            <div className="w-16 h-16 rounded-2xl bg-lavender/10 flex items-center justify-center text-lavender shadow-inner">
              <Bot className="h-9 w-9 stroke-[1.5]" />
            </div>
            <div className="text-center max-w-sm">
              <p className="text-sm font-bold text-slate-700">Olá, Mariana!</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Qual rotina, comando de sistema ou instrução de manual técnico você gostaria de consultar e entender agora?
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="p-2 bg-rose-50 border border-rose-100 rounded-xl text-lavender h-9 w-9 flex items-center justify-center shadow-sm shrink-0">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div className={`max-w-xl rounded-2xl p-4 text-sm shadow-sm relative ${
              msg.role === 'user' 
                ? 'bg-lavender text-white rounded-br-none font-medium' 
                : 'bg-white border border-slate-150 text-slate-800 rounded-bl-none leading-relaxed'
            }`}>
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.isStreaming && (
                <span className="inline-block w-1.5 h-3.5 ml-1 bg-lavender animate-pulse align-middle"></span>
              )}

              {/* CARD DE FONTES TRATADAS (Exibição Inline de Referências) */}
              {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Fontes de Apoio</span>
                  <div className="flex flex-wrap gap-2">
                    {msg.sources.map((src, index) => (
                      <div key={index} className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-200/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer">
                        <FileText className="h-3.5 w-3.5 text-lavender" />
                        <span className="font-medium truncate max-w-[160px]">{src.file_name}</span>
                        <span className="text-slate-400 font-semibold">• Pág. {src.page_number}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="p-2 bg-slate-200 rounded-xl text-slate-600 h-9 w-9 flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {/* FEEDBACK DE CARREGAMENTO POR ESTÁGIOS */}
        {isLoading && (
          <div className="flex gap-4 justify-start">
            <div className="p-2 bg-rose-50 border border-rose-100 rounded-xl text-lavender h-9 w-9 flex items-center justify-center shadow-sm shrink-0">
              <Bot className="h-4 w-4" />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-slate-500 text-xs flex items-center gap-2.5">
              <div className="flex gap-1">
                <div className="h-2 w-2 bg-lavender rounded-full animate-bounce"></div>
                <div className="h-2 w-2 bg-lavender rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="h-2 w-2 bg-lavender rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
              <span className="font-mono text-[11px] text-slate-500 ml-1 italic">{loadingStage}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT DO CHAT */}
      <div className="p-4 bg-white border-t border-slate-200 shadow-xl z-10 shrink-0">
        <div className="max-w-3xl w-full mx-auto">
          <form onSubmit={handleSendMessage} className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isLoading}
              placeholder="Pergunte algo (ex: Como faço o estorno de uma nota?)"
              className="w-full text-sm pl-4 pr-12 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-lavender bg-slate-50 focus:bg-white transition-all disabled:opacity-60 placeholder-slate-400 text-slate-700 shadow-inner"
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="absolute right-2 p-2 bg-lavender text-white rounded-lg hover:bg-lavender-hover transition-colors disabled:opacity-40 disabled:hover:bg-lavender flex items-center justify-center group"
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
