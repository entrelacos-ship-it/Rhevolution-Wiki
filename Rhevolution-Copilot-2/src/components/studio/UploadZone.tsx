'use client';

import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Loader2, X } from 'lucide-react';

interface UploadZoneProps {
  onUploadSuccess?: (documentId: string) => void;
}

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'success' | 'error';

export default function UploadZone({ onUploadSuccess }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setUploadProgress] = useState(0);
  const [fileName, setFileName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Alinhado com as travas do PRD (Max 100MB e extensões permitidas)
  const MAX_FILE_SIZE_MB = 100;
  const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'];

  const validateFile = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setErrorMessage(`Formato inválido. Permitidos: ${ALLOWED_EXTENSIONS.join(', ')}`);
      setStatus('error');
      return false;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`O arquivo excede o limite de segurança de ${MAX_FILE_SIZE_MB}MB.`);
      setStatus('error');
      return false;
    }
    return true;
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      startUploadPipeline(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      startUploadPipeline(e.target.files[0]);
    }
  };

  const startUploadPipeline = (file: File) => {
    if (!validateFile(file)) return;

    setFileName(file.name);
    setStatus('uploading');
    setUploadProgress(0);

    // Usamos XMLHttpRequest para capturar o progresso real de upload de bytes
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const percentage = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percentage);
        if (percentage === 100) {
          // Entra no estado de processamento de IA/RAG do Backend
          setStatus('processing');
        }
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 202 || xhr.status === 200) {
        let response = { document_id: Math.random().toString(36).substring(7) };
        try {
            response = JSON.parse(xhr.responseText);
        } catch(e) {}
        setStatus('success');
        if (onUploadSuccess) onUploadSuccess(response.document_id);
      } else {
        let response = { detail: 'Falha no processamento do arquivo.' };
        try {
            response = JSON.parse(xhr.responseText || '{}');
        } catch(e) {}
        setErrorMessage(response.detail || 'Falha no processamento do arquivo.');
        setStatus('error');
      }
    });

    xhr.addEventListener('error', () => {
      setErrorMessage('Erro de conexão com o servidor de IA.');
      setStatus('error');
    });

    // Dispara para o nosso backend FastAPI construído anteriormente
    xhr.open('POST', '/api/v1/studio/upload'); // changed to relative for our local express
    // Header temporário de Tenant para validação do RLS no banco vetorial
    xhr.setRequestHeader('X-Org-ID', '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3d4b2d'); 
    xhr.send(formData);
  };

  const resetUploadZone = () => {
    setStatus('idle');
    setFileName('');
    setErrorMessage('');
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-surface-1 border border-hairline rounded-xl">
      <h3 className="text-lg font-semibold text-ink mb-1 tracking-tight">Base de Conhecimento</h3>
      <p className="text-xs text-ink-muted mb-4">Adicione manuais ou apostilas para treinar o assistente.</p>

      {status === 'idle' && (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center p-8 border border-dashed rounded-lg cursor-pointer transition-all duration-200 ${
            dragActive 
              ? 'border-lavender bg-surface-2 scale-[0.99]' 
              : 'border-hairline hover:border-hairline-strong hover:bg-surface-2/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={ALLOWED_EXTENSIONS.join(',')}
            onChange={handleFileChange}
          />
          <UploadCloud className={`h-10 w-10 mb-3 transition-colors ${dragActive ? 'text-lavender' : 'text-ink-subtle'}`} />
          <p className="text-sm font-medium text-ink text-center">
            Arraste seu manual ou <span className="text-lavender font-semibold hover:underline">clique para buscar</span>
          </p>
          <p className="text-[10px] text-ink-subtle mt-1.5 font-mono">PDF, DOCX, TXT ou MD de até {MAX_FILE_SIZE_MB}MB</p>
        </div>
      )}

      {status !== 'idle' && (
        <div className="p-4 border border-hairline bg-surface-2/40 rounded-lg relative">
          <button 
            onClick={resetUploadZone}
            className="absolute top-3 right-3 text-ink-subtle hover:text-ink transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-start gap-3">
            {status === 'uploading' && <FileText className="h-5 w-5 text-lavender mt-0.5" />}
            {status === 'processing' && <Loader2 className="h-5 w-5 text-amber-500 animate-spin mt-0.5" />}
            {status === 'success' && <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5" />}
            {status === 'error' && <AlertCircle className="h-5 w-5 text-rose-500 mt-0.5" />}

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink truncate pr-6">{fileName}</p>
              
              {status === 'uploading' && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-ink-muted mb-1">
                    <span>Enviando arquivo físico...</span>
                    <span className="font-mono">{progress}%</span>
                  </div>
                  <div className="w-full bg-surface-3 rounded-full h-1.5 overflow-hidden border border-hairline">
                    <div className="bg-lavender h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                  </div>
                </div>
              )}

              {status === 'processing' && (
                <p className="text-xs text-amber-700 mt-1 font-medium flex items-center gap-1.5">
                  Fatiando texto e gerando embeddings de IA em background...
                </p>
              )}

              {status === 'success' && (
                <p className="text-xs text-emerald-700 mt-1 font-medium">
                  RAG concluído! O documento foi indexado com isolamento lógico.
                </p>
              )}

              {status === 'error' && (
                <p className="text-xs text-rose-700 mt-1 font-medium">
                  {errorMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
