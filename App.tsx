
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import DeepResearcherPage from './pages/DeepResearcherPage';
import ImageStudioPage from './pages/ImageStudioPage';
import ArticleWriterPage from './pages/ArticleWriterPage';
import Bars3Icon from './components/icons/Bars3Icon';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState('deep-researcher');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'deep-researcher':
        return <DeepResearcherPage />;
      case 'articles':
        return <ArticleWriterPage />;
      case 'image-studio':
        return <ImageStudioPage />;
      // Add cases for other tools in the future
      default:
        return <div className="text-center p-8">Select a tool from the sidebar.</div>;
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg-color)] lg:flex font-sora">
      {/* Overlay for mobile */}
      <div
        onClick={() => setIsSidebarOpen(false)}
        className={`fixed inset-0 bg-black/60 z-20 lg:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        aria-hidden="true"
      />

      <Sidebar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex-1 overflow-y-auto w-full">
        {/* Header with hamburger menu for mobile */}
        <header className="sticky top-0 z-10 flex items-center justify-between p-2 bg-[var(--bg-color)]/80 backdrop-blur-md lg:hidden">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700/50"
            aria-label="Open sidebar"
          >
            <Bars3Icon className="w-6 h-6" />
          </button>
          <div className="text-lg font-bold gradient-text">
            AI Tool Suite
          </div>
          {/* Empty div for spacing to center title */}
          <div className="w-8"></div>
        </header>

        {renderActiveTool()}
      </main>
    </div>
  );
};

export default App;
