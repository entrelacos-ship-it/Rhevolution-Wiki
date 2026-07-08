import React, { useState } from 'react';
import { 
  Terminal, 
  Search, 
  Download, 
  Trash2, 
  AlertCircle, 
  Info, 
  AlertTriangle, 
  Clock, 
  FileSpreadsheet, 
  FileCode, 
  Play, 
  RefreshCw 
} from 'lucide-react';
import { LogSeverity, SystemLog } from '../../lib/firebase';

interface SystemLogsViewProps {
  logs: SystemLog[];
  onClearLogs: () => Promise<void>;
  onSimulateLog: (severity: LogSeverity, action: string, details: string) => Promise<void>;
  isLoading: boolean;
}

export default function SystemLogsView({
  logs = [],
  onClearLogs,
  onSimulateLog,
  isLoading
}: SystemLogsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  // Filter logs based on query and severity
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSeverity = severityFilter === 'all' || log.severity === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  // Export as JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `auditoria_logs_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setExportDropdownOpen(false);
  };

  // Export as CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Data/Hora', 'Gravidade', 'Ação', 'Detalhes'];
    const rows = filteredLogs.map(log => [
      log.id || '',
      log.timestamp,
      log.severity.toUpperCase(),
      `"${log.action.replace(/"/g, '""')}"`,
      `"${log.details.replace(/"/g, '""')}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", url);
    downloadAnchor.setAttribute("download", `auditoria_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setExportDropdownOpen(false);
  };

  const getSeverityIcon = (severity: LogSeverity) => {
    switch (severity) {
      case LogSeverity.ERROR:
        return <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />;
      case LogSeverity.WARNING:
        return <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />;
      case LogSeverity.INFO:
      default:
        return <Info className="w-4 h-4 text-sky-400 shrink-0" />;
    }
  };

  const getSeverityBadgeClass = (severity: LogSeverity) => {
    switch (severity) {
      case LogSeverity.ERROR:
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      case LogSeverity.WARNING:
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case LogSeverity.INFO:
      default:
        return 'bg-sky-500/10 text-sky-400 border border-sky-500/20';
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-canvas text-ink overflow-y-auto">
      <div className="p-8 max-w-6xl mx-auto w-full space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
              <Terminal className="h-6 w-6 text-lavender animate-pulse" />
              Logs de Auditoria e Sistema
            </h1>
            <p className="text-ink-muted text-sm mt-1">
              Monitore logs de atividades, erros de indexação RAG e auditoria geral em tempo real.
            </p>
          </div>

          <div className="flex items-center gap-3 relative shrink-0">
            {/* Simulation/Quick Adds for testability */}
            <div className="flex items-center gap-1.5 bg-surface-1 border border-hairline p-1.5 rounded-lg text-xs">
              <span className="text-ink-subtle font-medium ml-1">Simular:</span>
              <button 
                onClick={() => onSimulateLog(LogSeverity.INFO, 'Consulta Playground', 'Busca realizada pelo usuário Mariana no Chat corporativo.')}
                className="px-2 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 font-semibold transition-colors"
                title="Simular INFO log"
              >
                + INFO
              </button>
              <button 
                onClick={() => onSimulateLog(LogSeverity.WARNING, 'Documento Sem Metadados', 'O arquivo "Politicas_RH_2025.pdf" foi processado sem tags opcionais.')}
                className="px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-semibold transition-colors"
                title="Simular AVISO log"
              >
                + AVISO
              </button>
              <button 
                onClick={() => onSimulateLog(LogSeverity.ERROR, 'Falha de Indexação', 'Falha ao conectar na API de vetores para o arquivo indexador "Backup_Oracle.pdf".')}
                className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-semibold transition-colors"
                title="Simular ERRO log"
              >
                + ERRO
              </button>
            </div>

            {/* Clear logs */}
            <button 
              onClick={onClearLogs}
              disabled={logs.length === 0}
              className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-1 hover:bg-surface-2 border border-hairline text-xs font-semibold text-rose-400 hover:text-rose-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar Logs
            </button>

            {/* Export Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                disabled={filteredLogs.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#5e6ad2] hover:bg-[#828fff] text-white text-xs font-semibold shadow transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar Logs
              </button>

              {exportDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setExportDropdownOpen(false)}></div>
                  <div className="absolute right-0 mt-2 w-48 bg-surface-1 border border-hairline rounded-lg shadow-xl py-1 z-20 text-sm animate-in fade-in slide-in-from-top-1">
                    <button 
                      onClick={handleExportCSV}
                      className="w-full text-left px-4 py-2 hover:bg-surface-2 text-ink flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                      Exportar para CSV
                    </button>
                    <button 
                      onClick={handleExportJSON}
                      className="w-full text-left px-4 py-2 hover:bg-surface-2 text-ink flex items-center gap-2"
                    >
                      <FileCode className="w-4 h-4 text-sky-500" />
                      Exportar para JSON
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Search & Severity Filters */}
        <div className="bg-surface-1 border border-hairline rounded-lg p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por ação, detalhes ou erros..." 
              className="pl-9 pr-4 py-2 bg-surface-2 border border-hairline rounded-md text-ink text-xs placeholder:text-ink-subtle focus:outline-none focus:border-hairline-strong w-full"
            />
          </div>

          <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'Todos os Níveis' },
              { id: LogSeverity.INFO, label: 'Info' },
              { id: LogSeverity.WARNING, label: 'Avisos' },
              { id: LogSeverity.ERROR, label: 'Erros' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSeverityFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-all shrink-0 ${
                  severityFilter === tab.id 
                    ? 'bg-[#5e6ad2]/10 border-[#5e6ad2] text-lavender' 
                    : 'bg-surface-2 border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audit Trail Logs Table */}
        <div className="bg-surface-1 border border-hairline rounded-lg overflow-hidden shadow-sm">
          <div className="p-4 border-b border-hairline bg-surface-2/30 flex justify-between items-center">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <Terminal className="w-4 h-4 text-ink-subtle" />
              Auditoria de Tráfego e Performance RAG
            </h2>
            <span className="text-[10px] font-mono text-ink-subtle uppercase">
              Exibindo {filteredLogs.length} de {logs.length} logs
            </span>
          </div>

          {isLoading ? (
            <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-lavender animate-spin" />
              <p className="text-xs text-ink-muted font-mono">Conectando ao Firestore...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center justify-center gap-3">
              <Terminal className="w-10 h-10 text-ink-subtle/40 mb-2" />
              <p className="font-semibold text-ink text-sm">Nenhum log encontrado</p>
              <p className="text-xs text-ink-muted max-w-sm">
                Use os botões de simulação rápidos no cabeçalho ou faça transações no sistema para produzir entradas de auditoria reais.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-2/60 text-[10px] text-ink-subtle uppercase tracking-wider font-bold border-b border-hairline">
                    <th className="py-3 px-5 w-1/5">Timestamp</th>
                    <th className="py-3 px-5 w-16">Nível</th>
                    <th className="py-3 px-5 w-1/4">Ação</th>
                    <th className="py-3 px-5">Detalhes da Execução</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-xs font-mono">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-2/20 transition-colors">
                      <td className="py-3.5 px-5 text-ink-subtle whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-ink-subtle" />
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getSeverityBadgeClass(log.severity)}`}>
                          <span className="mr-1">{getSeverityIcon(log.severity)}</span>
                          {log.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-bold text-ink whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3.5 px-5 text-ink-muted leading-relaxed break-all">
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Informative Footer Box */}
        <div className="bg-surface-2/20 border border-hairline rounded-lg p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-lavender shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-ink">Política de Segurança e Trilha de Auditoria</h4>
            <p className="text-[11px] text-ink-muted leading-relaxed">
              Todos os logs de auditoria acima são registrados com segurança e em conformidade com as diretrizes da LGPD (Lei Geral de Proteção de Dados) no Brasil. Nenhuma informação de consulta privada é compartilhada publicamente.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
