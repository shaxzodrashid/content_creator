
import React, { useState, useCallback, useRef, useEffect } from 'react';
import * as geminiService from '../services/geminiService';
import PhotoIcon from '../components/icons/PhotoIcon';
import PencilSquareIcon from '../components/icons/PencilSquareIcon';
import ArrowUpTrayIcon from '../components/icons/ArrowUpTrayIcon';
import ImageViewerModal from '../components/ImageViewerModal';
import CameraIcon from '../components/icons/CameraIcon';
import FilmIcon from '../components/icons/FilmIcon';
import FaceSmileIcon from '../components/icons/FaceSmileIcon';
import SparklesIcon from '../components/icons/SparklesIcon';
import PaintBrushIcon from '../components/icons/PaintBrushIcon';
import CubeIcon from '../components/icons/CubeIcon';
import ClockIcon from '../components/icons/ClockIcon';
import MinusCircleIcon from '../components/icons/MinusCircleIcon';
import ChatBubbleLeftRightIcon from '../components/icons/ChatBubbleLeftRightIcon';
import PaperClipIcon from '../components/icons/PaperClipIcon';
import XMarkIcon from '../components/icons/XMarkIcon';

type Tab = 'generate' | 'edit' | 'chat';

interface ChatPart {
  type: 'text' | 'image';
  content: string; // text content or base64 data url for image
  alt?: string;
}
interface ChatMessage {
  id: number;
  role: 'user' | 'ai';
  parts: ChatPart[];
}


const imageStyles = [
  { id: 'photographic', name: 'Photographic', description: 'Ultra-realistic, detailed images.', icon: CameraIcon, promptSuffix: 'photorealistic, 4k, detailed, professional photography' },
  { id: 'cinematic', name: 'Cinematic', description: 'Dramatic, wide-screen feel.', icon: FilmIcon, promptSuffix: 'cinematic lighting, dramatic, movie still, epic, wide angle' },
  { id: 'anime', name: 'Anime', description: 'Japanese animation style.', icon: FaceSmileIcon, promptSuffix: 'anime style, cel shaded, vibrant colors, detailed background' },
  { id: 'fantasy', name: 'Fantasy Art', description: 'Imaginative and epic scenes.', icon: SparklesIcon, promptSuffix: 'fantasy art, digital painting, epic, detailed, magical' },
  { id: 'watercolor', name: 'Watercolor', description: 'Soft, blended, artistic look.', icon: PaintBrushIcon, promptSuffix: 'watercolor painting, soft edges, blended colors, artistic' },
  { id: '3d-render', name: '3D Render', description: 'Polished, computer-generated feel.', icon: CubeIcon, promptSuffix: '3d render, octane render, polished, detailed, CGI' },
  { id: 'retro', name: 'Retro', description: 'Vintage, 80s or 90s aesthetic.', icon: ClockIcon, promptSuffix: 'retro style, 1980s, vintage, grainy film, nostalgic' },
  { id: 'minimalist', name: 'Minimalist', description: 'Simple lines, clean, modern.', icon: MinusCircleIcon, promptSuffix: 'minimalist, simple, clean lines, modern design' },
];

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        const result = reader.result as string;
        // remove data:image/...;base64, prefix
        resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });
  
const dataURLtoFile = (dataurl: string, filename: string): File => {
    const arr = dataurl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) {
        throw new Error('Invalid data URL');
    }
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);

    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }

    return new File([u8arr], filename, { type: mime });
};

const ImageStudioPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('generate');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Generate state
    const [generatePrompt, setGeneratePrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [imageStyle, setImageStyle] = useState('photographic');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    
    // Edit state
    const [editPrompt, setEditPrompt] = useState('');
    const [originalImage, setOriginalImage] = useState<{file: File, dataUrl: string} | null>(null);
    const [editedImage, setEditedImage] = useState<string | null>(null);
    
    // Chat state
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [chatPrompt, setChatPrompt] = useState('');
    const [chatImage, setChatImage] = useState<{file: File, dataUrl: string} | null>(null);
    const chatHistoryRef = useRef<HTMLDivElement>(null);
    
    // Common state
    const [isDragging, setIsDragging] = useState(false);
    const [viewingImage, setViewingImage] = useState<{src: string, alt: string} | null>(null);

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleTabChange = (tab: Tab) => {
        setActiveTab(tab);
        setError(null); // Clear errors when switching tabs
    };
    
    const handleGenerate = async () => {
        if (!generatePrompt.trim()) {
            setError('Please enter a prompt.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);

        try {
            const selectedStyle = imageStyles.find(s => s.id === imageStyle);
            const fullPrompt = selectedStyle
                ? `${generatePrompt}, ${selectedStyle.promptSuffix}`
                : generatePrompt;
            const images = await geminiService.generateImages(fullPrompt, aspectRatio);
            if (images.length > 0) {
                setGeneratedImage(images[0]);
            }
        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSendToChat = () => {
        if (!generatedImage) return;
        
        const imageUrl = `data:image/jpeg;base64,${generatedImage}`;
        const imageFile = dataURLtoFile(imageUrl, 'generated-image.jpeg');
        
        setChatImage({ file: imageFile, dataUrl: imageUrl });
        setChatHistory([{
            id: Date.now(),
            role: 'ai',
            parts: [{ type: 'text', content: "I'm ready to edit! What changes would you like to make?" }]
        }]);
        setActiveTab('chat');
        setGeneratedImage(null);
        setGeneratePrompt('');
    };

    const handleFileUpload = (file: File | null, target: 'edit' | 'chat') => {
        if (file) {
            const fileData = { file, dataUrl: URL.createObjectURL(file) };
            if (target === 'edit') {
                setOriginalImage(fileData);
                setEditedImage(null);
            } else {
                setChatImage(fileData);
                setChatHistory([{
                    id: Date.now(),
                    role: 'ai',
                    parts: [{ type: 'text', content: "I'm ready to edit! What changes would you like to make?" }]
                }]);
            }
            setError(null);
        }
    };

    const handleFileChangeEvent = (e: React.ChangeEvent<HTMLInputElement>, target: 'edit' | 'chat') => {
        handleFileUpload(e.target.files?.[0] || null, target);
    };
    
    const handleDragEvents = (e: React.DragEvent<HTMLDivElement>, isEntering: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(isEntering);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, target: 'edit' | 'chat') => {
        handleDragEvents(e, false);
        handleFileUpload(e.dataTransfer.files?.[0] || null, target);
    };

    const handleEdit = async () => {
        if (!originalImage) {
            setError('Please upload an image to edit.');
            return;
        }
        if (!editPrompt.trim()) {
            setError('Please enter an editing instruction.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setEditedImage(null);

        try {
            const base64Data = await fileToBase64(originalImage.file);
            const editedData = await geminiService.editImage(base64Data, originalImage.file.type, editPrompt);
            setEditedImage(editedData);

        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleChatSend = async () => {
        if (!chatImage) {
            setError('Please upload an image to start chatting.');
            return;
        }
        if (!chatPrompt.trim()) {
            setError('Please enter a message.');
            return;
        }

        const userMessage: ChatMessage = {
            id: Date.now(),
            role: 'user',
            parts: [{ type: 'text', content: chatPrompt }]
        };
        setChatHistory(prev => [...prev, userMessage]);
        const currentPrompt = chatPrompt;
        setChatPrompt('');
        setIsLoading(true);
        setError(null);

        try {
            const base64Data = await fileToBase64(chatImage.file);
            const result = await geminiService.chatWithImageAI(base64Data, chatImage.file.type, currentPrompt);

            const aiParts: ChatPart[] = [];
            if (result.text) {
                aiParts.push({ type: 'text', content: result.text });
            }
            if (result.image) {
                const newImageDataUrl = `data:image/jpeg;base64,${result.image}`;
                aiParts.push({ type: 'image', content: newImageDataUrl, alt: `AI generated image based on: ${currentPrompt}` });
                
                const newImageFile = dataURLtoFile(newImageDataUrl, `edited-image-${Date.now()}.jpeg`);
                setChatImage({ file: newImageFile, dataUrl: newImageDataUrl });
            }
            
            if (aiParts.length > 0) {
                const aiMessage: ChatMessage = { id: Date.now() + 1, role: 'ai', parts: aiParts };
                setChatHistory(prev => [...prev, aiMessage]);
            }

        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
            const errorMessage: ChatMessage = {
                id: Date.now() + 1,
                role: 'ai',
                parts: [{ type: 'text', content: `Sorry, I encountered an error: ${err.message}`}]
            }
            setChatHistory(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };


    const renderFileUpload = (id: string, target: 'edit' | 'chat') => (
         <div 
            className={`w-full p-6 border-2 border-dashed border-slate-400 dark:border-slate-600 rounded-lg text-center cursor-pointer hover:border-blue-500 transition-all duration-300 relative overflow-hidden ${isDragging ? 'border-blue-500 bg-blue-500/10' : ''}`}
            onClick={() => document.getElementById(id)?.click()}
            onDragEnter={e => handleDragEvents(e, true)}
            onDragLeave={e => handleDragEvents(e, false)}
            onDragOver={e => e.preventDefault()}
            onDrop={e => handleDrop(e, target)}
        >
            <div className={`absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 transition-opacity duration-300 ${isDragging ? 'opacity-100' : 'opacity-0'}`}></div>
             <input type="file" id={id} className="hidden" accept="image/png, image/jpeg, image/webp" onChange={e => handleFileChangeEvent(e, target)} />
            <ArrowUpTrayIcon className="w-8 h-8 mx-auto text-slate-500 dark:text-slate-400 mb-2"/>
            <p className="text-slate-600 dark:text-slate-300">Click to upload or drag and drop</p>
            <p className="text-xs text-slate-500">PNG, JPG, or WEBP</p>
        </div>
    );

    const renderGenerateTab = () => (
        <div className="space-y-6 animate-fade-in">
            <div>
                <label htmlFor="generate-prompt" className="block text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">1. Prompt</label>
                <textarea
                  id="generate-prompt"
                  value={generatePrompt}
                  onChange={(e) => setGeneratePrompt(e.target.value)}
                  placeholder="e.g., A futuristic cityscape at sunset"
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none h-24"
                  disabled={isLoading}
                />
            </div>
            <div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">2. Style</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {imageStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setImageStyle(style.id)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-color)] focus-visible:ring-blue-500 ${
                        imageStyle === style.id
                          ? 'bg-gradient-to-br from-indigo-500 to-purple-600 border-purple-400 shadow-lg shadow-indigo-500/20 text-white'
                          : 'bg-white/50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                      }`}
                      aria-pressed={imageStyle === style.id}
                    >
                      <div className="flex items-center gap-3">
                        <style.icon className={`w-6 h-6 ${imageStyle === style.id ? 'text-white' : 'text-blue-500 dark:text-blue-400'}`} />
                        <h4 className={`font-bold ${imageStyle === style.id ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>{style.name}</h4>
                      </div>
                      <p className={`text-sm mt-2 ${imageStyle === style.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{style.description}</p>
                    </button>
                  ))}
                </div>
            </div>
            <div>
                <label htmlFor="aspect-ratio" className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">3. Aspect Ratio</label>
                <select 
                    id="aspect-ratio"
                    value={aspectRatio}
                    onChange={e => setAspectRatio(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200"
                    disabled={isLoading}
                >
                    <option value="1:1">Square (1:1)</option>
                    <option value="16:9">Widescreen (16:9)</option>
                    <option value="9:16">Portrait (9:16)</option>
                    <option value="4:3">Landscape (4:3)</option>
                    <option value="3:4">Tall (3:4)</option>
                </select>
            </div>
            <button
                onClick={handleGenerate}
                disabled={isLoading || !generatePrompt.trim()}
                className="w-full primary-button flex items-center justify-center gap-2"
            >
                {isLoading ? 'Generating...' : 'Generate'}
            </button>
        </div>
    );

    const renderEditTab = () => (
        <div className="space-y-4 animate-fade-in">
            {!originalImage ? renderFileUpload('edit-file-upload', 'edit') : (
                <div className="text-center">
                     <img src={originalImage.dataUrl} alt="Original" className="max-h-64 mx-auto rounded-lg shadow-lg shadow-black/30 border border-slate-200 dark:border-slate-700" />
                     <button onClick={() => setOriginalImage(null)} className="text-sm text-cyan-600 dark:text-cyan-400 hover:underline mt-2">Change image</button>
                </div>
            )}
            <textarea
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder="e.g., Add a pair of sunglasses to the cat"
              className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none h-24"
              disabled={isLoading || !originalImage}
            />
            <button
                onClick={handleEdit}
                disabled={isLoading || !editPrompt.trim() || !originalImage}
                className="w-full primary-button flex items-center justify-center gap-2"
            >
                {isLoading ? 'Editing...' : 'Edit Image'}
            </button>
        </div>
    );

    const renderChatTab = () => {
        if (!chatImage) {
            return <div className="animate-fade-in">{renderFileUpload('chat-file-upload', 'chat')}</div>;
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in h-[70vh]">
                {/* Left: Image subject */}
                <div className="flex flex-col items-center justify-center p-4 bg-slate-100 dark:bg-slate-900/50 rounded-lg">
                    <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-3">Image in focus</h3>
                    <img src={chatImage.dataUrl} alt="Current image for chat" className="max-w-full max-h-80 object-contain rounded-lg shadow-lg" />
                     <button onClick={() => setChatImage(null)} className="text-sm text-cyan-600 dark:text-cyan-400 hover:underline mt-3">Start over with a new image</button>
                </div>

                {/* Right: Chat History and Input */}
                <div className="flex flex-col h-full">
                    <div ref={chatHistoryRef} className="flex-1 overflow-y-auto space-y-4 p-4 glass-pane rounded-t-lg" role="log">
                        {chatHistory.map(message => (
                            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs lg:max-w-md rounded-xl p-3 ${message.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'}`}>
                                    {message.parts.map((part, index) => (
                                        part.type === 'text' ? <p key={index} className="whitespace-pre-wrap">{part.content}</p> : (
                                            <button key={index} onClick={() => setViewingImage({src: part.content, alt: part.alt || ''})} className="mt-2 block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg group">
                                                <img src={part.content} alt={part.alt || ''} className="rounded-lg cursor-pointer transition-transform duration-300 group-hover:scale-105" />
                                            </button>
                                        )
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); handleChatSend(); }} className="p-4 border-t border-slate-300 dark:border-slate-700 glass-pane rounded-b-lg">
                         <div className="flex items-center gap-2">
                            <textarea
                                value={chatPrompt}
                                onChange={(e) => setChatPrompt(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend(); } }}
                                placeholder="Type your edit request..."
                                className="w-full p-2 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none"
                                disabled={isLoading}
                                rows={2}
                            />
                            <button type="submit" disabled={isLoading || !chatPrompt.trim()} className="primary-button h-full">
                                {isLoading ? <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : 'Send'}
                            </button>
                         </div>
                    </form>
                </div>
            </div>
        );
    };

    const renderResults = () => {
        if (isLoading && activeTab !== 'chat') {
            return (
                <div className="mt-8 flex justify-center items-center h-48">
                    <svg className="animate-spin h-8 w-8 text-blue-500 dark:text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                </div>
            )
        }

        if (activeTab === 'generate' && generatedImage) {
            const imageUrl = `data:image/jpeg;base64,${generatedImage}`;
            return (
                <div className="mt-8 animate-fade-in-up">
                    <h3 className="text-xl font-semibold mb-4 text-center text-slate-800 dark:text-slate-200">Generated Image</h3>
                    <button
                        onClick={() => setViewingImage({ src: imageUrl, alt: generatePrompt })}
                        className="block mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900 rounded-lg group"
                        aria-label={`View larger image: ${generatePrompt}`}
                    >
                        <img src={imageUrl} alt={generatePrompt || 'Generated by AI'} className="rounded-lg shadow-2xl shadow-black/30 border border-slate-200 dark:border-slate-700 max-w-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]" />
                    </button>
                    <div className="mt-4 flex justify-center">
                        <button
                            onClick={handleSendToChat}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <ChatBubbleLeftRightIcon className="w-5 h-5" />
                            Chat with this Image
                        </button>
                    </div>
                </div>
            );
        }

        if (activeTab === 'edit' && editedImage) {
            const editedImageUrl = `data:image/jpeg;base64,${editedImage}`;
            return (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
                    <div>
                        <h3 className="text-xl font-semibold mb-4 text-center text-slate-500 dark:text-slate-400">Original</h3>
                        <img src={originalImage!.dataUrl} alt="Original image to be edited" className="rounded-lg mx-auto shadow-xl shadow-black/30 border border-slate-200 dark:border-slate-700 max-w-full" />
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold mb-4 text-center text-slate-800 dark:text-slate-200">Edited</h3>
                         <button
                            onClick={() => setViewingImage({ src: editedImageUrl, alt: `Edited image: ${editPrompt}` })}
                            className="block mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900 rounded-lg group"
                            aria-label={`View larger image: Edited image: ${editPrompt}`}
                        >
                            <img src={editedImageUrl} alt={editPrompt || 'Edited by AI'} className="rounded-lg shadow-2xl shadow-black/30 border border-slate-200 dark:border-slate-700 max-w-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]" />
                        </button>
                    </div>
                </div>
            )
        }

        return null;
    }


    return (
        <div className="flex flex-col items-center p-4 sm:p-6 lg:p-8">
            <ImageViewerModal
                isOpen={!!viewingImage}
                onClose={() => setViewingImage(null)}
                src={viewingImage?.src || null}
                alt={viewingImage?.alt || null}
            />
            <div className="w-full max-w-6xl">
                <header className="text-center my-10 animate-fade-in-up">
                    <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
                        Image Studio
                    </h1>
                    <p className="mt-3 text-slate-500 dark:text-slate-400">Create, edit, and chat with images using the power of AI</p>
                </header>
                <main className="flex flex-col items-center">
                    <div className="w-full p-6 glass-pane rounded-xl shadow-2xl shadow-black/20 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <div className="mb-4">
                            <nav className="flex space-x-6" aria-label="Tabs">
                                <button onClick={() => handleTabChange('generate')} className={`${activeTab === 'generate' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'} group relative inline-flex items-center py-3 px-1 font-medium text-sm transition-colors`}>
                                    <PhotoIcon className="w-5 h-5 mr-2" />
                                    Generate
                                    {activeTab === 'generate' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 dark:bg-blue-400 rounded-full animate-fade-in"></span>}
                                </button>
                                <button onClick={() => handleTabChange('edit')} className={`${activeTab === 'edit' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'} group relative inline-flex items-center py-3 px-1 font-medium text-sm transition-colors`}>
                                    <PencilSquareIcon className="w-5 h-5 mr-2" />
                                    Edit
                                    {activeTab === 'edit' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 dark:bg-blue-400 rounded-full animate-fade-in"></span>}
                                </button>
                                 <button onClick={() => handleTabChange('chat')} className={`${activeTab === 'chat' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'} group relative inline-flex items-center py-3 px-1 font-medium text-sm transition-colors`}>
                                    <ChatBubbleLeftRightIcon className="w-5 h-5 mr-2" />
                                    Chat
                                    {activeTab === 'chat' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 dark:bg-blue-400 rounded-full animate-fade-in"></span>}
                                </button>
                            </nav>
                        </div>

                        {activeTab === 'generate' ? renderGenerateTab() : activeTab === 'edit' ? renderEditTab() : renderChatTab()}
                    </div>
                    
                    {error && (
                        <div className="mt-4 w-full bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-md text-center animate-fade-in">
                            <strong>Error:</strong> {error}
                        </div>
                    )}
                    
                    <div className="w-full max-w-4xl">
                        {renderResults()}
                    </div>

                </main>
            </div>
        </div>
    );
};

export default ImageStudioPage;
