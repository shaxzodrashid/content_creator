
import React from 'react';
import MagnifyingGlassIcon from './icons/MagnifyingGlassIcon';
import CubeIcon from './icons/CubeIcon';
import PaintBrushIcon from './icons/PaintBrushIcon';
import NewspaperIcon from './icons/NewspaperIcon';
import ThemeToggle from './ThemeToggle';
import XMarkIcon from './icons/XMarkIcon';

interface Tool {
  id: string;
  name: string;
  icon: React.FC<{ className?: string }>;
}

const tools: Tool[] = [
  { id: 'deep-researcher', name: 'Deep Researcher', icon: MagnifyingGlassIcon },
  { id: 'articles', name: 'Articles', icon: NewspaperIcon },
  { id: 'image-studio', name: 'Image Studio', icon: PaintBrushIcon },
  // Add other tools here in the future
];

interface SidebarProps {
  activeTool: string;
  setActiveTool: (toolId: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTool, setActiveTool, isOpen, onClose }) => {
  const handleToolClick = (toolId: string) => {
    setActiveTool(toolId);
    onClose(); // Close sidebar on mobile after selection
  };
  
  return (
    <aside className={`fixed inset-y-0 left-0 z-30 w-60 glass-pane p-4 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-3 mb-10 px-2">
           <div className="flex items-center gap-3">
              <CubeIcon className="w-8 h-8 text-cyan-500 dark:text-blue-400" />
              <h1 className="text-xl font-bold">AI Tool Suite</h1>
            </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700/50">
              <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        <nav>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">Tools</h2>
          <ul className="space-y-1">
            {tools.map(tool => (
              <li key={tool.id}>
                <button
                  onClick={() => handleToolClick(tool.id)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-all duration-200 text-base ${
                    activeTool === tool.id
                      ? 'bg-gradient-to-r from-blue-500/10 to-cyan-500/10 text-cyan-600 dark:text-cyan-300 font-semibold ring-1 ring-inset ring-cyan-500/30'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-current={activeTool === tool.id}
                >
                  <tool.icon className="w-5 h-5" />
                  <span>{tool.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
       <div className="mt-auto flex justify-center pt-4">
        <ThemeToggle />
      </div>
    </aside>
  );
};

export default Sidebar;
