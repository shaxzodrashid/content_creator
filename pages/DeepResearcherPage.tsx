
import React, { useState, useCallback } from 'react';
import { ResearchStep, Source, StepStatus } from '../types';
import * as geminiService from '../services/geminiService';
import ProgressBar from '../components/ProgressBar';
import ResultsDisplay from '../components/ResultsDisplay';
import RocketLaunchIcon from '../components/icons/RocketLaunchIcon';
import AcademicCapIcon from '../components/icons/AcademicCapIcon';
import ComparativeIcon from '../components/icons/ComparativeIcon';
import ComprehensiveIcon from '../components/icons/ComprehensiveIcon';
import HistoricalIcon from '../components/icons/HistoricalIcon';
import PracticalIcon from '../components/icons/PracticalIcon';
import TechnicalIcon from '../components/icons/TechnicalIcon';
import GlobeAltIcon from '../components/icons/GlobeAltIcon';

const researchStyles = [
  { id: 'Comprehensive', title: 'Comprehensive', description: 'Full analysis with multiple perspectives', icon: ComprehensiveIcon },
  { id: 'Academic', title: 'Academic', description: 'Scholarly sources and citations', icon: AcademicCapIcon },
  { id: 'Technical', title: 'Technical', description: 'In-depth technical details', icon: TechnicalIcon },
  { id: 'Practical', title: 'Practical', description: 'Actionable insights and applications', icon: PracticalIcon },
  { id: 'Comparative', title: 'Comparative', description: 'Compare different viewpoints', icon: ComparativeIcon },
  { id: 'Historical', title: 'Historical', description: 'Evolution and timeline analysis', icon: HistoricalIcon },
];

const depthLabels: { [key: number]: string } = {
  1: 'Quick Overview',
  2: 'Surface Level',
  3: 'Standard',
  4: 'In-Depth',
  5: 'Expert Analysis',
};

const outputLanguages = [
  { id: 'English', title: 'English' },
  { id: 'Russian', title: 'Русский' },
  { id: 'Uzbek', title: 'Oʻzbekcha' },
];


const DeepResearcherPage: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [researchStyle, setResearchStyle] = useState<string>('Comprehensive');
  const [researchDepth, setResearchDepth] = useState<number>(5);
  const [language, setLanguage] = useState<string>('English');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<ResearchStep[]>([]);
  const [finalReport, setFinalReport] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>([]);

  const updateStepStatus = useCallback((title: string, status: StepStatus) => {
    setSteps(prev => prev.map(step => step.title === title ? { ...step, status } : step));
  }, []);
  
  const addStep = useCallback((step: ResearchStep) => {
    setSteps(prev => [...prev, step]);
  }, []);

  const handleStartResearch = useCallback(async () => {
    if (!topic.trim()) {
      setError("Please enter a research topic.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setFinalReport(null);
    setSources([]);
    setSteps([]);

    try {
      // Step 1: Brainstorm subtopics
      setSteps([{ title: 'Brainstorming subtopics...', status: StepStatus.IN_PROGRESS }]);
      
      const subtopics = await geminiService.generateSubtopics(topic, researchStyle, researchDepth, language);
      if (subtopics.length === 0) throw new Error("Could not generate subtopics. Please try a different topic.");
      
      setSteps([
        { title: 'Brainstormed subtopics', status: StepStatus.COMPLETED },
        ...subtopics.map(st => ({ title: `Researching: ${st}`, status: StepStatus.PENDING })),
        { title: 'Synthesizing final report', status: StepStatus.PENDING }
      ]);
      
      // Step 2: Research each subtopic in parallel
      const researchPromises = subtopics.map(async (subtopic) => {
        const stepTitle = `Researching: ${subtopic}`;
        updateStepStatus(stepTitle, StepStatus.IN_PROGRESS);
        try {
          const result = await geminiService.researchSubtopic(topic, subtopic, researchStyle, researchDepth, language);
          updateStepStatus(stepTitle, StepStatus.COMPLETED);
          return result;
        } catch (error) {
          updateStepStatus(stepTitle, StepStatus.ERROR);
          throw error;
        }
      });

      const researchResults = await Promise.all(researchPromises);

      let accumulatedContent = "";
      let allSources: Source[] = [];

      researchResults.forEach((result, index) => {
        accumulatedContent += `\n\n## ${subtopics[index]}\n\n${result.content}`;
        allSources.push(...result.sources);
      });
      
      const uniqueSources = Array.from(new Map(allSources.map(s => [s.uri, s])).values());
      setSources(uniqueSources);

      // Step 3: Synthesize report
      updateStepStatus('Synthesizing final report', StepStatus.IN_PROGRESS);
      const textReport = await geminiService.synthesizeReport(topic, accumulatedContent, researchStyle, researchDepth, language);
      updateStepStatus('Synthesizing final report', StepStatus.COMPLETED);

      // Step 4: Generate image prompts
      addStep({ title: 'Generating image ideas', status: StepStatus.IN_PROGRESS });
      const imagePrompts = await geminiService.generateImagePrompts(textReport, language);
      updateStepStatus('Generating image ideas', StepStatus.COMPLETED);

      if (imagePrompts.length > 0) {
        const imageGenerationSteps = imagePrompts.map(p => ({ title: `Generating image: ${p.alt}`, status: StepStatus.PENDING }));
        setSteps(prev => [...prev, ...imageGenerationSteps]);
        
        // Generate images in parallel
        const imagePromises = imagePrompts.map(async (prompt) => {
          const stepTitle = `Generating image: ${prompt.alt}`;
          updateStepStatus(stepTitle, StepStatus.IN_PROGRESS);
          try {
            const imageData = await geminiService.generateImages(prompt.prompt, '16:9');
            updateStepStatus(stepTitle, StepStatus.COMPLETED);
            if (imageData.length > 0) {
              return {
                id: prompt.id,
                alt: prompt.alt,
                dataUrl: `data:image/jpeg;base64,${imageData[0]}`
              };
            }
            return null;
          } catch (error) {
            updateStepStatus(stepTitle, StepStatus.ERROR);
            console.error(`Failed to generate image for prompt: "${prompt.prompt}"`, error);
            return null; // Don't fail the whole report for one image
          }
        });
        
        const imageResults = await Promise.all(imagePromises);
        const generatedImages = imageResults.filter((img): img is {id: string; alt: string; dataUrl: string} => img !== null);
        
        if (generatedImages.length > 0) {
            addStep({ title: 'Integrating images into report', status: StepStatus.IN_PROGRESS });
            const finalReportWithImages = await geminiService.integrateImagesIntoReport(textReport, generatedImages);
            setFinalReport(finalReportWithImages);
            updateStepStatus('Integrating images into report', StepStatus.COMPLETED);
        } else {
             setFinalReport(textReport);
        }

      } else {
        setFinalReport(textReport);
      }

    } catch (err: any) {
      setError(err.message || "An unknown error occurred.");
      setSteps(prev => prev.map(step => step.status === StepStatus.IN_PROGRESS ? { ...step, status: StepStatus.ERROR } : step));
    } finally {
      setIsLoading(false);
    }
  }, [topic, researchStyle, researchDepth, language, updateStepStatus, addStep]);

  return (
    <div className="flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl">
        <header className="text-center my-10 animate-fade-in-up">
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            Deep Researcher AI
          </h1>
          <p className="mt-3 text-slate-500 dark:text-slate-400 max-w-xl mx-auto">Your automated AI research assistant, creating comprehensive, illustrated reports in minutes.</p>
        </header>

        <main className="flex flex-col items-center">
          <div className="w-full p-6 glass-pane rounded-xl shadow-2xl shadow-black/20 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">1. Enter a topic to research</h2>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., The impact of quantum computing on cryptography"
              className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none h-24"
              disabled={isLoading}
            />
             {/* Style and Depth Controls */}
            <div className="mt-6 space-y-6">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">2. Configure your report</h2>
              {/* Style Selection */}
              <div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">Research Style</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {researchStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setResearchStyle(style.id)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus-visible:ring-blue-500 ${
                        researchStyle === style.id
                          ? 'bg-gradient-to-br from-indigo-500 to-purple-600 border-purple-400 shadow-lg shadow-indigo-500/20 text-white'
                          : 'bg-white/50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                      }`}
                      aria-pressed={researchStyle === style.id}
                    >
                      <div className="flex items-center gap-3">
                        <style.icon className={`w-6 h-6 ${researchStyle === style.id ? 'text-white' : 'text-blue-500 dark:text-blue-400'}`} />
                        <h4 className={`font-bold ${researchStyle === style.id ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>{style.title}</h4>
                      </div>
                      <p className={`text-sm mt-2 ${researchStyle === style.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{style.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Depth Slider */}
              <div>
                <label htmlFor="depth-slider" className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3 block">
                  Research Depth: <span className="font-bold text-blue-600 dark:text-blue-400">{researchDepth}</span>
                </label>
                <div className="relative">
                  <input
                    id="depth-slider"
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={researchDepth}
                    onChange={(e) => setResearchDepth(Number(e.target.value))}
                    disabled={isLoading}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    aria-label="Research depth"
                  />
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 px-1">
                      {Object.values(depthLabels).map((label) => (
                          <span key={label} className="w-1/5 text-center">{label}</span>
                      ))}
                  </div>
                </div>
              </div>

               {/* Language Selection */}
              <div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">3. Output Language</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {outputLanguages.map((lang) => (
                    <button
                      key={lang.id}
                      onClick={() => setLanguage(lang.id)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus-visible:ring-blue-500 ${
                        language === lang.id
                          ? 'bg-gradient-to-br from-green-500 to-teal-600 border-teal-400 shadow-lg shadow-green-500/20 text-white'
                          : 'bg-white/50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                      }`}
                      aria-pressed={language === lang.id}
                    >
                      <div className="flex items-center gap-3">
                        <GlobeAltIcon className={`w-6 h-6 ${language === lang.id ? 'text-white' : 'text-green-500 dark:text-green-400'}`} />
                        <h4 className={`font-bold ${language === lang.id ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>{lang.title}</h4>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

            </div>
            <button
              onClick={handleStartResearch}
              disabled={isLoading || !topic.trim()}
              className="mt-8 w-full primary-button flex items-center justify-center gap-2 text-lg"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Researching...
                </>
              ) : (
                <>
                  <RocketLaunchIcon className="w-5 h-5" />
                  Start Research
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mt-4 w-full max-w-2xl mx-auto bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-md text-center animate-fade-in">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div className="w-full mt-4">
            {steps.length > 0 && !finalReport && <ProgressBar steps={steps} />}
            
            {finalReport && !isLoading && (
              <ResultsDisplay report={finalReport} sources={sources} topic={topic} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DeepResearcherPage;
