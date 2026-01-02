import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FolderPlus,
  ArrowLeft,
  Trash2,
  ChevronRight,
  LayoutGrid,
  FileText,
  Plus
} from 'lucide-react';

// Debounce helper para salvar sem travar a digitação
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

function App() {
  const [currentPath, setCurrentPath] = useState('');
  const [content, setContent] = useState('');
  const [subNotes, setSubNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newNoteName, setNewNoteName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Carrega a nota atual
  const loadNote = async (path) => {
    setLoading(true);
    try {
      const data = await window.api.readNote(path);
      setContent(data.content || '');
      setSubNotes(data.subNotes || []);
      setCurrentPath(path);
    } catch (error) {
      console.error('Erro ao ler nota:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNote(currentPath);
  }, [currentPath]);

  // Auto-save do conteúdo principal
  const debouncedContent = useDebounce(content, 500);
  
  useEffect(() => {
    if (!loading) {
      window.api.saveNote({ relativePath: currentPath, content: debouncedContent });
    }
  }, [debouncedContent]); // Removemos 'loading' e 'currentPath' para evitar loops, mas validamos loading dentro

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newNoteName.trim()) return;

    try {
      await window.api.createNote({ parentPath: currentPath, name: newNoteName });
      setNewNoteName('');
      setIsCreating(false);
      loadNote(currentPath); // Recarrega para mostrar a nova nota
    } catch (error) {
      console.error('Erro ao criar nota:', error);
    }
  };

  const handleDeleteNote = async (e, notePath) => {
    e.stopPropagation();
    if (confirm('Tem certeza que deseja excluir esta nota e todo seu conteúdo?')) {
      await window.api.deleteNote(notePath);
      loadNote(currentPath);
    }
  };

  const navigateUp = () => {
    if (currentPath === '') return;
    // Remove a última parte do path
    const parentPath = currentPath.split('\\').slice(0, -1).join('\\');
    // Se for vazio no Windows pode virar algo estranho, garantimos string vazia se for root
    setCurrentPath(parentPath === '.' ? '' : parentPath);
  };

  const breadcrumbs = currentPath.split('\\').filter(Boolean);

  return (
    <div className="flex h-screen flex-col bg-zinc-50 text-zinc-900 font-sans">
      {/* Header / Navigation */}
      <header className="flex items-center gap-2 border-b border-zinc-200 bg-white px-4 py-3 shadow-sm draggable">
        <button 
          onClick={navigateUp}
          disabled={!currentPath}
          className="rounded-full p-2 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        
        <div className="flex items-center gap-1 text-sm font-medium text-zinc-600 overflow-hidden">
          <span 
            className="cursor-pointer hover:text-zinc-900 hover:underline px-1"
            onClick={() => setCurrentPath('')}
          >
            Home
          </span>
          {breadcrumbs.map((crumb, idx) => {
             // Reconstrói o caminho até este breadcrumb
             const pathTillHere = breadcrumbs.slice(0, idx + 1).join('\\');
             return (
              <React.Fragment key={pathTillHere}>
                <ChevronRight size={14} className="text-zinc-400" />
                <span 
                  className="cursor-pointer hover:text-zinc-900 hover:underline px-1 whitespace-nowrap"
                  onClick={() => setCurrentPath(pathTillHere)}
                >
                  {crumb}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-5xl p-6 md:p-10 space-y-8">
          
          {/* Editor da Nota Atual */}
          <section className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
              {breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : 'Início'}
            </h1>
            <textarea
              className="w-full resize-none bg-transparent text-lg text-zinc-700 placeholder:text-zinc-400 focus:outline-none"
              placeholder="Comece a escrever aqui..."
              rows={Math.max(3, content.split('\n').length)}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
            />
          </section>

          <hr className="border-zinc-100" />

          {/* Sub-notas Grid */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-500">
                <LayoutGrid size={16} /> Sub-notas
              </h2>
              
              <button 
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-all active:scale-95"
              >
                <Plus size={14} /> Nova Nota
              </button>
            </div>

            {/* Formulário de Criação Rápida */}
            {isCreating && (
              <form onSubmit={handleCreateNote} className="mb-6 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2">
                <input
                  autoFocus
                  type="text"
                  placeholder="Nome da nova nota (ex: Projetos 2024)"
                  className="w-full bg-transparent text-lg font-medium focus:outline-none"
                  value={newNoteName}
                  onChange={(e) => setNewNoteName(e.target.value)}
                  onBlur={() => !newNoteName && setIsCreating(false)}
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button 
                    type="button" 
                    onClick={() => setIsCreating(false)}
                    className="rounded px-3 py-1 text-sm font-medium text-zinc-500 hover:bg-zinc-100"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="rounded bg-zinc-900 px-3 py-1 text-sm font-medium text-white hover:bg-zinc-800"
                  >
                    Criar
                  </button>
                </div>
              </form>
            )}

            {/* Grid de Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subNotes.map((note) => (
                <div 
                  key={note.name}
                  onClick={() => setCurrentPath(note.path)}
                  className="group relative flex h-40 cursor-pointer flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="space-y-2 overflow-hidden">
                    <h3 className="flex items-center gap-2 font-semibold text-zinc-800">
                      <FileText size={16} className="text-zinc-400" />
                      {note.name}
                    </h3>
                    <p className="text-sm text-zinc-500 line-clamp-3 leading-relaxed">
                      {note.preview || 'Sem conteúdo...'}
                    </p>
                  </div>

                  <button 
                    onClick={(e) => handleDeleteNote(e, note.path)}
                    className="absolute bottom-4 right-4 rounded-full p-2 text-zinc-400 opacity-0 hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 transition-all"
                    title="Excluir"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              {subNotes.length === 0 && !isCreating && (
                <div 
                  onClick={() => setIsCreating(true)}
                  className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/50 text-zinc-400 hover:border-zinc-300 hover:bg-zinc-100 transition-all"
                >
                  <FolderPlus size={32} className="mb-2 opacity-50" />
                  <span className="text-sm font-medium">Criar primeira nota</span>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;
