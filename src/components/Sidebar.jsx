import React from 'react';
import { FileText, MessageSquare, Settings, BarChart3 } from 'lucide-react';

function Sidebar({ activeView, onViewChange }) {
  const items = [
    { id: 'notes', icon: FileText, label: 'Notas' },
    { id: 'chat', icon: MessageSquare, label: 'Chatbot' },
    { id: 'usage', icon: BarChart3, label: 'Uso' }
  ];

  return (
    <aside className="w-16 flex flex-col items-center py-6 border-r border-zinc-200 bg-white space-y-8 h-screen sticky top-0">
      {items.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => onViewChange(id)}
          title={label}
          className={`p-3 rounded-xl transition-all ${
            activeView === id 
              ? 'bg-zinc-900 text-white shadow-md scale-110' 
              : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600'
          }`}
        >
          <Icon size={22} />
        </button>
      ))}
      
      <div className="flex-1" />
      
      <button className="text-zinc-300 hover:text-zinc-500 p-3">
        <Settings size={20} />
      </button>
    </aside>
  );
}

export default Sidebar;
