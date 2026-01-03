import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  FolderPlus, 
  ArrowLeft, 
  Trash2, 
  ChevronRight, 
  LayoutGrid, 
  FileText,
  Plus,
  Sparkles,
  Bot,
  Edit3,
  Eye,
  Scissors,
  Copy
} from 'lucide-react';

// Debounce helper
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

function NotesView() {
  const [currentPath, setCurrentPath] = useState('');
  const [content, setContent] = useState('');
  const [subNotes, setSubNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  
  const [newNoteName, setNewNoteName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [includeContext, setIncludeContext] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiModels, setAiModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const textareaRef = useRef(null);
  const [selectionMenu, setSelectionMenu] = useState(null);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [content, isEditing]);

  useEffect(() => {
    window.api.getAIModels().then(models => {
      setAiModels(models);
      if (models.length > 0) setSelectedModel(models[0].id);
    });
  }, []);

  const handleMouseUp = (e) => {
    let text = '';
    let start = null;
    let end = null;

    if (isEditing && e.target.tagName === 'TEXTAREA') {
      const textarea = e.target;
      start = textarea.selectionStart;
      end = textarea.selectionEnd;
      if (start !== end) text = content.substring(start, end);
    } else {
      const selection = window.getSelection();
      text = selection.toString();
    }

    if (text && text.trim().length > 0) {
      setSelectionMenu({ x: e.clientX, y: e.clientY, text, start, end });
    } else {
      setSelectionMenu(null);
    }
  };

  const extractToSubNote = async (mode) => {
    if (!selectionMenu) return;
    try {
      const safeName = selectionMenu.text
        .slice(0, 30)
        .replace(/[\r\n]/g, ' ')
        .replace(/[<>:"/\\|?*]/g, '')
        .trim() || 'Nota Extraída';
      const finalName = `${safeName}-${Date.now().toString().slice(-4)}`;
      await window.api.createNote({ parentPath: currentPath, name: finalName });
      const separator = currentPath ? '\\' : '';
      await window.api.saveNote({ relativePath: `${currentPath}${separator}${finalName}`, content: selectionMenu.text });

      if (mode === 'cut') {
        let newContent = (typeof selectionMenu.start === 'number') 
          ? content.slice(0, selectionMenu.start) + content.slice(selectionMenu.end)
          : content.replace(selectionMenu.text, '');
        setContent(newContent);
        await window.api.saveNote({ relativePath: currentPath, content: newContent });
      }
      setSelectionMenu(null);
      loadNote(currentPath);
    } catch (error) { console.error(error); }
  };

  const loadNote = async (path) => {
    setLoading(true);
    try {
      const data = await window.api.readNote(path);
      setContent(data.content || '');
      setSubNotes(data.subNotes || []);
      setCurrentPath(path);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadNote(currentPath); }, [currentPath]);

  const debouncedContent = useDebounce(content, 500);
  useEffect(() => {
    if (!loading) window.api.saveNote({ relativePath: currentPath, content: debouncedContent });
  }, [debouncedContent]);

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newNoteName.trim()) return;
    await window.api.createNote({ parentPath: currentPath, name: newNoteName });
    setNewNoteName('');
    setIsCreating(false);
    loadNote(currentPath);
  };

  const handleAiGenerate = async (e) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isGenerating) return;
    setIsGenerating(true);
    try {
      const modelInfo = aiModels.find(m => m.id === selectedModel);
      let finalPrompt = includeContext ? `CONTEXTO:\n"""\n${content}\n"""\n\nINSTRUÇÃO:\n${aiPrompt}` : aiPrompt;
      await window.api.generateAINote({ parentPath: currentPath, prompt: finalPrompt, provider: modelInfo.provider, modelId: selectedModel });
      setAiPrompt('');
      setIsAiOpen(false);
      loadNote(currentPath);
    } catch (error) { alert(error.message); }
    finally { setIsGenerating(false); }
  };

  const handleDeleteNote = async (e, notePath) => {
    e.stopPropagation();
    if (confirm('Excluir?')) { await window.api.deleteNote(notePath); loadNote(currentPath); }
  };

  const navigateUp = () => {
    const parentPath = currentPath.split('\\').slice(0, -1).join('\\');
    setCurrentPath(parentPath === '.' ? '' : parentPath);
  };

  const breadcrumbs = currentPath.split('\\').filter(Boolean);

  return (
    <div className="flex-1 flex flex-col overflow-hidden h-screen">
      <header className="flex items-center gap-2 border-b border-zinc-200 bg-white px-4 py-3 shadow-sm">
        <button onClick={navigateUp} disabled={!currentPath} className="rounded-full p-2 hover:bg-zinc-100 disabled:opacity-30"><ArrowLeft size={18} /></button>
        <div className="flex items-center gap-1 text-sm font-medium text-zinc-600">
          <span className="cursor-pointer hover:underline" onClick={() => setCurrentPath('')}>Home</span>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight size={14} className="text-zinc-400" />
              <span className="cursor-pointer hover:underline" onClick={() => setCurrentPath(breadcrumbs.slice(0, idx + 1).join('\\'))}>{crumb}</span>
            </React.Fragment>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-auto bg-zinc-50">
        <div className="mx-auto max-w-5xl p-6 md:p-10 space-y-8 pb-32">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-bold tracking-tight">{breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : 'Início'}</h1>
              <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-1.5 rounded-md bg-white border border-zinc-200 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 transition-colors">
                {isEditing ? <><Eye size={14} /> Visualizar</> : <><Edit3 size={14} /> Editar</>}</button>
            </div>
            {isEditing ? (
              <textarea ref={textareaRef} autoFocus className="w-full resize-none rounded-md bg-amber-50/60 p-4 text-lg text-zinc-800 focus:outline-none min-h-[200px] shadow-inner" value={content} onChange={(e) => setContent(e.target.value)} onMouseUp={handleMouseUp} spellCheck={false} />
            ) : (
              <div className="prose prose-zinc max-w-none cursor-text min-h-[100px]" onMouseUp={handleMouseUp}>
                {content ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{String(content || '')}</ReactMarkdown> : <span className="text-zinc-400 italic" onClick={() => setIsEditing(true)}>Vazio. Clique para editar...</span>}
              </div>
            )}
          </section>

          {selectionMenu && (
            <div className="fixed z-50 flex flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-1 shadow-xl animate-in fade-in zoom-in-95" style={{ top: selectionMenu.y + 10, left: selectionMenu.x }}>
              <button onClick={() => extractToSubNote('cut')} className="flex items-center gap-2 rounded px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"><Scissors size={14} className="text-red-500" />Extrair</button>
              <button onClick={() => extractToSubNote('copy')} className="flex items-center gap-2 rounded px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"><Copy size={14} className="text-blue-500" />Copiar</button>
            </div>
          )}
          {selectionMenu && <div className="fixed inset-0 z-40" onClick={() => setSelectionMenu(null)} />}

          <hr className="border-zinc-200" />

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-500"><LayoutGrid size={16} /> Sub-notas</h2>
              <div className="flex gap-2">
                <button onClick={() => setIsAiOpen(!isAiOpen)} className={`flex items-center gap-1 rounded-md border border-purple-200 px-3 py-1.5 text-xs font-medium ${isAiOpen ? 'bg-purple-100 text-purple-700' : 'bg-white text-purple-600 hover:bg-purple-50'}`}><Sparkles size={14} /> AI Magic</button>
                <button onClick={() => setIsCreating(true)} className="flex items-center gap-1 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"><Plus size={14} /> Nova Nota</button>
              </div>
            </div>

            {isAiOpen && (
              <div className="mb-6 rounded-lg border border-purple-200 bg-purple-50/50 p-4" onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between font-semibold text-sm text-purple-800">
                  <div className="flex items-center gap-2"><Bot size={16} /> Assistente</div>
                  <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} className="text-xs border rounded p-1 bg-white">
                    {aiModels.map(m => <option key={m.id} value={m.id}>{m.name} (${m.costInput}/1M)</option>)}
                  </select>
                </div>
                <div className="mb-2 flex items-center gap-2">
                   <input type="checkbox" id="includeContext" checked={includeContext} onChange={(e) => setIncludeContext(e.target.checked)} className="rounded text-purple-600" />
                   <label htmlFor="includeContext" className="text-xs text-purple-700 cursor-pointer">Incluir contexto da nota</label>
                </div>
                <textarea autoFocus placeholder="Instrução..." className="w-full border rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-200 min-h-[80px]" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} />
                <div className="mt-2 flex justify-end gap-2">
                  <button onClick={() => setIsAiOpen(false)} className="px-3 py-1 text-sm text-zinc-500 hover:bg-zinc-100 rounded">Cancelar</button>
                  <button onClick={handleAiGenerate} disabled={isGenerating} className="flex items-center gap-2 rounded bg-purple-600 px-4 py-1 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50">{isGenerating ? 'Gerando...' : 'Gerar'} <Sparkles size={12} /></button>
                </div>
              </div>
            )}

            {isCreating && (
              <form onSubmit={handleCreateNote} className="mb-6 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2">
                <input autoFocus type="text" placeholder="Nome da nota..." className="w-full bg-transparent text-lg font-medium focus:outline-none" value={newNoteName} onChange={(e) => setNewNoteName(e.target.value)} onBlur={() => !newNoteName && setIsCreating(false)} />
                <div className="mt-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setIsCreating(false)} className="px-3 py-1 text-sm text-zinc-500 hover:bg-zinc-100 rounded">Cancelar</button>
                  <button type="submit" className="rounded bg-zinc-900 px-3 py-1 text-sm font-medium text-white hover:bg-zinc-800">Criar</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subNotes.map((note) => (
                <div key={note.name} onClick={() => { setCurrentPath(note.path); setIsEditing(false); }} className="group relative flex h-48 cursor-pointer flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-zinc-300">
                  <div className="space-y-2 overflow-hidden">
                    <h3 className="flex items-center gap-2 font-semibold text-zinc-800"><FileText size={16} className="text-zinc-400" />{note.name}</h3>
                    <div className="prose prose-xs prose-zinc line-clamp-4 pointer-events-none text-zinc-500">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{String(note.preview || 'Sem conteúdo...')}</ReactMarkdown>
                    </div>
                  </div>
                  <button onClick={(e) => handleDeleteNote(e, note.path)} className="absolute bottom-4 right-4 p-2 text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
                </div>
              ))}
              {subNotes.length === 0 && !isCreating && (
                <div onClick={() => setIsCreating(true)} className="flex h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 text-zinc-400 hover:bg-zinc-100">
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

export default NotesView;
