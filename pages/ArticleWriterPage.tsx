import React, { useState, useCallback } from 'react';
import { ResearchStep, Source, StepStatus } from '../types';
import * as geminiService from '../services/geminiService';
import ProgressBar from '../components/ProgressBar';
import ArticleEditor from '../components/ArticleEditor';
import RocketLaunchIcon from '../components/icons/RocketLaunchIcon';
import MegaphoneIcon from '../components/icons/MegaphoneIcon';
import ChatBubbleLeftRightIcon from '../components/icons/ChatBubbleLeftRightIcon';
import SparklesIcon from '../components/icons/SparklesIcon';
import UserGroupIcon from '../components/icons/UserGroupIcon';
import AcademicCapIcon from '../components/icons/AcademicCapIcon';
import BeakerIcon from '../components/icons/BeakerIcon';
import GlobeAltIcon from '../components/icons/GlobeAltIcon';


const articleTones = [
  { id: 'Professional', title: 'Professional', description: 'Formal, informative, and objective.', icon: AcademicCapIcon },
  { id: 'Casual', title: 'Casual', description: 'Friendly, relatable, and conversational.', icon: ChatBubbleLeftRightIcon },
  { id: 'Enthusiastic', title: 'Enthusiastic', description: 'Excited, passionate, and energetic.', icon: SparklesIcon },
  { id: 'Authoritative', title: 'Authoritative', description: 'Confident, expert-driven, and clear.', icon: MegaphoneIcon },
];

const targetAudiences = [
  { id: 'General Public', title: 'General Public', description: 'Easy to understand for everyone.', icon: UserGroupIcon },
  { id: 'Beginners', title: 'Beginners', description: 'For those new to the topic.', icon: AcademicCapIcon },
  { id: 'Experts', title: 'Experts', description: 'Technical and in-depth for specialists.', icon: BeakerIcon },
];

const outputLanguages = [
  { id: 'English', title: 'English' },
  { id: 'Russian', title: 'Русский' },
  { id: 'Uzbek', title: 'Oʻzbekcha' },
];


const ArticleWriterPage: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [tone, setTone] = useState<string>('Professional');
  const [audience, setAudience] = useState<string>('General Public');
  const [language, setLanguage] = useState<string>('English');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<ResearchStep[]>([]);
  const [finalArticle, setFinalArticle] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>([]);

  const updateStepStatus = useCallback((title: string, status: StepStatus) => {
    setSteps(prev => prev.map(step => step.title === title ? { ...step, status } : step));
  }, []);
  
  const addStep = useCallback((step: ResearchStep) => {
    setSteps(prev => [...prev, step]);
  }, []);

  const handleWriteArticle = useCallback(async () => {
    if (!topic.trim()) {
      setError("Please enter an article topic.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setFinalArticle(null);
    setSources([]);
    setSteps([]);

    try {
      // Step 1: Brainstorm subtopics
      setSteps([{ title: 'Brainstorming article sections...', status: StepStatus.IN_PROGRESS }]);
      
      const subtopics = await geminiService.generateSubtopics(topic, "Comprehensive", 4, language); // Use fixed style/depth for article research
      if (subtopics.length === 0) throw new Error("Could not generate article sections. Please try a different topic.");
      
      setSteps([
        { title: 'Brainstormed article sections', status: StepStatus.COMPLETED },
        ...subtopics.map(st => ({ title: `Researching: ${st}`, status: StepStatus.PENDING })),
        { title: 'Writing article draft', status: StepStatus.PENDING }
      ]);
      
      // Step 2: Research each subtopic in parallel
      const researchPromises = subtopics.map(async (subtopic) => {
        const stepTitle = `Researching: ${subtopic}`;
        updateStepStatus(stepTitle, StepStatus.IN_PROGRESS);
        try {
          const result = await geminiService.researchSubtopic(topic, subtopic, "Comprehensive", 4, language);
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

      // Step 3: Write the article
      updateStepStatus('Writing article draft', StepStatus.IN_PROGRESS);
      const articleDraft = await geminiService.writeArticle(topic, accumulatedContent, tone, audience, language);
      updateStepStatus('Writing article draft', StepStatus.COMPLETED);

      // Step 4: Generate image prompts from the article
      addStep({ title: 'Generating image ideas', status: StepStatus.IN_PROGRESS });
      const imagePrompts = await geminiService.generateImagePrompts(articleDraft, language);
      updateStepStatus('Generating image ideas', StepStatus.COMPLETED);

      if (imagePrompts.length > 0) {
        const imageGenerationSteps = imagePrompts.map(p => ({ title: `Generating image: ${p.alt}`, status: StepStatus.PENDING }));
        setSteps(prev => [...prev, ...imageGenerationSteps]);
        
        const imagePromises = imagePrompts.map(async (prompt) => {
          const stepTitle = `Generating image: ${prompt.alt}`;
          updateStepStatus(stepTitle, StepStatus.IN_PROGRESS);
          try {
            const imageData = await geminiService.generateImages(prompt.prompt, '16:9');
            updateStepStatus(stepTitle, StepStatus.COMPLETED);
            return imageData.length > 0 ? { id: prompt.id, alt: prompt.alt, dataUrl: `data:image/jpeg;base64,${imageData[0]}` } : null;
          } catch (error) {
            updateStepStatus(stepTitle, StepStatus.ERROR);
            console.error(`Failed to generate image for prompt: "${prompt.prompt}"`, error);
            return null;
          }
        });
        
        const imageResults = await Promise.all(imagePromises);
        const generatedImages = imageResults.filter((img): img is {id: string; alt: string; dataUrl: string} => img !== null);
        
        if (generatedImages.length > 0) {
            addStep({ title: 'Integrating images into article', status: StepStatus.IN_PROGRESS });
            const finalArticleWithImages = await geminiService.integrateImagesIntoReport(articleDraft, generatedImages);
            setFinalArticle(finalArticleWithImages);
            updateStepStatus('Integrating images into article', StepStatus.COMPLETED);
        } else {
             setFinalArticle(articleDraft);
        }

      } else {
        setFinalArticle(articleDraft);
      }

    } catch (err: any) {
      setError(err.message || "An unknown error occurred.");
      setSteps(prev => prev.map(step => step.status === StepStatus.IN_PROGRESS ? { ...step, status: StepStatus.ERROR } : step));
    } finally {
      setIsLoading(false);
    }
  }, [topic, tone, audience, language, updateStepStatus, addStep]);

  return (
    <div className="flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl">
        <header className="text-center my-10 animate-fade-in-up">
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            AI Article Writer
          </h1>
          <p className="mt-3 text-slate-500 dark:text-slate-400 max-w-xl mx-auto">Generate a complete, well-researched, and illustrated article in one click.</p>
        </header>

        <main className="flex flex-col items-center">
          <div className="w-full p-6 glass-pane rounded-xl shadow-2xl shadow-black/20 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">1. What is your article about?</h2>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., The Future of Renewable Energy Sources"
              className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none h-24"
              disabled={isLoading}
            />
            <div className="mt-6 space-y-6">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">2. Configure your article</h2>
              
              {/* Tone of Voice */}
              <div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">Tone of Voice</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {articleTones.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setTone(item.id)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus-visible:ring-blue-500 ${
                        tone === item.id ? 'bg-gradient-to-br from-indigo-500 to-purple-600 border-purple-400 shadow-lg shadow-indigo-500/20 text-white' : 'bg-white/50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                      }`}
                      aria-pressed={tone === item.id}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className={`w-6 h-6 ${tone === item.id ? 'text-white' : 'text-blue-500 dark:text-blue-400'}`} />
                        <h4 className={`font-bold ${tone === item.id ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>{item.title}</h4>
                      </div>
                      <p className={`text-sm mt-2 ${tone === item.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{item.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Audience */}
              <div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">Target Audience</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {targetAudiences.map((item) => (
                     <button
                      key={item.id}
                      onClick={() => setAudience(item.id)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus-visible:ring-blue-500 ${
                        audience === item.id ? 'bg-gradient-to-br from-cyan-500 to-sky-600 border-sky-400 shadow-lg shadow-cyan-500/20 text-white' : 'bg-white/50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                      }`}
                      aria-pressed={audience === item.id}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className={`w-6 h-6 ${audience === item.id ? 'text-white' : 'text-cyan-500 dark:text-cyan-400'}`} />
                        <h4 className={`font-bold ${audience === item.id ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>{item.title}</h4>
                      </div>
                      <p className={`text-sm mt-2 ${audience === item.id ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>{item.description}</p>
                    </button>
                  ))}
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
              onClick={handleWriteArticle}
              disabled={isLoading || !topic.trim()}
              className="mt-8 w-full primary-button flex items-center justify-center gap-2 text-lg"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Writing...
                </>
              ) : (
                <>
                  <RocketLaunchIcon className="w-5 h-5" />
                  Write Article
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
            {steps.length > 0 && !finalArticle && <ProgressBar steps={steps} />}
            
            {finalArticle && !isLoading && (
              <ArticleEditor initialContent={finalArticle} sources={sources} topic={topic} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ArticleWriterPage;
