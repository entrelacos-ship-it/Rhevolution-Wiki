sed -i '/{[/]* Document Mock *[}]/a\
          {activeDoc?.status !== "Processing" && activeDoc?.id !== "DOC-8839-A1" ? (\
            <div className="bg-white w-[850px] shadow-lg border border-slate-200 flex flex-col relative z-0 min-h-full p-12">\
              <div className="border-b-2 border-[#591432]/20 pb-4 mb-4">\
                <h1 className="text-3xl font-bold text-slate-900 mb-2">{activeDoc?.name}</h1>\
                <p className="text-slate-500 text-[10px] font-mono uppercase tracking-widest">Documento Processado - Oracle Vector DB</p>\
              </div>\
              <div className="flex flex-col gap-4 text-slate-700 leading-relaxed text-sm">\
                <p>O documento foi processado com sucesso. Os embeddings foram gerados e estão disponíveis para consultas RAG.</p>\
                <div className="bg-emerald-50 p-6 rounded-lg border border-emerald-200 my-4">\
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-2">\
                    <CheckCircle2 className="w-5 h-5"/> Pronto para Consulta\
                  </div>\
                  <p className="text-emerald-600 text-xs">Acesse o Playground RAG para testar a busca semântica neste documento.</p>\
                </div>\
              </div>\
            </div>\
          ) : (' src/App.tsx
