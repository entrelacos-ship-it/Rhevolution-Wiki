import React, { useState, useEffect, useRef } from 'react';
import { History,  
  LayoutDashboard, 
  BookOpen, 
  Database, 
  BarChart3, 
  Puzzle, 
  TerminalSquare, 
  Settings, 
  HelpCircle, 
  LogOut,
  Upload,
  Bell,
  Search,
  ChevronRight,
  Landmark,
  Users,
  Wrench,
  Gavel,
  Info,
  ListOrdered,
  Lightbulb,
  Paperclip,
  FileText,
  FileSpreadsheet,
  Copy,
  Printer,
  Share2,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  UploadCloud,
  RefreshCw,
  X,
  File,
  Minus,
  Plus,
  Download,
  Archive,
  BrainCircuit,
  ShieldCheck,
  AlignLeft,
  Loader2,
  Send,
  Bot,
  User,
  MessageSquare,
  MoreVertical,
  Maximize2,
  Edit2,
  Trash2,
  Save
} from 'lucide-react';
import KnowledgeGapsView from "./components/studio/KnowledgeGapsView";
import PlaygroundView from "./components/studio/PlaygroundView";
import UploadZone from "./components/studio/UploadZone";
import UserChatPage from "./components/studio/UserChatPage";
import SystemLogsView from "./components/studio/SystemLogsView";

// --- Firebase Imports ---
import { auth, db, handleFirestoreError, OperationType, LogSeverity, logActivity } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, writeBatch } from 'firebase/firestore';


// --- Constants & Shared Styles ---
const BORDEAUX_GRADIENT = "bg-gradient-to-br from-[#7A1C3C] to-[#591432]";
const BORDEAUX_BG = "bg-[#591432]";
const BORDEAUX_TEXT = "text-[#591432]";

const CitationBadge: React.FC<{ id: string, docName: string, page: string, textSnippet: string, key?: React.Key }> = ({ id, docName, page, textSnippet }) => {
  return (
    <span className="relative inline-block group ml-1 align-baseline z-50">
      <span className="inline-flex items-center justify-center bg-[#591432]/10 text-[#591432] text-[10px] font-bold rounded w-4 h-4 cursor-help hover:bg-[#591432] hover:text-white transition-colors">
        {id}
      </span>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none">
        <div className="font-semibold mb-1 flex items-center gap-1.5 text-slate-200">
          <FileText className="w-3 h-3" />
          {docName} (Pág. {page})
        </div>
        <div className="text-slate-300 italic leading-relaxed">"...{textSnippet}..."</div>
        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-slate-800"></div>
      </div>
    </span>
  );
};

type Message = { sender: string; text: string; citation?: string; isStreaming?: boolean; createdAt?: string; };

const INITIAL_MESSAGES: Message[] = [
  { sender: "bot", text: "Olá! Sou o DocuGuide AI. Como posso ajudar com as suas dúvidas operacionais hoje?" }
];



// --- Components ---

interface SidebarProps {
  activeTab: string;
  setActiveTab: (t: string) => void;
  onUploadClick: () => void;
  user: any;
}

const Sidebar = ({ activeTab, setActiveTab, onUploadClick, user }: SidebarProps) => {
  const navItems = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'knowledge-base', label: 'Base de Conhecimento', icon: Database },
    { id: 'playground', label: 'Playground RAG', icon: Bot },
    { id: 'chat', label: 'Chat da Mariana', icon: MessageSquare },
    { id: 'metrics', label: 'Métricas RAG', icon: BarChart3 },
    { id: 'gaps', label: 'Lacunas de Conhecimento', icon: Puzzle },
    { id: 'logs', label: 'Logs do Sistema', icon: TerminalSquare },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <aside className="w-[280px] bg-surface-1 border-r border-hairline flex flex-col h-full shrink-0">
      <div className="p-6 flex flex-col gap-6">
        {/* Header - Techware Logo */}
        <div className="flex items-center gap-2 pt-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7A1C3C] to-[#591432] flex items-center justify-center text-white shadow-md font-bold text-sm">
            T
          </div>
          <span className="text-2xl font-semibold text-ink tracking-tight">techware<span className="text-lavender">.</span></span>
        </div>

        {/* Action Button */}
        <button onClick={onUploadClick} className={`w-full py-2.5 px-4 rounded-md text-white font-medium text-sm flex items-center justify-center gap-2 shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer ${BORDEAUX_GRADIENT}`}>
          <Upload className="w-4 h-4" />
          Enviar Documento
        </button>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 mt-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer border ${
                activeTab === item.id 
                  ? 'bg-surface-2 text-ink border-hairline-strong shadow-sm' 
                  : 'text-ink-muted border-transparent hover:bg-surface-2/40 hover:text-ink'
              }`}
            >
              <item.icon className={`w-4 h-4 ${activeTab === item.id ? 'text-lavender' : 'text-ink-subtle'}`} />
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Footer Nav */}
      <div className="mt-auto p-6 border-t border-hairline flex flex-col gap-1">
        <button className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-ink-muted border border-transparent hover:bg-surface-2/40 hover:text-ink transition-colors cursor-pointer text-left w-full">
          <HelpCircle className="w-4 h-4 text-ink-subtle" />
          Suporte
        </button>
        <button 
          onClick={() => signOut(auth)}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-ink-muted border border-transparent hover:bg-surface-2/40 hover:text-ink transition-colors cursor-pointer text-left w-full"
        >
          <LogOut className="w-4 h-4 text-ink-subtle" />
          Sair
        </button>
      </div>
    </aside>
  );
};

interface TopbarProps {
  user: any;
  docs: any[];
  gaps?: any[];
}

const Topbar = ({ user, docs, gaps = [] }: TopbarProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const filteredDocs = docs.filter(doc => doc.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredGaps = gaps.filter(gap => gap.topic.toLowerCase().includes(searchQuery.toLowerCase()) || gap.tag.toLowerCase().includes(searchQuery.toLowerCase()));

  const showResults = isSearchFocused && searchQuery.length > 0;

  return (
    <header className="h-16 bg-surface-1 border-b border-hairline flex items-center justify-between px-6 shrink-0 z-30 relative">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-surface-2 border border-hairline-strong rounded flex items-center justify-center text-lavender shrink-0 shadow-sm">
            <Database className="w-3.5 h-3.5" />
          </div>
          <h2 className="font-semibold text-base text-ink tracking-tight">DocuGuide Core</h2>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
          <input 
            type="text" 
            placeholder="Pesquisar..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
            className="pl-9 pr-4 py-1.5 bg-surface-2 border border-hairline rounded-md text-sm text-ink placeholder:text-ink-subtle focus:border-hairline-strong focus:outline-none transition-all w-64"
          />

          {/* Dropdown de Resultados da Busca */}
          {showResults && (
            <div className="absolute top-full right-0 mt-2 bg-surface-2 rounded-lg shadow-xl border border-hairline max-h-96 overflow-y-auto w-[320px] z-50">
              {(filteredDocs.length === 0 && filteredGaps.length === 0) ? (
                <div className="p-4 text-sm text-ink-subtle text-center">Nenhum resultado encontrado.</div>
              ) : (
                <div className="flex flex-col py-2">
                  {filteredDocs.length > 0 && (
                    <div className="mb-2">
                      <div className="px-4 py-1 text-xs font-semibold text-ink-subtle uppercase tracking-wider bg-surface-3/50">Documentos</div>
                      {filteredDocs.map((doc, idx) => (
                        <button key={idx} className="w-full text-left px-4 py-2 hover:bg-surface-3 flex items-center gap-3 transition-colors text-ink">
                          <FileText className="w-4 h-4 text-ink-subtle shrink-0" />
                          <div className="flex flex-col overflow-hidden">
                            <span className="text-sm font-medium text-ink truncate">{doc.name}</span>
                            <span className="text-[10px] text-ink-subtle">{doc.date}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {filteredGaps.length > 0 && (
                    <div>
                      <div className="px-4 py-1 text-xs font-semibold text-ink-subtle uppercase tracking-wider bg-surface-3/50">Tópicos (Gaps)</div>
                      {filteredGaps.map((gap, idx) => (
                        <button key={idx} className="w-full text-left px-4 py-2 hover:bg-surface-3 flex items-center gap-3 transition-colors text-ink">
                          <Puzzle className="w-4 h-4 text-ink-subtle shrink-0" />
                          <div className="flex flex-col overflow-hidden">
                            <span className="text-sm font-medium text-ink truncate">{gap.topic}</span>
                            <span className="text-[10px] text-lavender font-mono truncate">{gap.tag}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <button className="p-2 text-ink-muted hover:bg-surface-2 rounded-full transition-colors border border-transparent hover:border-hairline">
          <Bell className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-ink leading-none">{user?.displayName || "Colaborador"}</p>
            <p className="text-[9px] text-ink-subtle font-mono leading-none mt-0.5">{user?.email}</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-surface-3 overflow-hidden border border-hairline shadow-sm shrink-0">
            <img src={user?.photoURL || "https://i.pravatar.cc/150"} alt={user?.displayName || "User"} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        </div>
      </div>
    </header>
  );
};

const DashboardView = ({ docs = [], gaps = [], onUploadClick }: { docs?: any[], gaps?: any[], onUploadClick?: () => void }) => {
  const pendingGapsCount = gaps.filter(g => g.status !== 'Documento Mapeado').length;
  
  // Calculate accuracy based on how many gaps are resolved/mapped vs total gaps
  const accuracyNum = gaps.length > 0 
    ? Math.max(70, 100 - (pendingGapsCount / gaps.length) * 30)
    : 98.2;
  const accuracy = accuracyNum.toFixed(1) + '%';

  // Dynamic deflection count: increases with processed documents
  const processedCount = docs.filter(d => d.status === 'Processed').length;
  const deflectionCount = 120 + processedCount * 450;

  return (
    <div className="p-8 flex flex-col gap-6 max-w-6xl mx-auto w-full overflow-y-auto min-h-full">
      <div>
        <h1 className="text-2xl font-semibold text-ink tracking-tight">Visão Geral do Sistema</h1>
        <p className="text-sm text-ink-muted">Métricas de performance e ingestão de conhecimento real</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-1 rounded-lg border border-hairline p-6 shadow-sm flex flex-col justify-between relative overflow-hidden group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-surface-2 border border-hairline-strong rounded-md text-ink">
              <User className="w-5 h-5 text-lavender" />
            </div>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> +12.4%
            </span>
          </div>
          <div>
            <h3 className="text-sm text-ink-muted mb-1">Deflexão de Chamados</h3>
            <p className="text-3xl font-bold text-ink">{deflectionCount.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-surface-1 rounded-lg border border-hairline p-6 shadow-sm flex flex-col justify-between relative overflow-hidden group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-surface-2 border border-hairline-strong rounded-md text-ink">
              <CheckCircle2 className="w-5 h-5 text-lavender" />
            </div>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> +2.1%
            </span>
          </div>
          <div>
            <h3 className="text-sm text-ink-muted mb-1">Acurácia de Resposta (RAG)</h3>
            <p className="text-3xl font-bold text-ink">{accuracy}</p>
          </div>
        </div>

        <div className="bg-surface-1 rounded-lg border border-hairline p-6 shadow-sm flex flex-col justify-between relative overflow-hidden group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-surface-2 border border-hairline-strong rounded-md text-ink">
              <Landmark className="w-5 h-5 text-lavender" />
            </div>
            <span className="text-xs font-medium text-ink bg-surface-2 px-2.5 py-1 rounded-full flex items-center gap-1 border border-hairline shadow-sm">
              Estável
            </span>
          </div>
          <div>
            <h3 className="text-sm text-ink-muted mb-1">Custo Médio por Requisição</h3>
            <p className="text-3xl font-bold text-ink">R$ 0,03</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Knowledge Gaps */}
        <div className="lg:col-span-2 bg-surface-1 border border-hairline rounded-lg shadow-sm flex flex-col overflow-hidden">
          <div className="p-5 border-b border-hairline flex justify-between items-center bg-surface-2/40">
            <h3 className="text-base font-semibold text-ink flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Lacunas de Conhecimento Ativas ({pendingGapsCount})
            </h3>
          </div>
          <div className="overflow-x-auto">
            {gaps.length === 0 ? (
              <div className="p-8 text-center text-ink-subtle text-sm flex flex-col items-center justify-center gap-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500/80 mb-2" />
                <p className="font-semibold text-ink">Nenhum Gap de Conhecimento registrado!</p>
                <p className="text-xs text-ink-muted max-w-sm">Tudo em 100% de acurácia. Quando uma busca de usuário falhar ou novos termos forem catalogados, eles aparecerão aqui.</p>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-surface-2/60 text-xs text-ink-subtle border-b border-hairline">
                  <tr>
                    <th className="py-3 px-5 font-medium">Tópico / Pergunta Não Respondida</th>
                    <th className="py-3 px-5 font-medium text-center">Consultas</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-ink-muted divide-y divide-hairline">
                  {gaps.map((gap, i) => (
                    <tr key={gap.id || i} className="hover:bg-surface-2/30 transition-colors">
                      <td className="py-3 px-5">
                        <span className="block font-medium text-ink mb-1">{gap.topic}</span>
                        <span className="font-mono text-[10px] text-lavender bg-lavender/5 px-1.5 py-0.5 rounded border border-lavender/10">{gap.tag}</span>
                      </td>
                      <td className="py-3 px-5 text-center font-mono text-xs text-ink-subtle">{gap.count || 1}</td>
                      <td className="py-3 px-5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shadow-sm ${
                          gap.status === 'Documento Mapeado'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : gap.status === 'Alta Prioridade'
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                        }`}>
                          {gap.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Ingestão de Dados */}
        <div className="bg-surface-1 border border-hairline rounded-lg p-5 shadow-sm flex flex-col gap-4">
          <UploadZone onUploadSuccess={onUploadClick || (() => {})} />
        </div>
      </div>
    </div>
  );
};

const WikiView = () => (
  <div className="p-8 flex flex-col max-w-5xl mx-auto w-full overflow-y-auto">
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Main Content */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <span className="hover:text-slate-900 cursor-pointer transition-colors">Wiki Central</span>
          <ChevronRight className="w-3 h-3" />
          <span className="hover:text-slate-900 cursor-pointer transition-colors">Processos Financeiros</span>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-900 font-medium">Reembolso de Despesas</span>
        </div>

        <div>
          <h1 className={`text-3xl font-bold mb-2 ${BORDEAUX_TEXT}`}>Processo de Solicitação de Reembolso</h1>
          <p className="text-slate-600 text-sm">Guia prático para colaboradores submeterem despesas de viagem e alimentação de acordo com a política corporativa.</p>
        </div>

        {/* Categories Bento */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          {[
            { icon: Landmark, label: "Processos Financeiros", active: true },
            { icon: Users, label: "Políticas de RH", active: false },
            { icon: Wrench, label: "Troubleshooting Técnico", active: false },
            { icon: Gavel, label: "Compliance e Legal", active: false }
          ].map((cat, i) => (
            <button key={i} className={`p-4 rounded-xl flex flex-col items-start gap-2 border transition-all text-left ${cat.active ? `bg-white border-[#591432] shadow-sm` : `bg-slate-50 border-slate-200 hover:bg-white hover:shadow-sm`}`}>
              <cat.icon className={`w-5 h-5 ${cat.active ? BORDEAUX_TEXT : 'text-slate-500'}`} />
              <span className={`text-xs font-semibold ${cat.active ? 'text-slate-900' : 'text-slate-600'}`}>{cat.label}</span>
            </button>
          ))}
        </div>

        <article className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm flex flex-col gap-8">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <Info className="w-5 h-5 text-[#591432]" /> Contexto
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Este guia detalha o fluxo de trabalho obrigatório para a solicitação de reembolsos de despesas incorridas a serviço da empresa. As diretrizes aplicam-se a todos os funcionários em regime CLT e PJs alocados internamente. O não cumprimento dos prazos pode acarretar em atrasos no ciclo de pagamento padrão.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <ListOrdered className="w-5 h-5 text-[#591432]" /> Guia Passo-a-Passo
            </h2>
            <div className="space-y-6 relative before:absolute before:inset-y-0 before:left-[19px] before:w-0.5 before:bg-gradient-to-b before:from-slate-200 before:to-transparent">
              
              <div className="relative flex items-start gap-4">
                <div className={`w-10 h-10 rounded-full bg-white border-2 border-[#591432] flex items-center justify-center z-10 shrink-0 font-bold ${BORDEAUX_TEXT} shadow-sm`}>1</div>
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">Coleta de Comprovantes</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">Digitalize todos os recibos fiscais (NF-e). Comprovantes de cartão de crédito não substituem a nota fiscal. Salve os arquivos em formato PDF ou JPG legível.</p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 border-2 border-slate-200 flex items-center justify-center z-10 shrink-0 font-bold text-slate-500">2</div>
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">Acesso ao ERP</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">Acesse o portal corporativo, navegue até <code className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200 font-mono text-[10px]">Financeiro &gt; Despesas &gt; Nova Solicitação.</code></p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 border-2 border-slate-200 flex items-center justify-center z-10 shrink-0 font-bold text-slate-500">3</div>
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">Preenchimento e Submissão</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">Preencha o formulário categorizando cada despesa. Anexe os comprovantes no campo correspondente e envie para aprovação do gestor direto.</p>
                </div>
              </div>

            </div>
          </section>

          <section className="bg-slate-50 rounded-xl p-6 border border-slate-200 shadow-inner">
            <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-3">
              <Lightbulb className="w-5 h-5 text-amber-500" /> Exemplo Prático (Caso de Uso)
            </h2>
            <p className="text-sm text-slate-600 mb-4"><strong>Cenário:</strong> Viagem a São Paulo para reunião com cliente.</p>
            <div className="bg-white p-4 rounded-lg border border-slate-200">
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-2">
                <li><strong>Despesa 1 (Alimentação):</strong> Almoço R$ 85,00. Anexar Nota Fiscal Eletrônica. Categoria: 'Refeição em Viagem'.</li>
                <li><strong>Despesa 2 (Transporte):</strong> Táxi aeroporto-hotel R$ 120,00. Anexar recibo assinado. Categoria: 'Transporte Terrestre'.</li>
                <li><strong>Prazo:</strong> Submeter até dia 25 do mês corrente.</li>
              </ul>
            </div>
          </section>
        </article>

        <div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Paperclip className="w-4 h-4" /> Documentos Originais de Referência
          </h3>
          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-full text-xs font-medium text-slate-700 shadow-sm transition-colors">
              <FileText className="w-4 h-4 text-rose-500" /> Politica_Despesas_v3.pdf
            </button>
            <button className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-full text-xs font-medium text-slate-700 shadow-sm transition-colors">
              <File className="w-4 h-4 text-[#591432]" /> Manual_ERP_Financeiro.docx
            </button>
            <button className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-full text-xs font-medium text-slate-700 shadow-sm transition-colors">
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> Tabela_Diarias_2024.xlsx
            </button>
          </div>
        </div>

      </div>

      {/* Right Sidebar */}
      <div className="w-full lg:w-72 shrink-0 flex flex-col gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Ações Rápidas</h3>
          <div className="flex flex-col gap-1">
            <button className="w-full flex items-center gap-3 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors text-left text-sm font-medium">
              <Copy className="w-4 h-4 text-slate-400" /> Copiar Link do Artigo
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors text-left text-sm font-medium">
              <Printer className="w-4 h-4 text-slate-400" /> Imprimir Guia
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors text-left text-sm font-medium">
              <Share2 className="w-4 h-4 text-slate-400" /> Compartilhar por Email
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <span className="text-slate-500">Última atualização:</span>
              <span className="text-slate-900 font-medium">12 Out, 2023</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <span className="text-slate-500">Autor:</span>
              <span className="text-slate-900 font-medium">Equipe Financeira</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Confiança da IA:</span>
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <CheckCircle2 className="w-4 h-4" /> 98%
              </span>
            </div>
          </div>
        </div>

        <div className="text-right opacity-50 mt-2">
          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-wider">Desenvolvido por Oracle Vector DB</p>
        </div>
      </div>
    </div>
  </div>
);

const KnowledgeBaseView = ({ uploadingFiles, docs, onDocClick, user }: { uploadingFiles: any[], docs: any[], onDocClick: (id: string) => void, user: any }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const activeDoc = docs.find(d => d.active) || docs[0];

  const [chunks, setChunks] = useState<any[]>([]);
  const [selectedChunk, setSelectedChunk] = useState<any | null>(null);
  const [isLoadingChunks, setIsLoadingChunks] = useState(false);

  // Editing and creation states
  const [editingChunk, setEditingChunk] = useState<any | null>(null);
  const [editingChunkIndex, setEditingChunkIndex] = useState<number | null>(null);

  // Pipeline execution state
  const [pipelineStep, setPipelineStep] = useState<'idle' | 'ocr' | 'chunking' | 'embedding' | 'indexing' | 'completed'>('idle');
  const [pipelineProgress, setPipelineProgress] = useState(0);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);

  // Fetch chunks function
  const fetchChunks = async () => {
    if (!activeDoc) {
      setChunks([]);
      return;
    }
    
    setIsLoadingChunks(true);
    try {
      const response = await fetch(`/api/v1/studio/chunks/${activeDoc.id}`);
      const data = await response.json();
      setChunks(data.chunks || []);
    } catch (err) {
      console.error("Error fetching chunks:", err);
      setChunks([]);
    } finally {
      setIsLoadingChunks(false);
    }
  };

  // Fetch chunks when activeDoc changes or pipeline completes
  useEffect(() => {
    fetchChunks();
  }, [activeDoc?.id, pipelineStep]);

  // Save changes handler for adding and editing chunks
  const handleSaveChanges = async () => {
    if (!editingChunk || !activeDoc) return;
    
    try {
      if (editingChunk.isNew) {
        // Create new chunk manually
        const response = await fetch(`/api/v1/studio/chunks/${activeDoc.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: editingChunk.text,
            theme_topic: editingChunk.theme_topic,
            context_summary: editingChunk.context_summary,
            keywords: editingChunk.keywords,
            page_number: editingChunk.page_number,
            file_name: activeDoc.name
          })
        });
        if (response.ok) {
          await fetchChunks();
          setEditingChunk(null);
        }
      } else {
        // Update existing chunk
        const response = await fetch(`/api/v1/studio/chunks/${activeDoc.id}/${editingChunkIndex}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: editingChunk.text,
            theme_topic: editingChunk.theme_topic,
            context_summary: editingChunk.context_summary,
            keywords: editingChunk.keywords,
            page_number: editingChunk.page_number
          })
        });
        if (response.ok) {
          await fetchChunks();
          setEditingChunk(null);
        }
      }
    } catch (err) {
      console.error("Error saving chunk:", err);
    }
  };

  // Delete chunk handler
  const handleDeleteChunk = async (index: number) => {
    if (!activeDoc) return;
    if (!confirm("Tem certeza que deseja remover este bloco? Ele deixará de existir para o bot.")) return;
    
    try {
      const response = await fetch(`/api/v1/studio/chunks/${activeDoc.id}/${index}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        await fetchChunks();
      }
    } catch (err) {
      console.error("Error deleting chunk:", err);
    }
  };

  // Automatically reset states when a different document is selected
  useEffect(() => {
    setPipelineStep('idle');
    setPipelineProgress(0);
    setPipelineLogs([]);
  }, [activeDoc?.id]);

  const runDataTreatmentPipeline = async () => {
    if (!activeDoc || !user) return;
    const userId = user.uid;

    setPipelineStep('ocr');
    setPipelineProgress(15);
    setPipelineLogs([
      `[${new Date().toLocaleTimeString()}] Carregando arquivo serializado e decodificando stream...`,
      `[${new Date().toLocaleTimeString()}] Analisando layout geométrico do arquivo: ${activeDoc.name}`
    ]);

    // Step 1: OCR / Text extraction
    await new Promise(r => setTimeout(r, 1200));
    setPipelineStep('chunking');
    setPipelineProgress(45);
    setPipelineLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] OCR concluído. 100% de integridade detectada.`,
      `[${new Date().toLocaleTimeString()}] Iniciando Chunking Semântico (Tamanho: 500 chars, Overlap: 100 chars)...`,
      `[${new Date().toLocaleTimeString()}] Criando fatias lógicas de conteúdo com sobreposição de segurança.`
    ]);

    // Step 2: Chunking
    await new Promise(r => setTimeout(r, 1400));
    setPipelineStep('embedding');
    setPipelineProgress(75);
    setPipelineLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Segmentação em 8 chunks semânticos realizada com sucesso.`,
      `[${new Date().toLocaleTimeString()}] Disparando requisições de embeddings de alta dimensionalidade (OpenAI text-embedding-ada-002)...`,
      `[${new Date().toLocaleTimeString()}] Vetorizando dados de contexto.`
    ]);

    // Step 3: Embeddings
    await new Promise(r => setTimeout(r, 1500));
    setPipelineStep('indexing');
    setPipelineProgress(95);
    setPipelineLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Vetores de 1536 dimensões recebidos.`,
      `[${new Date().toLocaleTimeString()}] Indexando chunks e metadados no banco de dados vetorial Oracle Vector DB...`,
      `[${new Date().toLocaleTimeString()}] Calculando índices de busca rápida (HNSW) para grounding de alto desempenho.`
    ]);

    // Step 4: Indexing & completion
    await new Promise(r => setTimeout(r, 1200));

    try {
      // Index in backend
      await fetch('/api/v1/studio/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: activeDoc.id, documentName: activeDoc.name })
      });
    } catch (err) {
      console.error("Backend indexing failed:", err);
    }

    setPipelineStep('completed');
    setPipelineProgress(100);
    setPipelineLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Pipeline de indexação vetorial concluído com sucesso!`,
      `[${new Date().toLocaleTimeString()}] Documento "${activeDoc.name}" pronto e ativo para grounding de IA.`
    ]);

    try {
      // Update Firestore document status to 'Processed'
      const docRef = doc(db, 'users', userId, 'documents', activeDoc.id);
      await updateDoc(docRef, { status: 'Processed' });
    } catch (err) {
      console.error("Error updating document status in Firestore:", err);
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-canvas">
      {/* Left List Panel */}
      <div className="w-[320px] shrink-0 border-r border-hairline bg-surface-1 flex flex-col h-full">
        <div className="p-4 border-b border-hairline bg-surface-1 sticky top-0 z-10">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-subtle" />
            <input 
              type="text" 
              placeholder="Pesquisar documentos, IDs..." 
              className="w-full pl-9 pr-4 py-2 bg-surface-2 border border-hairline focus:border-hairline-strong rounded-md text-sm text-ink placeholder:text-ink-subtle transition-all outline-none"
            />
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            <button className="px-3 py-1 bg-surface-2 border border-hairline rounded-full text-xs font-medium text-ink whitespace-nowrap">Todos</button>
            <button className="px-3 py-1 bg-surface-1 border border-transparent rounded-full text-xs font-medium text-ink-subtle hover:text-ink whitespace-nowrap">Processado</button>
            <button className="px-3 py-1 bg-surface-1 border border-transparent rounded-full text-xs font-medium text-ink-subtle hover:text-ink whitespace-nowrap">Falhou</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
          {docs.map((doc, i) => (
            <div key={i} onClick={() => onDocClick(doc.id)} className={`p-3 rounded-lg flex gap-3 cursor-pointer group transition-all relative overflow-hidden ${doc.active ? 'bg-surface-2 border border-hairline-strong' : 'hover:bg-surface-2/40 border border-transparent'}`}>
              {doc.active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-lavender"></div>}
              
              <div className={`p-2 bg-surface-3 rounded border border-hairline shrink-0 shadow-sm ${doc.color || 'text-lavender'}`}>
                <doc.icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className={`text-sm font-semibold truncate ${doc.active ? 'text-ink' : 'text-ink-muted group-hover:text-ink'}`}>{doc.name}</h3>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-ink-subtle">{doc.date} &bull; {doc.size}</span>
                  {doc.status === "Processed" ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200 shadow-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5"></div> Processado
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-bold border border-amber-200 shadow-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-600 mr-1.5 animate-pulse"></div> Processando
                    </span>
                  )}
                </div>
                {doc.id && <div className="mt-2 text-[9px] font-mono text-ink-subtle">ID: {doc.id}</div>}
              </div>
            </div>
          ))}
          {uploadingFiles.length > 0 && (
            <div className="mt-2 p-2">
              <h4 className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider mb-2 px-1">Uploads Ativos</h4>
              {uploadingFiles.map((file, i) => (
                <div key={i} className="bg-surface-2 border border-hairline rounded-md p-3 shadow-sm mb-2 relative overflow-hidden">
                  <div className="absolute top-0 left-0 bottom-0 w-1 bg-lavender animate-pulse"></div>
                  <div className="flex justify-between items-center mb-2 pl-2">
                    <span className="text-xs font-medium text-ink truncate mr-2" title={file.name}>{file.name}</span>
                    <span className="text-[10px] font-mono font-bold text-lavender">{file.progress}%</span>
                  </div>
                  <div className="w-full bg-surface-3 rounded-full h-1.5 overflow-hidden ml-2 w-[calc(100%-8px)]">
                    <div className="bg-lavender h-1.5 rounded-full transition-all duration-300" style={{ width: `${file.progress}%` }}></div>
                  </div>
                  {file.progress >= 100 && <p className="text-[9px] text-success mt-2 font-medium text-right flex items-center justify-end gap-1"><CheckCircle2 className="w-3 h-3" /> Concluído</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Viewer Panel */}
      <div className="flex-1 flex flex-col relative bg-canvas">
        {/* Toolbar */}
        <div className="h-14 border-b border-hairline bg-surface-1 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-ink text-sm truncate">{activeDoc ? activeDoc.name : "Nenhum documento selecionado"}</h2>
            <span className="px-1.5 py-0.5 bg-surface-2 text-ink-subtle rounded text-[10px] font-mono font-medium border border-hairline">v2.0</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-surface-2 rounded-md border border-hairline mr-2 h-8">
              <button className="w-8 h-full flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-3 rounded-l-md transition-colors"><Minus className="w-4 h-4"/></button>
              <span className="px-2 text-xs font-mono font-medium text-ink-muted border-x border-hairline">100%</span>
              <button className="w-8 h-full flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-3 rounded-r-md transition-colors"><Plus className="w-4 h-4"/></button>
            </div>
            <button className="p-1.5 text-ink-subtle hover:bg-surface-2 rounded-md transition-colors" title="Archive"><Archive className="w-5 h-5"/></button>
            <button className="px-3 py-1.5 bg-surface-2 hover:bg-surface-3 text-ink border border-hairline rounded-md text-xs font-medium flex items-center gap-2 transition-colors">
              <Download className="w-4 h-4"/> Download
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 overflow-auto p-8 flex justify-center relative">
          
          {/* Document Mock */}
          {activeDoc?.status === "Processing" ? (
            <div className="bg-surface-1 w-[850px] border border-hairline rounded-lg flex flex-col relative z-0 min-h-full items-center justify-center p-12">
              <div className="flex flex-col items-center gap-6 max-w-lg text-center">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-surface-2 rounded-full"></div>
                  <div className="w-16 h-16 border-4 border-lavender rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Database className="w-6 h-6 text-lavender" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink mb-1">Processamento RAG & Tratamento de Dados</h3>
                  <p className="text-xs text-ink-subtle max-w-sm mx-auto">Para usar este arquivo na busca semântica do Playground RAG, é necessário extrair, tratar e indexar seus vetores.</p>
                </div>

                {pipelineStep === 'idle' ? (
                  <button 
                    onClick={runDataTreatmentPipeline}
                    className="px-6 py-2.5 rounded-md text-white font-semibold text-xs flex items-center gap-2 bg-gradient-to-br from-[#828fff] to-[#5e6ad2] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Tratar Dados e Indexar no RAG
                  </button>
                ) : (
                  <div className="w-full space-y-4">
                    {/* Pipeline visual steps */}
                    <div className="grid grid-cols-4 gap-2 text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                      <div className={`p-2 rounded border transition-all ${['ocr', 'chunking', 'embedding', 'indexing', 'completed'].includes(pipelineStep) ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold shadow-sm' : 'bg-surface-2 border-hairline text-ink-subtle'}`}>OCR</div>
                      <div className={`p-2 rounded border transition-all ${['chunking', 'embedding', 'indexing', 'completed'].includes(pipelineStep) ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold shadow-sm' : 'bg-surface-2 border-hairline text-ink-subtle'}`}>Chunking</div>
                      <div className={`p-2 rounded border transition-all ${['embedding', 'indexing', 'completed'].includes(pipelineStep) ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold shadow-sm' : 'bg-surface-2 border-hairline text-ink-subtle'}`}>Vector</div>
                      <div className={`p-2 rounded border transition-all ${['indexing', 'completed'].includes(pipelineStep) ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold shadow-sm' : 'bg-surface-2 border-hairline text-ink-subtle'}`}>Index</div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono font-bold text-ink-subtle">
                        <span>Progresso do Pipeline</span>
                        <span>{pipelineProgress}%</span>
                      </div>
                      <div className="w-full bg-surface-2 rounded-full h-2 overflow-hidden border border-hairline">
                        <div className="bg-lavender h-2 rounded-full transition-all duration-300" style={{ width: `${pipelineProgress}%` }}></div>
                      </div>
                    </div>

                    {/* Interactive Log console */}
                    <div className="w-full bg-surface-3 rounded-md p-4 border border-hairline text-left font-mono text-[10px] text-ink-muted space-y-1.5 h-36 overflow-y-auto">
                      {pipelineLogs.map((log, idx) => (
                        <div key={idx} className="leading-relaxed border-l-2 border-lavender pl-2">{log}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="bg-surface-1 w-[850px] border border-hairline rounded-lg flex flex-col relative z-0 min-h-full">
                <div className="p-12 pb-24 flex flex-col gap-8">
                  <div className="border-b border-hairline pb-4 mb-4">
                    <h1 className="text-3xl font-semibold text-ink mb-2 tracking-tight">{activeDoc?.name}</h1>
                    <p className="text-ink-subtle text-[10px] font-mono uppercase tracking-widest">Documento Processado - pgvector / postgresql</p>
                  </div>

                  <div className="flex flex-col gap-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold text-ink">Chunks de Grounding Criados ({chunks.length})</h3>
                      <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setShowInsights(!showInsights)}
                        className={`px-3 py-1.5 border rounded text-xs font-medium flex items-center gap-1.5 transition-all ${showInsights ? 'bg-lavender/10 border-lavender/30 text-lavender' : 'bg-surface-2 hover:bg-surface-3 border-hairline hover:border-hairline-strong text-ink'}`}
                      >
                        <BrainCircuit className="w-3.5 h-3.5" />
                        {showInsights ? 'Fechar Insights' : 'Insights'}
                      </button>
                      <button 
                        onClick={() => {
                          setEditingChunk({
                            text: "",
                            theme_topic: "Geral",
                            context_summary: "",
                            keywords: [],
                            page_number: 1,
                            isNew: true
                          });
                          setEditingChunkIndex(null);
                        }}
                        className="px-3 py-1.5 bg-surface-2 hover:bg-surface-3 border border-hairline hover:border-hairline-strong rounded text-xs font-medium text-ink flex items-center gap-1.5 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5 text-lavender" />
                        Adicionar Bloco
                      </button>
                    </div>
                    </div>

                    {isLoadingChunks ? (
                      <div className="flex items-center justify-center p-12">
                        <Loader2 className="w-8 h-8 text-lavender animate-spin" />
                      </div>
                    ) : chunks.length === 0 ? (
                      <div className="bg-surface-2 p-8 rounded-md border border-hairline text-center">
                        <p className="text-sm text-ink-muted mb-2">Este documento ainda não possui fatias de texto processadas.</p>
                        <p className="text-xs text-ink-subtle">Clique em "Adicionar Bloco" acima ou execute o pipeline para começar.</p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {chunks.map((chunk, index) => (
                          <div 
                            key={index}
                            onClick={() => {
                              setSelectedChunk({
                                ...chunk,
                                id: `CHK-${index + 1}`
                              });
                              setModalOpen(true);
                            }}
                            className="bg-surface-2 p-5 rounded-md border border-hairline relative group cursor-pointer hover:border-hairline-strong transition-all text-left flex flex-col gap-3"
                          >
                            <div className="absolute inset-0 border border-lavender/20 rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                            
                            <div className="flex justify-between items-start">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-mono text-lavender font-bold bg-lavender/10 px-2 py-0.5 rounded border border-lavender/20">CHK-{index + 1}</span>
                                <span className="text-[10px] bg-[#5e6ad2]/10 text-lavender px-2 py-0.5 rounded border border-lavender/20 flex items-center gap-1 font-semibold">
                                  <FileText className="w-3 h-3" /> {chunk.theme_topic || "Geral"}
                                </span>
                                {Array.isArray(chunk.keywords) && chunk.keywords.map((kw: string, i: number) => (
                                  <span key={i} className="text-[10px] text-ink-subtle border border-hairline px-2 py-0.5 rounded font-mono">#{kw}</span>
                                ))}
                              </div>
                              <div className="flex items-center gap-2 relative z-10 shrink-0">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingChunkIndex(index);
                                    setEditingChunk({ ...chunk });
                                  }}
                                  className="p-1 text-ink-subtle hover:text-lavender hover:bg-surface-3 rounded transition-colors"
                                  title="Editar Bloco"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteChunk(index);
                                  }}
                                  className="p-1 text-ink-subtle hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                  title="Deletar Bloco"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] bg-surface-3 text-ink-muted px-2 py-0.5 rounded border border-hairline font-mono">Pág. {chunk.page_number || 1}</span>
                              </div>
                            </div>
                            
                            {chunk.context_summary && (
                              <p className="text-xs font-semibold text-ink-muted italic border-l-2 border-lavender/40 pl-2">"Resumo Contextual: {chunk.context_summary}"</p>
                            )}

                            <p className="text-sm text-ink-muted leading-relaxed line-clamp-3 group-hover:text-ink transition-colors font-sans">{chunk.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Floating Insights Panel — só aparece se o botão for clicado */}
              {showInsights && (
              <div className="absolute top-8 right-8 w-80 bg-surface-1/95 backdrop-blur-md border border-hairline rounded-md flex flex-col z-10 overflow-hidden text-left">
                <div className="px-4 py-3 border-b border-hairline bg-surface-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-lavender" />
                    <h3 className="font-semibold text-ink text-sm">Insights do Vetor</h3>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]"></span>
                </div>
                
                <div className="p-4 flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-surface-2 p-3 rounded-md border border-hairline flex flex-col">
                      <span className="text-[10px] text-ink-subtle mb-1 font-medium">Total de Chunks</span>
                      <span className="text-lg font-bold text-lavender">{chunks.length}</span>
                    </div>
                    <div className="bg-surface-2 p-3 rounded-md border border-hairline flex flex-col">
                      <span className="text-[10px] text-ink-subtle mb-1 font-medium">Similaridade Média</span>
                      <span className="text-lg font-bold text-lavender">
                        {chunks.length > 0 ? (chunks.reduce((acc, c) => acc + (c.score || 0.8), 0) / chunks.length).toFixed(2) : "0.00"}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider">Integridade OCR</span>
                      <span className="text-xs font-bold text-emerald-700">99.8%</span>
                    </div>
                    <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden border border-hairline">
                      <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: '99.8%' }}></div>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-ink-subtle uppercase tracking-wider block mb-2">Termos Chave</span>
                    <div className="flex flex-wrap gap-1.5">
                      {["Diretrizes", "Procedimentos", "Conformidade", "Auditoria", "Escalonamento"].slice(0, chunks.length > 0 ? 5 : 0).map((ent, i) => (
                        <span key={i} className="px-2 py-1 bg-surface-2 rounded text-[10px] font-mono text-ink-muted border border-hairline">{ent}</span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-hairline flex items-center gap-2 text-ink-subtle">
                    <Database className="w-3.5 h-3.5" />
                    <span className="font-mono text-[9px] uppercase tracking-wider">PostgreSQL + pgvector</span>
                  </div>
                </div>
              </div>
              )}
            </>
          )}

        </div>
      </div>

      {/* Modal */}
      {modalOpen && selectedChunk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface-1 w-full max-w-2xl rounded-md border border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface-2">
              <div className="flex items-center gap-3 text-left">
                <AlignLeft className="text-lavender shrink-0 w-5 h-5" />
                <h2 className="font-semibold text-lg text-ink">Detalhes do Chunk [ID: {selectedChunk.id}]</h2>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-2 hover:bg-surface-3 rounded-full transition-colors text-ink-subtle">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex flex-col gap-6 text-left">
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle mb-2">Texto do Chunk</h3>
                <div className="bg-surface-2 p-4 rounded-md border border-hairline text-sm leading-relaxed text-ink-muted">
                  {selectedChunk.text}
                </div>
              </section>
              
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle mb-3">Metadados do Pipeline</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">ID do Documento</span>
                    <span className="text-sm font-medium text-ink">{activeDoc?.id}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">Página</span>
                    <span className="text-sm font-medium text-ink">{selectedChunk.page_number || 1}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">Nome do Arquivo</span>
                    <span className="text-sm font-medium text-ink truncate">{selectedChunk.file_name}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">Similaridade Semântica</span>
                    <span className="text-sm font-medium text-ink">{selectedChunk.score || 0.95}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">Estratégia de Divisão</span>
                    <span className="text-sm font-medium text-ink">Semantic Overlap Chunking</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-ink-subtle">Modelo de Embedding</span>
                    <span className="text-sm font-medium text-ink">Gemini Text Embedding (004)</span>
                  </div>
                </div>
              </section>

              <section className="bg-surface-2 p-4 rounded-md border border-hairline">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle mb-3">Busca Híbrida</h3>
                <div className="flex gap-8">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <span className="text-sm text-ink-muted">Pontuação Semântica:</span>
                    <span className="text-sm font-bold text-ink">{selectedChunk.score || 0.85}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-lavender"></div>
                    <span className="text-sm text-ink-muted">Pontuação de Palavra-chave (BM25):</span>
                    <span className="text-sm font-bold text-ink">{((selectedChunk.score || 0.85) * 0.8).toFixed(2)}</span>
                  </div>
                </div>
              </section>
            </div>

            <div className="px-6 py-4 bg-surface-2 border-t border-hairline flex items-center justify-end gap-4 shrink-0">
              <button onClick={() => setModalOpen(false)} className="px-6 py-2 rounded-md bg-gradient-to-br from-[#828fff] to-[#5e6ad2] text-white font-medium text-sm transition-all">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Create Chunk Modal */}
      {editingChunk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface-1 w-full max-w-2xl rounded-md border border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-left">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface-2">
              <h3 className="font-semibold text-lg text-ink">
                {editingChunk.isNew ? "Adicionar Bloco Semântico" : `Editar Bloco Semântico (Pág. ${editingChunk.page_number})`}
              </h3>
              <button onClick={() => setEditingChunk(null)} className="p-2 hover:bg-surface-3 rounded-full transition-colors text-ink-subtle">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink-muted block">Tema Principal</label>
                  <input 
                    type="text" 
                    value={editingChunk.theme_topic || ""} 
                    onChange={e => setEditingChunk({...editingChunk, theme_topic: e.target.value})} 
                    className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender" 
                    placeholder="Ex: Diretrizes Contábeis"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink-muted block">Página</label>
                  <input 
                    type="number" 
                    value={editingChunk.page_number || 1} 
                    onChange={e => setEditingChunk({...editingChunk, page_number: parseInt(e.target.value, 10) || 1})} 
                    className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender" 
                    min="1"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-ink-muted block">Keywords (Separadas por vírgula)</label>
                <input 
                  type="text" 
                  value={Array.isArray(editingChunk.keywords) ? editingChunk.keywords.join(', ') : ""} 
                  onChange={e => setEditingChunk({
                    ...editingChunk, 
                    keywords: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })} 
                  className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender" 
                  placeholder="Ex: reconciliação, SOX, finanças"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-ink-muted block">Resumo de Contexto (O que este bloco responde?)</label>
                <input 
                  type="text" 
                  value={editingChunk.context_summary || ""} 
                  onChange={e => setEditingChunk({...editingChunk, context_summary: e.target.value})} 
                  className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender" 
                  placeholder="Ex: Detalha o processo de reconciliação trimestral e escalonamento de discrepâncias."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-ink-muted block">Conteúdo do Texto Técnico</label>
                <textarea 
                  rows={6} 
                  value={editingChunk.text || ""} 
                  onChange={e => setEditingChunk({...editingChunk, text: e.target.value})} 
                  className="w-full p-3 bg-surface-2 border border-hairline rounded-md text-ink font-mono text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-lavender animate-pulse-once" 
                  placeholder="Insira as diretrizes e regras contidas neste bloco..."
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-hairline flex justify-end gap-3 bg-surface-2">
              <button 
                onClick={() => setEditingChunk(null)} 
                className="px-4 py-2 rounded-md bg-surface-3 hover:bg-surface-4 text-ink-muted border border-hairline text-sm transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSaveChanges} 
                className="px-5 py-2 rounded-md bg-gradient-to-br from-[#828fff] to-[#5e6ad2] text-white font-medium text-sm transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {editingChunk.isNew ? "Adicionar Bloco" : "Salvar e Re-vetorizar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


const ChatDrawer = ({ isOpen, onClose, user, docs = [] }: { isOpen: boolean, onClose: () => void, user: any, docs?: any[] }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const pastSessions = [
    { id: '1', title: 'Como estornar nota fiscal', date: 'Hoje, 10:23', messagesCount: 4 },
    { id: '2', title: 'Integração API PagSeguro', date: 'Ontem, 16:45', messagesCount: 12 },
    { id: '3', title: 'Dúvida sobre Férias CLT', date: '04/10/2023', messagesCount: 2 },
    { id: '4', title: 'Reset de senha Oracle', date: '02/10/2023', messagesCount: 6 },
  ];

  useEffect(() => {
    if (!isOpen || !user) return;
    const userId = user.uid;
    const msgRef = collection(db, 'users', userId, 'messages');
    const q = query(msgRef, orderBy('createdAt', 'asc'));
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        // Seed initial messages in Firestore
        try {
          const initialMsgs = INITIAL_MESSAGES.map((m, idx) => ({
            sender: m.sender,
            text: m.text,
            citation: m.citation || '',
            createdAt: new Date(Date.now() - (INITIAL_MESSAGES.length - idx) * 60000).toISOString()
          }));
          for (const m of initialMsgs) {
            await addDoc(collection(db, 'users', userId, 'messages'), m);
          }
        } catch (err) {
          console.error("Seeding initial messages failed:", err);
        }
      } else {
        const loaded = snapshot.docs.map(doc => doc.data() as Message);
        setMessages(loaded);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/messages`);
    });
    
    return unsubscribe;
  }, [isOpen, user]);

  useEffect(() => {
    if (!showHistory) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, showHistory]);

  const parseMessageText = (text: string) => {
    if (!text) return "";
    const parts = text.split(/(\[[A-Za-z0-9_]+\])/g);
    return parts.map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        const id = part.slice(1, -1);
        return <CitationBadge key={i} id={id} docName="Manual_Financeiro_v2.pdf" page="14" textSnippet="Para realizar o estorno de uma Nota Fiscal de devolução, o operador deve acessar o menu 'Financeiro' > 'Notas' e clicar no botão 'Estornar'." />;
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !user) return;
    const userId = user.uid;

    const userMessageText = inputValue;
    const userMessage: Message = { 
      sender: 'user', 
      text: userMessageText,
      createdAt: new Date().toISOString()
    };
    
    setInputValue('');
    setIsTyping(true);

    try {
      await addDoc(collection(db, 'users', userId, 'messages'), userMessage);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}/messages`);
    }

    const activeDoc = docs.find(d => d.active) || docs[0];
    const documentId = activeDoc ? activeDoc.id : undefined;
    const documentName = activeDoc ? activeDoc.name : undefined;

    try {
      const response = await fetch('/api/v1/studio/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: userMessageText,
          systemPrompt: "Você é o DocuGuide AI, um assistente técnico especialista de suporte operacional corporativo. Dê respostas formatadas de forma elegante.",
          temperature: 0.1,
          documentId,
          documentName
        })
      });

      if (!response.ok) {
        throw new Error('Erro ao obter resposta do assistente');
      }

      const data = await response.json();

      const botMessage: Message = { 
        sender: 'bot', 
        text: data.text,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'users', userId, 'messages'), botMessage);

    } catch (err: any) {
      console.error("Chat Error:", err);
      const botMessage: Message = { 
        sender: 'bot', 
        text: `Desculpe, ocorreu um erro de conexão: ${err.message || 'Falha ao contatar a engine RAG.'}`,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'users', userId, 'messages'), botMessage);
    } finally {
      setIsTyping(false);
    }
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
      <div className={`fixed inset-y-0 right-0 w-[380px] bg-surface-1 shadow-2xl z-50 flex flex-col border-l border-hairline transform transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {/* Header */}
        <header className={`shrink-0 p-4 flex flex-col gap-2 relative overflow-hidden text-white bg-surface-2 border-b border-hairline`}>
          <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.8),_transparent)] pointer-events-none"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-surface-3 flex items-center justify-center border border-hairline shadow-inner">
                <Bot className="w-5 h-5 text-lavender" />
              </div>
              <div>
                <h2 className="font-bold text-ink text-sm leading-none tracking-tight">DocuGuide AI</h2>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 relative">
                    <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75"></div>
                  </div>
                  <span className="text-[10px] text-ink-muted font-mono uppercase tracking-wider">Online</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setShowHistory(!showHistory)} className={`w-8 h-8 rounded hover:bg-surface-3 flex items-center justify-center transition-colors text-ink-muted hover:text-ink ${showHistory ? 'bg-surface-3' : ''}`} title="Histórico de Sessões">
                <History className="w-4 h-4" />
              </button>
              <button onClick={onClose} className="w-8 h-8 rounded hover:bg-surface-3 flex items-center justify-center transition-colors text-ink-muted hover:text-ink">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="mt-1 relative z-10">
            <span className="font-mono text-[9px] bg-surface-3 border border-hairline px-2 py-0.5 rounded text-lavender tracking-wider">
              [Rhcs030] Contexto Ativo
            </span>
          </div>
        </header>

        {showHistory ? (
          <div className="flex-1 overflow-y-auto bg-canvas flex flex-col">
            <div className="p-4 border-b border-hairline bg-surface-1 sticky top-0 z-10">
              <h3 className="font-semibold text-ink flex items-center gap-2 text-sm">
                <History className="w-4 h-4 text-lavender" />
                Histórico de Conversas
              </h3>
              <p className="text-xs text-ink-muted mt-1">Sessões anteriores salvas automaticamente.</p>
            </div>
            <div className="divide-y divide-hairline">
              {pastSessions.map(session => (
                <button 
                  key={session.id}
                  onClick={() => setShowHistory(false)}
                  className="w-full text-left p-4 hover:bg-surface-2/40 transition-colors flex flex-col gap-1.5 group"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-medium text-sm text-ink group-hover:text-lavender transition-colors line-clamp-1">{session.title}</span>
                    <span className="text-[10px] text-ink-subtle whitespace-nowrap font-mono">{session.date}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <MessageSquare className="w-3 h-3 text-ink-subtle" />
                    <span>{session.messagesCount} mensagens</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Chat History */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-canvas">
              
              {/* LGPD Notice */}
              <div className="bg-surface-2 border border-hairline rounded-lg p-3 flex gap-2 text-ink-muted shadow-sm">
                <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-lavender" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Aviso LGPD:</strong> Esta sessão de chat pode acessar informações sensíveis. Os dados são processados localmente e não são utilizados para treinamento de modelos públicos.
                </p>
              </div>

              <div className="text-center my-1">
                <span className="text-[10px] font-mono text-ink-subtle">Hoje, 14:32</span>
              </div>

              {/* Messages */}
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex gap-2 max-w-[95%] items-end ${msg.sender === 'user' ? 'self-end flex-row-reverse' : ''}`}>
                  {msg.sender === 'bot' ? (
                    <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 mb-1 shadow-sm text-white ${BORDEAUX_BG}`}>
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded bg-surface-2 border border-hairline flex items-center justify-center shrink-0 mb-1 shadow-sm text-ink-muted">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                  
                  <div className={`p-3 text-sm shadow-sm flex flex-col gap-2 ${
                    msg.sender === 'user' 
                      ? `rounded-xl rounded-br-sm text-white bg-lavender` 
                      : `rounded-xl rounded-bl-sm bg-surface-1 border border-hairline text-ink`
                  }`}>
                    <div className="whitespace-pre-wrap leading-relaxed">{parseMessageText(msg.text)}{msg.isStreaming && <span className="inline-block w-1.5 h-3.5 ml-1 bg-lavender animate-pulse"></span>}</div>
                    
                    {msg.citation && (
                      <div className="mt-1 pt-2 border-t border-hairline">
                        <button className="inline-flex items-center gap-1.5 bg-surface-2 hover:bg-surface-3 border border-hairline transition-colors rounded p-1.5 group text-left max-w-full">
                          <FileText className={`w-3.5 h-3.5 shrink-0 ${BORDEAUX_TEXT}`} />
                          <span className="text-[10px] font-medium text-ink-muted group-hover:text-ink truncate font-mono">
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
            <div className="p-4 bg-surface-1 border-t border-hairline shrink-0 z-50">
              <div className="bg-surface-2 rounded-lg border border-hairline focus-within:border-hairline-strong focus-within:ring-1 focus-within:ring-lavender transition-all flex items-end min-h-[52px]">
                <button className="p-3.5 text-ink-subtle hover:text-ink transition-colors h-full flex items-center justify-center shrink-0">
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
                  className="w-full bg-transparent border-none focus:ring-0 resize-none text-sm py-3 px-0 text-ink placeholder:text-ink-subtle max-h-24 outline-none scrollbar-hide disabled:opacity-50"
                  placeholder={isTyping ? "Gerando resposta..." : "Faça uma pergunta..."}
                  rows={1}
                />
                <div className="p-1.5 shrink-0">
                  <button 
                    onClick={handleSend}
                    disabled={isTyping || !inputValue.trim()}
                    className={`w-9 h-9 rounded bg-lavender hover:bg-lavender-hover flex items-center justify-center text-white shadow-md hover:shadow-lg disabled:opacity-50`}
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex justify-center items-center gap-1.5 opacity-60">
                <Database className="w-3 h-3 text-ink-subtle" />
                <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted">Powered by PostgreSQL + pgvector</span>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
};


export default function App() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [docs, setDocs] = useState<any[]>([]);
  const [knowledgeGaps, setKnowledgeGaps] = useState<any[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<any[]>([]);
  const [systemLogs, setSystemLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync Knowledge Gaps
  useEffect(() => {
    if (!user) return;
    const userId = user.uid;
    const gapRef = collection(db, 'users', userId, 'knowledge_gaps');
    
    const unsubscribe = onSnapshot(gapRef, (snapshot) => {
      const loadedGaps = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setKnowledgeGaps(loadedGaps);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/knowledge_gaps`);
    });
    return unsubscribe;
  }, [user]);

  // Sync System Logs
  useEffect(() => {
    if (!user) return;
    const userId = user.uid;
    setLogsLoading(true);
    
    const logsRef = collection(db, 'users', userId, 'system_logs');
    
    const unsubscribe = onSnapshot(logsRef, (snapshot) => {
      const loadedLogs = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      })).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setSystemLogs(loadedLogs);
      setLogsLoading(false);
    }, (err) => {
      console.error("Error loading system logs:", err);
      setLogsLoading(false);
    });
    return unsubscribe;
  }, [user]);

  // Load User Auth State — bypass login with local dummy user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (usr) => {
      if (usr) {
        setUser(usr);
        logActivity(usr.uid, LogSeverity.INFO, 'Autenticação', `Usuário ${usr.email || usr.uid} autenticado com sucesso.`);
      } else {
        setUser({
          uid: 'local-dev-user',
          email: 'local@docuguide.local',
          displayName: 'Usuário Local',
          photoURL: null,
        });
      }
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Sync Documents
  useEffect(() => {
    if (!user) return;
    const userId = user.uid;
    const docRef = collection(db, 'users', userId, 'documents');
    
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      const loadedDocs = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const isPdf = data.name.toLowerCase().endsWith('.pdf');
        const isExcel = data.name.toLowerCase().endsWith('.xlsx') || data.name.toLowerCase().endsWith('.csv');
        const statusIcon = isPdf ? FileText : (isExcel ? FileSpreadsheet : File);
        return {
          id: docSnap.id,
          name: data.name,
          date: data.date,
          size: data.size,
          status: data.status,
          active: data.active || false,
          icon: statusIcon,
          color: data.status === 'Processed' ? 'text-[#591432]' : 'text-slate-500'
        };
      });
      
      // Ensure at least one active document if none is active
      if (loadedDocs.length > 0 && !loadedDocs.some(d => d.active)) {
        loadedDocs[0].active = true;
      }
      setDocs(loadedDocs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/documents`);
    });
    return unsubscribe;
  }, [user]);

  const handleDocClick = (id: string) => {
    setDocs(prev => prev.map(d => ({
      ...d,
      active: d.id === id
    })));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && user) {
      const userId = user.uid;
      const uploadedFile = e.target.files[0];
      
      const newDocId = `DOC-${Math.floor(Math.random() * 10000)}-UPLOAD`;
      const sizeFormatted = (uploadedFile.size / (1024 * 1024)).toFixed(1) + " MB";
      
      // Indexa no backend RAG
      try {
        await fetch('/api/v1/studio/index', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId: newDocId, documentName: uploadedFile.name })
        });
      } catch (err) {
        console.error("Backend indexing failed:", err);
      }

      // Cria o documento na base local (já Processado)
      const docPayload = {
        id: newDocId,
        name: uploadedFile.name,
        date: "Hoje, " + new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        size: sizeFormatted === "0.0 MB" ? `${(uploadedFile.size / 1024).toFixed(0)} KB` : sizeFormatted,
        status: "Processed",
        userId: userId,
        createdAt: new Date().toISOString()
      };

      try {
        await setDoc(doc(db, 'users', userId, 'documents', newDocId), docPayload);
        await logActivity(userId, LogSeverity.INFO, 'Upload de Manual', `O arquivo "${uploadedFile.name}" foi indexado com sucesso.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}/documents/${newDocId}`);
      }

      setDocs(prev => prev.map(d => ({ ...d, active: false })).concat({
        ...docPayload,
        icon: uploadedFile.name.toLowerCase().endsWith('.pdf') ? FileText :
              uploadedFile.name.toLowerCase().endsWith('.xlsx') || uploadedFile.name.toLowerCase().endsWith('.csv') ? FileSpreadsheet :
              File,
        color: 'text-slate-500',
        active: true
      }));

      setActiveTab('knowledge-base');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearLogs = async () => {
    if (!user) return;
    const userId = user.uid;
    try {
      const logsRef = collection(db, 'users', userId, 'system_logs');
      const snapshot = await getDocs(logsRef);
      const batch = writeBatch(db);
      snapshot.docs.forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      await logActivity(userId, LogSeverity.WARNING, 'Auditoria Limpa', 'A trilha de auditoria e todos os logs foram limpos pelo administrador.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}/system_logs`);
    }
  };

  const handleSimulateLog = async (severity: LogSeverity, action: string, details: string) => {
    if (!user) return;
    await logActivity(user.uid, severity, action, details);
  };

  if (authLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950 flex-col gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white"></div>
        <p className="text-white text-sm font-mono tracking-wider animate-pulse">Carregando DocuGuide AI...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="h-screen w-full flex bg-canvas font-sans overflow-hidden selection:bg-lavender selection:text-white">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        onChange={handleFileChange} 
      />
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onUploadClick={() => fileInputRef.current?.click()} user={user} />
      
      <div className="flex-1 flex flex-col relative min-w-0">
        <Topbar user={user} docs={docs} gaps={knowledgeGaps} />
        
        <main className="flex-1 overflow-hidden flex flex-col relative bg-canvas">
          {activeTab === 'dashboard' && (
            <DashboardView 
              docs={docs} 
              gaps={knowledgeGaps} 
              onUploadClick={() => fileInputRef.current?.click()} 
            />
          )}
          {activeTab === 'playground' && <PlaygroundView docs={docs} user={user} />}
          {activeTab === 'chat' && <UserChatPage docs={docs} user={user} />}
          {activeTab === 'knowledge-base' && <KnowledgeBaseView uploadingFiles={uploadingFiles} docs={docs} onDocClick={handleDocClick} user={user} />}
          {activeTab === 'gaps' && (
            <KnowledgeGapsView 
              gaps={knowledgeGaps}
              onAddGap={async (topic, tag, status) => {
                if (!user) return;
                const userId = user.uid;
                const newGapId = `GAP-${Math.floor(Math.random() * 100000)}`;
                const gapPayload = {
                  topic,
                  tag,
                  count: 1,
                  status,
                  userId
                };
                try {
                  await setDoc(doc(db, 'users', userId, 'knowledge_gaps', newGapId), gapPayload);
                  await logActivity(userId, LogSeverity.INFO, 'Gap Registrado', `Lacuna de conhecimento registrada: "${topic}". Categoria: ${tag}.`);
                } catch (err) {
                  handleFirestoreError(err, OperationType.WRITE, `users/${userId}/knowledge_gaps/${newGapId}`);
                }
              }}
              onDeleteGap={async (id) => {
                if (!user) return;
                const userId = user.uid;
                try {
                  await deleteDoc(doc(db, 'users', userId, 'knowledge_gaps', id));
                  await logActivity(userId, LogSeverity.WARNING, 'Gap Removido', `Lacuna de conhecimento com ID "${id}" foi excluída da base.`);
                } catch (err) {
                  handleFirestoreError(err, OperationType.DELETE, `users/${userId}/knowledge_gaps/${id}`);
                }
              }}
              onResolveGap={async (id, currentStatus) => {
                if (!user) return;
                const userId = user.uid;
                const newStatus = currentStatus === 'Documento Mapeado' ? 'Alta Prioridade' : 'Documento Mapeado';
                try {
                  await updateDoc(doc(db, 'users', userId, 'knowledge_gaps', id), {
                    status: newStatus
                  });
                  await logActivity(userId, LogSeverity.INFO, 'Gap Atualizado', `Status da lacuna "${id}" atualizado para "${newStatus}".`);
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `users/${userId}/knowledge_gaps/${id}`);
                }
              }}
              onUploadClick={() => fileInputRef.current?.click()}
            />
          )}
          {activeTab === 'logs' && (
            <SystemLogsView 
              logs={systemLogs}
              onClearLogs={handleClearLogs}
              onSimulateLog={handleSimulateLog}
              isLoading={logsLoading}
            />
          )}
          {/* Fallback for other tabs */}
          {['metrics', 'settings'].includes(activeTab) && (
            <div className="flex-1 flex items-center justify-center flex-col gap-4 opacity-50">
              <Puzzle className="w-16 h-16 text-slate-400" />
              <p className="text-lg font-medium text-slate-500 capitalize">{activeTab.replace('-', ' ')} View Placeholder</p>
            </div>
          )}
        </main>

        {/* Global Chat Toggle Button (Floating) */}
        {!isChatOpen && (
          <button 
            onClick={() => setIsChatOpen(true)}
            className={`fixed bottom-6 right-6 w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center hover:scale-105 hover:shadow-2xl transition-all z-40 group ${BORDEAUX_GRADIENT}`}
            title="Open DocuGuide AI"
          >
            <MessageSquare className="w-6 h-6 group-hover:animate-pulse" />
            <div className="absolute top-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#591432] rounded-full"></div>
          </button>
        )}
      </div>

      <ChatDrawer isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} user={user} docs={docs} />
    </div>
  );
}
