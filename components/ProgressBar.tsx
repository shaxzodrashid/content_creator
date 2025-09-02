import React from 'react';
import { ResearchStep, StepStatus } from '../types';
import CheckCircleIcon from './icons/CheckCircleIcon';
import DocumentTextIcon from './icons/DocumentTextIcon';
import LightBulbIcon from './icons/LightBulbIcon';
import MagnifyingGlassIcon from './icons/MagnifyingGlassIcon';
import PhotoIcon from './icons/PhotoIcon';

interface ProgressBarProps {
  steps: ResearchStep[];
}

const LoadingSpinner: React.FC = () => (
  <svg className="animate-spin h-5 w-5 text-blue-500 dark:text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

const StepIcon: React.FC<{ step: ResearchStep, index: number }> = ({ step, index }) => {
    const isResearchStep = step.title.startsWith('Researching:');
    const isImageStep = step.title.startsWith('Generating image');
    
    let IconComponent;
    if (index === 0) IconComponent = LightBulbIcon;
    else if (isResearchStep) IconComponent = MagnifyingGlassIcon;
    else if (isImageStep) IconComponent = PhotoIcon;
    else IconComponent = DocumentTextIcon;

    switch (step.status) {
        case StepStatus.IN_PROGRESS:
            return <LoadingSpinner />;
        case StepStatus.COMPLETED:
            return <CheckCircleIcon className="w-5 h-5 text-green-500 dark:text-green-400" />;
        case StepStatus.ERROR:
            return <div className="w-5 h-5 rounded-full bg-red-500 border-2 border-red-300"></div>;
        case StepStatus.PENDING:
        default:
            return <div className="w-5 h-5 rounded-full bg-slate-400 dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600"></div>
    }
};

const ProgressBar: React.FC<ProgressBarProps> = ({ steps }) => {
  if (steps.length === 0) return null;

  return (
    <div className="w-full max-w-2xl mx-auto my-8 animate-fade-in-up">
      <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-4 text-center">Research Progress</h2>
      <div className="relative p-4 glass-pane rounded-xl">
        {steps.map((step, index) => (
          <div key={index} className="relative flex items-start pb-6 last:pb-0 animate-fade-in-up" style={{ animationDelay: `${index * 100}ms`}}>
            {/* Vertical line */}
            {index !== steps.length - 1 && (
                <div className="absolute left-4 top-5 h-full w-0.5 bg-slate-300 dark:bg-slate-700"></div>
            )}

            {/* Icon */}
            <div className="z-10 flex-shrink-0 flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-full ring-4 ring-slate-50 dark:ring-slate-900/50">
                <StepIcon step={step} index={index} />
            </div>

            {/* Title */}
            <div className="ml-4">
                <h3 className={`text-base font-medium transition-colors ${
                    step.status === StepStatus.COMPLETED ? 'text-green-600 dark:text-green-400' :
                    step.status === StepStatus.IN_PROGRESS ? 'text-blue-600 dark:text-blue-400' :
                    step.status === StepStatus.ERROR ? 'text-red-500 dark:text-red-400 line-through' :
                    'text-slate-600 dark:text-slate-400'
                }`}>
                {step.title}
                </h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProgressBar;
