import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import NotesView from './views/NotesView';
import ChatView from './views/ChatView';

function App() {
  const [activeView, setActiveView] = useState('notes');

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <Sidebar activeView={activeView} onViewChange={setActiveView} />
      
      <main className="flex-1 flex flex-col min-w-0">
        {activeView === 'notes' ? <NotesView /> : <ChatView />}
      </main>
    </div>
  );
}

export default App;
