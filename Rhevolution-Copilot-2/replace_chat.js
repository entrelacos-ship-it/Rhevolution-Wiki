import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const targetContent = `const ChatDrawer = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  return (
    <>
      {/* Backdrop overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-40 transition-opacity"
          onClick={onClose}
        ></div>
      )}
      
      {/* Drawer */}
      <div className={\`fixed inset-y-0 right-0 w-[380px] bg-slate-50 shadow-2xl z-50 flex flex-col border-l border-slate-200 transform transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] \${isOpen ? 'translate-x-0' : 'translate-x-full'}\`}>
        
        {/* Header */}
        <header className={\`shrink-0 p-4 flex flex-col gap-2 relative overflow-hidden text-white \${BORDEAUX_GRADIENT}\`}>
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.8),_transparent)] pointer-events-none"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/10 shadow-inner">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-lg leading-none tracking-tight">DocuGuide AI</h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 relative">
                    <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75"></div>
                  </div>
                  <span className="text-[11px] text-white/80 font-medium">Online</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mt-2 relative z-10">
            <span className="font-mono text-[10px] bg-black/20 border border-white/10 px-2 py-1 rounded text-white/90 tracking-wider">
              [Rhcs030] Contexto
            </span>
          </div>
        </header>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#f8fafc]">
          
          {/* LGPD Notice */}
          <div className="bg-amber-50 border border-amber-200/60 rounded-lg p-3 flex gap-2 text-amber-800 shadow-sm">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              <strong>Aviso LGPD:</strong> Esta sessão de chat pode acessar informações sensíveis. Os dados são processados localmente e não são utilizados para treinamento de modelos públicos.
            </p>
          </div>

          <div className="text-center my-1">
            <span className="text-[10px] font-medium text-slate-400">Hoje, 14:32</span>
          </div>

          {/* Messages */}
          {CHAT_MESSAGES.map((msg, idx) => (
            <div key={idx} className={\`flex gap-2 max-w-[90%] items-end \${msg.sender === 'user' ? 'self-end flex-row-reverse' : ''}\`}>
              {msg.sender === 'bot' ? (
                <div className={\`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mb-1 shadow-sm text-white \${BORDEAUX_BG}\`}>
                  <Bot className="w-3.5 h-3.5" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center shrink-0 mb-1 shadow-sm text-slate-500">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
              
              <div className={\`p-3 text-sm shadow-sm flex flex-col gap-2 \${
                msg.sender === 'user' 
                  ? \`rounded-2xl rounded-br-sm text-white \${BORDEAUX_GRADIENT}\` 
                  : \`rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-700\`
              }\`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                
                {msg.citation && (
                  <div className="mt-1 pt-2 border-t border-slate-100">
                    <button className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors rounded p-1.5 group text-left max-w-full">
                      <FileText className={\`w-3.5 h-3.5 shrink-0 \${BORDEAUX_TEXT}\`} />
                      <span className="text-[10px] font-medium text-slate-600 group-hover:text-slate-900 truncate">
                        {msg.citation}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div className="h-2"></div> {/* Scroll padding */}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200 shrink-0">
          <div className="bg-slate-50 rounded-xl border border-slate-200 focus-within:border-[#591432]/30 focus-within:ring-1 focus-within:ring-[#591432]/30 transition-all flex items-end min-h-[52px] shadow-inner-sm">
            <button className="p-3.5 text-slate-400 hover:text-slate-600 transition-colors h-full flex items-center justify-center shrink-0">
              <Paperclip className="w-5 h-5" />
            </button>
            <textarea 
              className="w-full bg-transparent border-none focus:ring-0 resize-none text-sm py-3 px-0 text-slate-800 placeholder:text-slate-400 max-h-24 outline-none scrollbar-hide"
              placeholder="Faça uma pergunta..."
              rows={1}
            />
            <div className="p-1.5 shrink-0">
              <button className={\`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md hover:shadow-lg transition-transform hover:-translate-y-0.5 \${BORDEAUX_GRADIENT}\`}>
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </div>
          </div>
          <div className="mt-3 flex justify-center items-center gap-1.5 opacity-60">
            <Database className="w-3 h-3 text-slate-400" />
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Powered by Oracle Vector DB</span>
          </div>
        </div>

      </div>
    </>
  );
};`;

const replacementContent = `const ChatDrawer = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const parseMessageText = (text: string) => {
    const parts = text.split(/(\\[[A-Za-z0-9_]+\\])/g);
    return parts.map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        const id = part.slice(1, -1);
        return <CitationBadge key={i} id={id} docName="Manual_Financeiro_v2.pdf" page="14" textSnippet="Para realizar o estorno de uma Nota Fiscal de devolução, o operador deve acessar o menu 'Financeiro' > 'Notas' e clicar no botão 'Estornar'." />;
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = { sender: 'user', text: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      // Create empty message for streaming
      const botMessage: Message = { sender: 'bot', text: '', isStreaming: true };
      setMessages(prev => [...prev, botMessage]);

      const fullText = "Para realizar o estorno de uma Nota Fiscal de devolução, você deve acessar o menu 'Financeiro' > 'Notas' e clicar no botão 'Estornar' [1]. O sistema exigirá uma justificativa com mais de 15 caracteres [2].\\n\\nReferências:\\n- [1] Manual_Financeiro_v2.pdf, Página 14\\n- [2] Manual_Ajustes_Gerais.pdf, Página 3";
      
      let currentLength = 0;
      const streamInterval = setInterval(() => {
        currentLength += 3;
        
        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1] = {
            ...newMsgs[newMsgs.length - 1],
            text: fullText.slice(0, currentLength)
          };
          return newMsgs;
        });

        if (currentLength >= fullText.length) {
          clearInterval(streamInterval);
          setMessages(prev => {
            const newMsgs = [...prev];
            newMsgs[newMsgs.length - 1] = {
              ...newMsgs[newMsgs.length - 1],
              text: fullText,
              isStreaming: false
            };
            return newMsgs;
          });
          setIsTyping(false);
        }
      }, 20);

    }, 500);
  };

  return (
    <>
      {/* Backdrop overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-40 transition-opacity"
          onClick={onClose}
        ></div>
      )}
      
      {/* Drawer */}
      <div className={\`fixed inset-y-0 right-0 w-[380px] bg-slate-50 shadow-2xl z-50 flex flex-col border-l border-slate-200 transform transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] \${isOpen ? 'translate-x-0' : 'translate-x-full'}\`}>
        
        {/* Header */}
        <header className={\`shrink-0 p-4 flex flex-col gap-2 relative overflow-hidden text-white \${BORDEAUX_GRADIENT}\`}>
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.8),_transparent)] pointer-events-none"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/10 shadow-inner">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-lg leading-none tracking-tight">DocuGuide AI</h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 relative">
                    <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75"></div>
                  </div>
                  <span className="text-[11px] text-white/80 font-medium">Online</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mt-2 relative z-10">
            <span className="font-mono text-[10px] bg-black/20 border border-white/10 px-2 py-1 rounded text-white/90 tracking-wider">
              [Rhcs030] Contexto
            </span>
          </div>
        </header>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#f8fafc]">
          
          {/* LGPD Notice */}
          <div className="bg-amber-50 border border-amber-200/60 rounded-lg p-3 flex gap-2 text-amber-800 shadow-sm">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              <strong>Aviso LGPD:</strong> Esta sessão de chat pode acessar informações sensíveis. Os dados são processados localmente e não são utilizados para treinamento de modelos públicos.
            </p>
          </div>

          <div className="text-center my-1">
            <span className="text-[10px] font-medium text-slate-400">Hoje, 14:32</span>
          </div>

          {/* Messages */}
          {messages.map((msg, idx) => (
            <div key={idx} className={\`flex gap-2 max-w-[95%] items-end \${msg.sender === 'user' ? 'self-end flex-row-reverse' : ''}\`}>
              {msg.sender === 'bot' ? (
                <div className={\`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mb-1 shadow-sm text-white \${BORDEAUX_BG}\`}>
                  <Bot className="w-3.5 h-3.5" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center shrink-0 mb-1 shadow-sm text-slate-500">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
              
              <div className={\`p-3 text-sm shadow-sm flex flex-col gap-2 \${
                msg.sender === 'user' 
                  ? \`rounded-2xl rounded-br-sm text-white \${BORDEAUX_GRADIENT}\` 
                  : \`rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-700\`
              }\`}>
                <p className="whitespace-pre-wrap leading-relaxed">{parseMessageText(msg.text)}{msg.isStreaming && <span className="inline-block w-1.5 h-3.5 ml-1 bg-[#591432] animate-pulse"></span>}</p>
                
                {msg.citation && (
                  <div className="mt-1 pt-2 border-t border-slate-100">
                    <button className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors rounded p-1.5 group text-left max-w-full">
                      <FileText className={\`w-3.5 h-3.5 shrink-0 \${BORDEAUX_TEXT}\`} />
                      <span className="text-[10px] font-medium text-slate-600 group-hover:text-slate-900 truncate">
                        {msg.citation}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} className="h-2"></div>
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200 shrink-0 z-50">
          <div className="bg-slate-50 rounded-xl border border-slate-200 focus-within:border-[#591432]/30 focus-within:ring-1 focus-within:ring-[#591432]/30 transition-all flex items-end min-h-[52px] shadow-inner-sm">
            <button className="p-3.5 text-slate-400 hover:text-slate-600 transition-colors h-full flex items-center justify-center shrink-0">
              <Paperclip className="w-5 h-5" />
            </button>
            <textarea 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isTyping}
              className="w-full bg-transparent border-none focus:ring-0 resize-none text-sm py-3 px-0 text-slate-800 placeholder:text-slate-400 max-h-24 outline-none scrollbar-hide disabled:opacity-50"
              placeholder={isTyping ? "Gerando resposta..." : "Faça uma pergunta..."}
              rows={1}
            />
            <div className="p-1.5 shrink-0">
              <button 
                onClick={handleSend}
                disabled={isTyping || !inputValue.trim()}
                className={\`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md hover:shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 \${BORDEAUX_GRADIENT}\`}
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </div>
          </div>
          <div className="mt-3 flex justify-center items-center gap-1.5 opacity-60">
            <Database className="w-3 h-3 text-slate-400" />
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Powered by Oracle Vector DB</span>
          </div>
        </div>

      </div>
    </>
  );
};`;

content = content.replace(targetContent, replacementContent);
fs.writeFileSync('src/App.tsx', content);
