sed -i '/{[/]* Document Mock *[}]/a\
          {activeDoc?.status === "Processing" ? (\
            <div className="bg-white w-[850px] shadow-lg border border-slate-200 flex flex-col relative z-0 min-h-full items-center justify-center p-12">\
              <div className="flex flex-col items-center gap-6 max-w-sm text-center">\
                <div className="relative">\
                  <div className="w-16 h-16 border-4 border-slate-100 rounded-full"></div>\
                  <div className="w-16 h-16 border-4 border-[#591432] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>\
                  <div className="absolute inset-0 flex items-center justify-center">\
                    <Database className="w-6 h-6 text-[#591432]" />\
                  </div>\
                </div>\
                <div>\
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Processando Documento</h3>\
                  <p className="text-sm text-slate-500">Extraindo texto, gerando embeddings e indexando no banco vetorial. Isso pode levar alguns segundos.</p>\
                </div>\
                <div className="w-full bg-slate-50 rounded-lg p-4 border border-slate-200 text-left font-mono text-[10px] text-slate-600">\
                  <div className="flex items-center gap-2 mb-1"><CheckCircle2 className="w-3 h-3 text-emerald-500"/> Arquivo carregado ({activeDoc.name})</div>\
                  <div className="flex items-center gap-2 mb-1"><RefreshCw className="w-3 h-3 text-[#591432] animate-spin"/> Executando Parser & OCR</div>\
                  <div className="flex items-center gap-2 text-slate-400"><Minus className="w-3 h-3"/> Semantic Chunking</div>\
                  <div className="flex items-center gap-2 text-slate-400"><Minus className="w-3 h-3"/> Geração de Embeddings (OpenAI)</div>\
                </div>\
              </div>\
            </div>\
          ) : (' src/App.tsx
