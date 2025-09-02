
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import DeepResearcherPage from './pages/DeepResearcherPage';
import ImageStudioPage from './pages/ImageStudioPage';
import ArticleWriterPage from './pages/ArticleWriterPage';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState('deep-researcher');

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
    <div className="flex h-screen font-sora">
      <Sidebar activeTool={activeTool} setActiveTool={setActiveTool} />
      <main className="flex-1 overflow-y-auto">
        {renderActiveTool()}
      </main>
    </div>
  );
};

export default App;
