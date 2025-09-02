
import React, { useState, useCallback } from 'react';
import * as geminiService from '../services/geminiService';
import PhotoIcon from '../components/icons/PhotoIcon';
import PencilSquareIcon from '../components/icons/PencilSquareIcon';
import ArrowUpTrayIcon from '../components/icons/ArrowUpTrayIcon';
import ImageViewerModal from '../components/ImageViewerModal';

type Tab = 'generate' | 'edit';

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

const ImageStudioPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('generate');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Generate state
    const [generatePrompt, setGeneratePrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    
    // Edit state
    const [editPrompt, setEditPrompt] = useState('');
    const [originalImage, setOriginalImage] = useState<{file: File, dataUrl: string} | null>(null);
    const [editedImage, setEditedImage] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [viewingImage, setViewingImage] = useState<{src: string, alt: string} | null>(null);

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
            const images = await geminiService.generateImages(generatePrompt, aspectRatio);
            if (images.length > 0) {
                setGeneratedImage(images[0]);
            }
        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setOriginalImage({ file, dataUrl: URL.createObjectURL(file) });
            setEditedImage(null);
        }
    };
    
    const handleDragEvents = (e: React.DragEvent<HTMLDivElement>, isEntering: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(isEntering);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        handleDragEvents(e, false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
             setOriginalImage({ file, dataUrl: URL.createObjectURL(file) });
             setEditedImage(null);
        }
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

    const renderGenerateTab = () => (
        <div className="space-y-4 animate-fade-in">
            <textarea
              value={generatePrompt}
              onChange={(e) => setGeneratePrompt(e.target.value)}
              placeholder="e.g., A futuristic cityscape at sunset, cinematic lighting"
              className="w-full p-3 bg-slate-900/80 border border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 text-slate-100 resize-none h-24"
              disabled={isLoading}
            />
            <div className="flex items-center gap-4">
                <label htmlFor="aspect-ratio" className="text-slate-300 font-medium">Aspect Ratio:</label>
                <select 
                    id="aspect-ratio"
                    value={aspectRatio}
                    onChange={e => setAspectRatio(e.target.value)}
                    className="bg-slate-900/80 border border-slate-700 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200"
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
            {!originalImage ? (
                <div 
                    className={`w-full p-6 border-2 border-dashed border-slate-600 rounded-lg text-center cursor-pointer hover:border-blue-500 transition-all duration-300 relative overflow-hidden ${isDragging ? 'border-blue-500' : ''}`}
                    onClick={() => document.getElementById('file-upload')?.click()}
                    onDragEnter={e => handleDragEvents(e, true)}
                    onDragLeave={e => handleDragEvents(e, false)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={handleDrop}
                >
                    <div className={`absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 transition-opacity duration-300 ${isDragging ? 'opacity-100' : 'opacity-0'}`}></div>
                     <input type="file" id="file-upload" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
                    <ArrowUpTrayIcon className="w-8 h-8 mx-auto text-slate-400 mb-2"/>
                    <p className="text-slate-300">Click to upload or drag and drop</p>
                    <p className="text-xs text-slate-500">PNG, JPG, or WEBP</p>
                </div>
            ) : (
                <div className="text-center">
                     <img src={originalImage.dataUrl} alt="Original" className="max-h-64 mx-auto rounded-lg shadow-lg shadow-black/30 border border-slate-700" />
                     <button onClick={() => setOriginalImage(null)} className="text-sm text-cyan-400 hover:underline mt-2">Change image</button>
                </div>
            )}
            <textarea
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder="e.g., Add a pair of sunglasses to the cat"
              className="w-full p-3 bg-slate-900/80 border border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 text-slate-100 resize-none h-24"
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

    const renderResults = () => {
        if (isLoading) {
            return (
                <div className="mt-8 flex justify-center items-center h-48">
                    <svg className="animate-spin h-8 w-8 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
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
                    <h3 className="text-xl font-semibold mb-4 text-center text-slate-200">Generated Image</h3>
                    <button
                        onClick={() => setViewingImage({ src: imageUrl, alt: generatePrompt })}
                        className="block mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900 rounded-lg group"
                        aria-label={`View larger image: ${generatePrompt}`}
                    >
                        <img src={imageUrl} alt={generatePrompt || 'Generated by AI'} className="rounded-lg shadow-2xl shadow-black/30 border border-slate-700 max-w-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]" />
                    </button>
                </div>
            );
        }

        if (activeTab === 'edit' && editedImage) {
            const editedImageUrl = `data:image/jpeg;base64,${editedImage}`;
            return (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
                    <div>
                        <h3 className="text-xl font-semibold mb-4 text-center text-slate-400">Original</h3>
                        <img src={originalImage!.dataUrl} alt="Original image to be edited" className="rounded-lg mx-auto shadow-xl shadow-black/30 border border-slate-700 max-w-full" />
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold mb-4 text-center text-slate-200">Edited</h3>
                         <button
                            onClick={() => setViewingImage({ src: editedImageUrl, alt: `Edited image: ${editPrompt}` })}
                            className="block mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900 rounded-lg group"
                            aria-label={`View larger image: Edited image: ${editPrompt}`}
                        >
                            <img src={editedImageUrl} alt={editPrompt || 'Edited by AI'} className="rounded-lg shadow-2xl shadow-black/30 border border-slate-700 max-w-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]" />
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
            <div className="w-full max-w-4xl">
                <header className="text-center my-10 animate-fade-in-up">
                    <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
                        Image Studio
                    </h1>
                    <p className="mt-3 text-slate-400">Create and edit images with the power of AI</p>
                </header>
                <main className="flex flex-col items-center">
                    <div className="w-full p-6 glass-pane rounded-xl shadow-2xl shadow-black/20 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <div className="mb-4">
                            <nav className="flex space-x-6" aria-label="Tabs">
                                <button onClick={() => handleTabChange('generate')} className={`${activeTab === 'generate' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'} group relative inline-flex items-center py-3 px-1 font-medium text-sm transition-colors`}>
                                    <PhotoIcon className="w-5 h-5 mr-2" />
                                    Generate
                                    {activeTab === 'generate' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-400 rounded-full animate-fade-in"></span>}
                                </button>
                                <button onClick={() => handleTabChange('edit')} className={`${activeTab === 'edit' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'} group relative inline-flex items-center py-3 px-1 font-medium text-sm transition-colors`}>
                                    <PencilSquareIcon className="w-5 h-5 mr-2" />
                                    Edit
                                    {activeTab === 'edit' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-400 rounded-full animate-fade-in"></span>}
                                </button>
                            </nav>
                        </div>

                        {activeTab === 'generate' ? renderGenerateTab() : renderEditTab()}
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