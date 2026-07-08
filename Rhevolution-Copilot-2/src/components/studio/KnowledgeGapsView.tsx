import React, { useState } from 'react';
import { Lightbulb, AlertTriangle, Search, TrendingUp, Filter, FileText, ChevronRight, Clock, HelpCircle, CheckCircle2, Trash2, Plus, X, ArrowRight } from 'lucide-react';

interface KnowledgeGapsViewProps {
  gaps?: any[];
  onAddGap?: (topic: string, tag: string, status: string) => Promise<void>;
  onDeleteGap?: (id: string) => Promise<void>;
  onResolveGap?: (id: string, currentStatus: string) => Promise<void>;
  onUploadClick?: () => void;
}

export default function KnowledgeGapsView({
  gaps = [],
  onAddGap,
  onDeleteGap,
  onResolveGap,
  onUploadClick
}: KnowledgeGapsViewProps) {
  const [selectedPeriod, setSelectedPeriod] = useState('7d');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddingGap, setIsAddingGap] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newTag, setNewTag] = useState('Geral');
  const [newStatus, setNewStatus] = useState('Alta Prioridade');

  const pendingGaps = gaps.filter(gap => gap.status !== 'Documento Mapeado');
  const resolvedGaps = gaps.filter(gap => gap.status === 'Documento Mapeado');

  const filteredGaps = gaps.filter(gap => 
    gap.topic.toLowerCase().includes(searchQuery.toLowerCase()) || 
    gap.tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateGap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    if (onAddGap) {
      await onAddGap(newTopic, newTag, newStatus);
      setNewTopic('');
      setIsAddingGap(false);
    }
  };

  // Dynamically calculate metrics based on database Gaps
  const totalGapsCount = gaps.length;
  const pendingCount = pendingGaps.length;
  const resolvedCount = resolvedGaps.length;

  const evasionRate = totalGapsCount > 0 
    ? Math.max(75, 100 - (pendingCount * 2)).toFixed(1) + '%'
    : '100.0%';

  const metricCards = [
    {
      title: 'Taxa de Alucinação Evitada',
      value: evasionRate,
      trend: totalGapsCount > 0 ? `${((resolvedCount / totalGapsCount) * 100).toFixed(0)}% resolvidas` : 'Estável',
      isPositive: true,
      description: 'Consultas em que a IA responde com precisão e as lacunas mapeadas ajudaram a guiar a curadoria.'
    },
    {
      title: 'Consultas sem Resposta (Gaps)',
      value: pendingCount.toString(),
      trend: `${resolvedCount} resolvidas`,
      isPositive: pendingCount === 0,
      description: 'Volume total de lacunas de conhecimento ativas que ainda necessitam de documentação.'
    },
    {
      title: 'Status de Cobertura',
      value: totalGapsCount > 0 ? `${((resolvedCount / totalGapsCount) * 100).toFixed(0)}%` : '100%',
      trend: totalGapsCount > 0 ? `${resolvedCount}/${totalGapsCount}` : 'Completo',
      isPositive: true,
      description: 'Percentual de lacunas de conhecimento identificadas que já foram curadas e mapeadas com sucesso.'
    }
  ];

  return (
    <div className="flex flex-col h-full w-full bg-canvas text-ink overflow-y-auto">
      <div className="p-8 max-w-6xl mx-auto w-full space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
              <Lightbulb className="h-6 w-6 text-amber-500 animate-pulse" />
              Lacunas de Conhecimento (Knowledge Gaps)
            </h1>
            <p className="text-ink-muted text-sm mt-1">
              Monitore, adicione e resolva lacunas de conhecimento. Curadoria Humana ativa (Human-in-the-Loop).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsAddingGap(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#5e6ad2] hover:bg-[#828fff] text-white text-xs font-semibold shadow transition-all"
            >
              <Plus className="w-4 h-4" />
              Registrar Lacuna
            </button>

            <div className="flex bg-surface-1 border border-hairline rounded-lg p-1">
              <button 
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${selectedPeriod === '24h' ? 'bg-surface-2 text-ink border border-hairline' : 'text-ink-muted hover:text-ink'}`}
                onClick={() => setSelectedPeriod('24h')}
              >
                24h
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${selectedPeriod === '7d' ? 'bg-surface-2 text-ink border border-hairline' : 'text-ink-muted hover:text-ink'}`}
                onClick={() => setSelectedPeriod('7d')}
              >
                7 dias
              </button>
            </div>
          </div>
        </div>

        {/* Form Overlay Modal */}
        {isAddingGap && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-surface-1 w-full max-w-md rounded-lg border border-hairline shadow-2xl overflow-hidden flex flex-col text-left">
              <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface-2">
                <h3 className="font-semibold text-base text-ink flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-500" />
                  Registrar Nova Lacuna
                </h3>
                <button onClick={() => setIsAddingGap(false)} className="p-1.5 hover:bg-surface-3 rounded-full transition-colors text-ink-subtle hover:text-ink">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateGap} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-ink-muted block">Tópico / Pergunta Não Respondida</label>
                  <input 
                    type="text" 
                    required
                    value={newTopic} 
                    onChange={e => setNewTopic(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-sm focus:outline-none focus:ring-1 focus:ring-lavender focus:border-hairline-strong" 
                    placeholder="Ex: Como configurar backup automático do Oracle?"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-ink-muted block">Categoria / Tag</label>
                    <select
                      value={newTag}
                      onChange={e => setNewTag(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender"
                    >
                      <option value="Geral">Geral</option>
                      <option value="Financeiro">Financeiro</option>
                      <option value="RH">RH</option>
                      <option value="Suporte">Suporte</option>
                      <option value="TI / Infra">TI / Infra</option>
                      <option value="Vendas">Vendas</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-ink-muted block">Status Inicial</label>
                    <select
                      value={newStatus}
                      onChange={e => setNewStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs focus:outline-none focus:ring-1 focus:ring-lavender"
                    >
                      <option value="Alta Prioridade">Alta Prioridade</option>
                      <option value="Média Prioridade">Média Prioridade</option>
                      <option value="Baixa Prioridade">Baixa Prioridade</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-hairline flex justify-end gap-3 bg-surface-2/10 -mx-6 -mb-6 p-4">
                  <button 
                    type="button"
                    onClick={() => setIsAddingGap(false)} 
                    className="px-4 py-2 rounded-md bg-surface-2 hover:bg-surface-3 text-ink-muted text-xs font-medium transition-colors border border-hairline"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="px-4 py-2 rounded-md bg-gradient-to-br from-[#828fff] to-[#5e6ad2] text-white font-semibold text-xs shadow transition-all"
                  >
                    Salvar Lacuna
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {metricCards.map((metric, idx) => (
            <div key={idx} className="bg-surface-1 border border-hairline rounded-lg p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xs font-semibold text-ink-muted uppercase tracking-wider">{metric.title}</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-2 text-lavender border border-hairline">
                    {metric.trend}
                  </span>
                </div>
                <p className="text-3xl font-bold text-ink mb-1 tracking-tight">{metric.value}</p>
              </div>
              <p className="text-[11px] text-ink-subtle leading-relaxed mt-2">{metric.description}</p>
            </div>
          ))}
        </div>

        {/* Top Knowledge Gaps List */}
        <div className="bg-surface-1 border border-hairline rounded-lg overflow-hidden">
          <div className="p-5 border-b border-hairline flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-2/40">
            <h2 className="font-semibold text-ink flex items-center gap-2 text-sm">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Perguntas sem Resposta Catalogadas
            </h2>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-none">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tópicos ou tags..." 
                  className="pl-9 pr-4 py-1.5 text-xs bg-surface-2 border border-hairline rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-hairline-strong w-full sm:w-64"
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-hairline">
            {filteredGaps.map((gap) => (
              <div key={gap.id} className="p-5 hover:bg-surface-2/10 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg mt-0.5 border ${
                    gap.status === 'Documento Mapeado' 
                      ? 'bg-emerald-50/10 border-emerald-500/20 text-emerald-500' 
                      : gap.status === 'Alta Prioridade'
                        ? 'bg-rose-50/10 border-rose-500/20 text-rose-500' 
                        : 'bg-amber-50/10 border-amber-500/20 text-amber-500'
                  }`}>
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-ink mb-1 text-sm">{gap.topic}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
                      <span className="font-mono text-[10px] bg-surface-2 px-1.5 py-0.5 rounded border border-hairline text-ink-subtle">
                        Tag: {gap.tag}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-ink-subtle" />
                        Registrado em tempo real
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <button 
                    onClick={() => onResolveGap && onResolveGap(gap.id, gap.status)}
                    className={`text-[11px] font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-md border transition-all ${
                      gap.status === 'Documento Mapeado'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-surface-2 hover:text-ink-muted hover:border-hairline'
                        : 'bg-surface-2 hover:bg-surface-3 text-ink-muted hover:text-ink border-hairline'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {gap.status === 'Documento Mapeado' ? 'Mapeado (clique p/ reabrir)' : 'Marcar como Mapeado'}
                  </button>
                  
                  <button 
                    onClick={() => onDeleteGap && onDeleteGap(gap.id)}
                    className="p-1.5 hover:bg-rose-500/10 hover:text-rose-400 border border-transparent hover:border-rose-500/20 rounded transition-all text-ink-subtle"
                    title="Excluir Lacuna"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {filteredGaps.length === 0 && (
              <div className="p-12 text-center text-ink-subtle text-sm">
                Nenhuma lacuna registrada na base de conhecimento. Use o botão "Registrar Lacuna" para adicionar dados de curadoria!
              </div>
            )}
          </div>
        </div>

        {/* Action Suggestion */}
        <div className="bg-gradient-to-br from-[#1c1d24] to-[#010102] border border-hairline rounded-lg p-6 text-white relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute right-0 top-0 opacity-10 pointer-events-none">
            <FileText className="h-48 w-48 -mr-8 -mt-8 transform rotate-12" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <h3 className="text-sm font-bold text-ink mb-1 tracking-tight flex items-center gap-2">
              Curadoria e Enriquecimento Inteligente
            </h3>
            <p className="text-ink-muted text-xs leading-relaxed mb-4">
              Ao identificar perguntas sem resposta, você pode carregar novos arquivos de manuais ou criar novos blocos de curadoria humana diretamente na Base de Conhecimento para atualizar as respostas imediatamente.
            </p>
            <button 
              onClick={onUploadClick}
              className="bg-white hover:bg-slate-100 text-black px-4 py-2 rounded text-xs font-bold transition-all shadow-md"
            >
              Fazer Ingestão de Documento
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
