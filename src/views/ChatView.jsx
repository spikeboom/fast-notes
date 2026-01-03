import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Send,
  Trash2,
  Plus,
  MessageSquare,
  Bot,
  User,
  History,
  Sparkles,
  ChevronRight,
  Edit2,
  Check,
  X,
  StopCircle
} from 'lucide-react';

function ChatView() {
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [models, setAiModels] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingContent, setEditingContent] = useState('');

  const scrollRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Carregar histórico e modelos
  useEffect(() => {
    refreshChats();
    window.api.getAIModels().then(m => {
      setAiModels(m);
      if (m.length > 0) {
        // Busca Grok como default se existir
        const grok = m.find(x => x.provider === 'grok');
        setSelectedModelId(grok ? grok.id : m[0].id);
      }
    });
  }, []);

  // Auto-scroll para última mensagem
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const refreshChats = async () => {
    const list = await window.api.listChats();
    setChats(list);
  };

  const startNewChat = () => {
    setCurrentChat(null);
    setMessages([]);
    setInput('');
  };

  const selectChat = async (chatMeta) => {
    const fullChat = await window.api.readChat(chatMeta.id);
    setCurrentChat(fullChat);
    setMessages(fullChat.messages || []);
    setSelectedModelId(fullChat.model);
  };

  const deleteChat = async (e, id) => {
    e.stopPropagation();
    if (confirm('Deletar chat?')) {
      await window.api.deleteChat(id);
      if (currentChat?.id === id) startNewChat();
      refreshChats();
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleSend = async (e, customMessages = null) => {
    e?.preventDefault();
    if ((!input.trim() && !customMessages) || isGenerating) return;

    const userMsg = customMessages ? null : { role: 'user', content: input };
    const newMessages = customMessages || [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsGenerating(true);

    // Cria AbortController para poder cancelar
    abortControllerRef.current = new AbortController();

    try {
      const modelInfo = models.find(m => m.id === selectedModelId);

      // Envia o array completo de mensagens com histórico para a API
      const botContent = await window.api.generateChatResponse({
        messages: newMessages,
        provider: modelInfo.provider,
        modelId: selectedModelId
      });

      // Verifica se foi abortado
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      const assistantMsg = { role: 'assistant', content: botContent };
      const finalMessages = [...newMessages, assistantMsg];
      setMessages(finalMessages);

      // Salvar chat no histórico
      const chatId = currentChat?.id || Date.now().toString();
      const firstUserMsg = newMessages.find(m => m.role === 'user')?.content || 'Chat';
      const chatData = {
        id: chatId,
        title: currentChat?.title || firstUserMsg.slice(0, 30),
        model: selectedModelId,
        provider: modelInfo.provider,
        messages: finalMessages,
        createdAt: currentChat?.createdAt || Date.now()
      };

      await window.api.saveChat(chatData);
      if (!currentChat) setCurrentChat(chatData);
      refreshChats();

    } catch (error) {
      if (error.name === 'AbortError') {
        // Request foi cancelado
        return;
      }
      setMessages([...newMessages, { role: 'assistant', content: 'Erro: ' + error.message }]);
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const startEditMessage = (index, content) => {
    setEditingIndex(index);
    setEditingContent(content);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditingContent('');
  };

  const saveEdit = async (index) => {
    if (!editingContent.trim()) return;

    // Atualiza a mensagem editada e remove todas as mensagens posteriores
    const updatedMessages = messages.slice(0, index);
    updatedMessages.push({ role: 'user', content: editingContent });

    setEditingIndex(null);
    setEditingContent('');

    // Regenera a resposta com o histórico atualizado
    await handleSend(null, updatedMessages);
  };

  return (
    <div className="flex-1 flex overflow-hidden h-screen bg-white">
      {/* Sidebar de Histórico */}
      <aside className="w-72 border-r border-zinc-100 flex flex-col bg-zinc-50/50">
        <div className="p-4">
          <button 
            onClick={startNewChat}
            className="w-full flex items-center justify-center gap-2 bg-zinc-900 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-zinc-800 transition-all active:scale-95"
          >
            <Plus size={16} /> Novo Chat
          </button>
        </div>
        
        <div className="flex-1 overflow-auto px-2 space-y-1">
          <h3 className="px-3 py-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <History size={12} /> Recentes
          </h3>
          {chats.map(chat => (
            <div 
              key={chat.id}
              onClick={() => selectChat(chat)}
              className={`group flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all ${currentChat?.id === chat.id ? 'bg-white shadow-sm border border-zinc-200' : 'hover:bg-zinc-100'}`}
            >
              <div className={`p-2 rounded-lg ${chat.provider === 'grok' ? 'bg-orange-100 text-orange-600' : 'bg-purple-100 text-purple-600'}`}>
                <Bot size={16} />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium text-zinc-700 truncate">{chat.title}</p>
                <p className="text-[10px] text-zinc-400 uppercase">{chat.provider} • {chat.model.split('-')[0]}</p>
              </div>
              <button onClick={(e) => deleteChat(e, chat.id)} className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-red-500 transition-all">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Área de Chat */}
      <main className="flex-1 flex flex-col h-screen relative bg-white">
        {/* Header do Chat */}
        <header className="h-16 border-b border-zinc-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-zinc-800">{currentChat ? currentChat.title : 'Novo Chat'}</h2>
          </div>
          
          <div className="flex items-center gap-3">
            <select 
              value={selectedModelId} 
              onChange={(e) => setSelectedModelId(e.target.value)}
              className="text-xs border rounded-full px-3 py-1.5 bg-zinc-50 text-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-200"
            >
              {models.map(m => (
                <option key={m.id} value={m.id}>
                  {m.provider.toUpperCase()} • {m.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Mensagens */}
        <div ref={scrollRef} className="flex-1 overflow-auto p-6 space-y-8 scroll-smooth">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in zoom-in-95 duration-500">
              <div className="p-4 rounded-3xl bg-zinc-50 text-zinc-400">
                <MessageSquare size={48} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-800">Como posso ajudar hoje?</h3>
                <p className="text-zinc-500 max-w-sm mx-auto mt-2">Escolha um modelo e comece uma conversa. O histórico será salvo automaticamente.</p>
              </div>
            </div>
          )}
          
          {messages.map((msg, i) => (
            <div key={i} className={`group/message flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 flex-shrink-0 mt-1">
                  <Bot size={18} />
                </div>
              )}
              <div className="flex flex-col gap-2 max-w-[80%]">
                {editingIndex === i ? (
                  <div className="flex flex-col gap-2">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="w-full rounded-2xl border border-zinc-300 bg-white p-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-300 resize-none"
                      rows="3"
                      autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={cancelEdit}
                        className="p-2 text-zinc-500 hover:text-zinc-700 rounded-lg hover:bg-zinc-100 transition-all"
                      >
                        <X size={16} />
                      </button>
                      <button
                        onClick={() => saveEdit(i)}
                        className="p-2 text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-all"
                      >
                        <Check size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={`rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-50 text-zinc-800 border border-zinc-100'
                    }`}>
                      <div className={`prose prose-sm max-w-none ${
                        msg.role === 'user' ? 'prose-invert' : 'prose-zinc'
                      }`}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    </div>
                    {msg.role === 'user' && !isGenerating && (
                      <button
                        onClick={() => startEditMessage(i, msg.content)}
                        className="self-end opacity-0 group-hover/message:opacity-100 p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-all text-xs flex items-center gap-1"
                      >
                        <Edit2 size={12} /> Editar
                      </button>
                    )}
                  </>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-zinc-900 flex items-center justify-center text-white flex-shrink-0 mt-1">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}
          {isGenerating && (
            <div className="flex gap-4 justify-start animate-pulse">
              <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400">
                <Bot size={18} />
              </div>
              <div className="bg-zinc-50 border border-zinc-100 rounded-2xl px-4 py-3 text-zinc-400 text-sm">
                Digitando...
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-6 bg-gradient-to-t from-white via-white to-transparent">
          {isGenerating && (
            <div className="max-w-3xl mx-auto mb-3 flex justify-center">
              <button
                onClick={stopGeneration}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-md text-sm font-medium"
              >
                <StopCircle size={16} /> Parar geração
              </button>
            </div>
          )}
          <form onSubmit={handleSend} className="max-w-3xl mx-auto relative group">
            <textarea
              rows="1"
              placeholder="Envie uma mensagem..."
              className="w-full rounded-2xl border border-zinc-200 bg-white p-4 pr-14 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-200 resize-none transition-all"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              disabled={isGenerating}
            />
            <button
              type="submit"
              disabled={!input.trim() || isGenerating}
              className="absolute right-3 bottom-3 p-2 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 disabled:opacity-30 transition-all active:scale-90 shadow-md"
            >
              <Send size={18} />
            </button>
          </form>
          <p className="text-center text-[10px] text-zinc-400 mt-3 uppercase tracking-widest font-medium">
            Local History Protected • AI Powered
          </p>
        </div>
      </main>
    </div>
  );
}

export default ChatView;
