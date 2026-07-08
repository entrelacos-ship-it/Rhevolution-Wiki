import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

mock_start = content.find('{/* Document Mock */}')
mock_end = content.find('</div>\n\n        </div>\n      </div>\n\n      {/* Modal */}')

if mock_start != -1 and mock_end != -1:
    before = content[:mock_start]
    after = content[mock_end:]
    
    # We want to keep the mock, but wrap it
    mock_content = content[mock_start:mock_end]
    
    new_code = """{/* Document Mock */}
          {activeDoc?.status === "Processing" ? (
            <div className="bg-white w-[850px] shadow-lg border border-slate-200 flex flex-col relative z-0 min-h-full items-center justify-center p-12">
              <div className="flex flex-col items-center gap-6 max-w-sm text-center">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-slate-100 rounded-full"></div>
                  <div className="w-16 h-16 border-4 border-[#591432] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Database className="w-6 h-6 text-[#591432]" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Processando Documento</h3>
                  <p className="text-sm text-slate-500">Extraindo texto, gerando embeddings e indexando no banco vetorial. Isso pode levar alguns segundos.</p>
                </div>
                <div className="w-full bg-slate-50 rounded-lg p-4 border border-slate-200 text-left font-mono text-[10px] text-slate-600">
                  <div className="flex items-center gap-2 mb-1"><CheckCircle2 className="w-3 h-3 text-emerald-500"/> Arquivo carregado ({activeDoc.name})</div>
                  <div className="flex items-center gap-2 mb-1"><RefreshCw className="w-3 h-3 text-[#591432] animate-spin"/> Executando Parser & OCR</div>
                  <div className="flex items-center gap-2 text-slate-400"><Minus className="w-3 h-3"/> Semantic Chunking</div>
                  <div className="flex items-center gap-2 text-slate-400"><Minus className="w-3 h-3"/> Geração de Embeddings (OpenAI)</div>
                </div>
              </div>
            </div>
          ) : activeDoc?.status !== "Processing" && activeDoc?.id !== "DOC-8839-A1" ? (
            <div className="bg-white w-[850px] shadow-lg border border-slate-200 flex flex-col relative z-0 min-h-full p-12">
              <div className="border-b-2 border-[#591432]/20 pb-4 mb-4">
                <h1 className="text-3xl font-bold text-slate-900 mb-2">{activeDoc?.name}</h1>
                <p className="text-slate-500 text-[10px] font-mono uppercase tracking-widest">Documento Processado - Oracle Vector DB</p>
              </div>
              <div className="flex flex-col gap-4 text-slate-700 leading-relaxed text-sm">
                <p>O documento foi processado com sucesso. Os embeddings foram gerados e estão disponíveis para consultas RAG.</p>
                <div className="bg-emerald-50 p-6 rounded-lg border border-emerald-200 my-4">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-2">
                    <CheckCircle2 className="w-5 h-5"/> Pronto para Consulta
                  </div>
                  <p className="text-emerald-600 text-xs">Acesse o Playground RAG para testar a busca semântica neste documento.</p>
                </div>
              </div>
            </div>
          ) : (""" + mock_content.replace("{/* Document Mock */}\n", "") + """          )}"""
    
    with open('src/App.tsx', 'w') as f:
        f.write(before + new_code + after)
