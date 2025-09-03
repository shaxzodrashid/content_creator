import React, { useState, useMemo, useEffect } from 'react';
import { Source } from '../types';
import ChevronDownIcon from './icons/ChevronDownIcon';
import ArrowDownTrayIcon from './icons/ArrowDownTrayIcon';
import DocumentTextIcon from './icons/DocumentTextIcon';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import ImageViewerModal from './ImageViewerModal';

// Helper function to parse inline markdown elements (bold, italic, code)
const parseInline = (text: string): React.ReactNode => {
    if (!text) return null;
    // Regex for **bold**, *italic*, and `code`. Non-greedy.
    const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
    const parts = text.split(regex);
    
    return parts.filter(part => part).map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index} className="dark:text-slate-100">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return <code key={index} className="bg-slate-200 dark:bg-slate-700 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded text-sm font-mono">{part.slice(1, -1)}</code>;
        }
        return part;
    });
};

// Main component to render markdown content
const MarkdownRenderer: React.FC<{ content: string; onImageClick: (src: string, alt: string) => void }> = ({ content, onImageClick }) => {
    const elements = useMemo(() => {
        if (!content) return [];
        
        const imageSplitRegex = /(!\[.*?\]\(data:image\/[^;]+;base64,[A-Za-z0-9+/=]+\))/g;
        const imageParseRegex = /!\[(.*?)\]\((data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)\)/;

        const blocks = content.split(/\n\s*\n/);
        const renderedElements: React.ReactNode[] = [];
        let elementKey = 0;

        for (const block of blocks) {
            const trimmedBlock = block.trim();
            if (!trimmedBlock) continue;
            
            if (trimmedBlock.startsWith('### ')) {
                renderedElements.push(<h3 key={`block-${elementKey++}`} className="text-lg font-semibold mt-3 mb-1 text-slate-800 dark:text-slate-200">{parseInline(trimmedBlock.substring(4))}</h3>);
                continue;
            }
            if (trimmedBlock.startsWith('## ')) {
                renderedElements.push(<h2 key={`block-${elementKey++}`} className="text-xl font-semibold mt-4 mb-2 text-slate-900 dark:text-slate-100 border-b border-slate-300 dark:border-slate-700 pb-2">{parseInline(trimmedBlock.substring(3))}</h2>);
                continue;
            }
            if (trimmedBlock.startsWith('# ')) {
                renderedElements.push(<h1 key={`block-${elementKey++}`} className="text-2xl font-bold mt-6 mb-3 text-slate-900 dark:text-white">{parseInline(trimmedBlock.substring(2))}</h1>);
                continue;
            }

            const listLines = trimmedBlock.split('\n');
            const isUnorderedList = listLines.every(line => line.trim().startsWith('* ') || line.trim().startsWith('- '));
            const isOrderedList = listLines.every(line => /^\s*\d+\.\s/.test(line.trim()));

            if (isUnorderedList) {
                const items = listLines.map((line, index) => (
                    <li key={index}>{parseInline(line.trim().substring(2))}</li>
                ));
                renderedElements.push(<ul key={`block-${elementKey++}`} className="list-disc pl-6 space-y-2 my-4">{items}</ul>);
                continue;
            }
            if (isOrderedList) {
                const items = listLines.map((line, index) => (
                    <li key={index}>{parseInline(line.trim().replace(/^\d+\.\s/, ''))}</li>
                ));
                renderedElements.push(<ol key={`block-${elementKey++}`} className="list-decimal pl-6 space-y-2 my-4">{items}</ol>);
                continue;
            }
            
            const subBlocks = trimmedBlock.split(imageSplitRegex);

            for (const subBlock of subBlocks) {
                if (!subBlock) continue;
                
                const imageMatch = subBlock.match(imageParseRegex);
                if (imageMatch) {
                    const [, alt, src] = imageMatch;
                    renderedElements.push(
                        <div key={`sub-block-${elementKey++}`} className="my-6 flex justify-center">
                            <button
                                onClick={() => onImageClick(src, alt)}
                                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--pane-color)] rounded-lg group"
                                aria-label={`View larger image: ${alt}`}
                            >
                                <img
                                    src={src}
                                    alt={alt}
                                    className="max-w-full lg:max-w-2xl rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]"
                                />
                            </button>
                        </div>
                    );
                } else if (subBlock.trim()) {
                    renderedElements.push(<p key={`sub-block-${elementKey++}`} className="my-4 leading-relaxed">{parseInline(subBlock)}</p>);
                }
            }
        }
        return renderedElements;
    }, [content, onImageClick]);

    return <>{elements}</>;
};

interface ArticleEditorProps {
  initialContent: string;
  sources: Source[];
  topic: string;
}

const ArticleEditor: React.FC<ArticleEditorProps> = ({ initialContent, sources, topic }) => {
  const [content, setContent] = useState(initialContent);
  const [isSourcesOpen, setIsSourcesOpen] = useState(false);
  const [viewingImage, setViewingImage] = useState<{src: string, alt: string} | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const [isSavingMd, setIsSavingMd] = useState(false);
  const [isAuthorModalOpen, setIsAuthorModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
            setIsAuthorModalOpen(false);
        }
    };
    if (isAuthorModalOpen) {
        window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAuthorModalOpen]);

  const generateAndDownloadZip = async () => {
    if (!authorName.trim()) {
        alert("Please provide an author name.");
        return;
    }
    setIsSavingMd(true);

    try {
        const zip = new JSZip();
        const imgFolder = zip.folder("images");
        if (!imgFolder) {
            throw new Error("Could not create images folder in zip");
        }

        let finalContent = content;
        const imageRegex = /!\[(.*?)\]\((data:image\/(.*?);base64,([^)]+))\)/g;
        const imagesToProcess = Array.from(content.matchAll(imageRegex));
        
        imagesToProcess.forEach((match, index) => {
            const [fullMatch, alt, dataUrl, mimeType, base64Data] = match;
            const fileExtension = mimeType === 'jpeg' ? 'jpg' : mimeType;
            const fileName = `image_${index + 1}.${fileExtension}`;
            const localPath = `./images/${fileName}`;

            imgFolder.file(fileName, base64Data, { base64: true });
            finalContent = finalContent.replace(dataUrl, localPath);
        });

        const titleMatch = content.match(/^# (.*)/m);
        const articleTitle = titleMatch ? titleMatch[1] : topic;
        const date = new Date().toISOString().split('T')[0];

        const frontMatter = `---
title: "${articleTitle.replace(/"/g, '\\"')}"
author: "${authorName.replace(/"/g, '\\"')}"
date: ${date}
---`;

        const fullMarkdown = `${frontMatter}\n\n${finalContent}`;
        zip.file("article.md", fullMarkdown);

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        const safeTopic = topic.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
        link.download = `${safeTopic || 'article'}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Error generating ZIP:", error);
        alert("An error occurred while generating the ZIP file.");
    } finally {
        setIsSavingMd(false);
        setIsAuthorModalOpen(false);
        setAuthorName('');
    }
  };

  const handleSavePdf = async () => {
    if (isSavingPdf) return;
    setIsSavingPdf(true);
    await new Promise(res => setTimeout(res, 50));

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
        const MARGIN = { TOP: 60, BOTTOM: 60, LEFT: 60, RIGHT: 60 };
        const PAGE_WIDTH = pdf.internal.pageSize.getWidth();
        const PAGE_HEIGHT = pdf.internal.pageSize.getHeight();
        const CONTENT_WIDTH = PAGE_WIDTH - MARGIN.LEFT - MARGIN.RIGHT;
        let y = MARGIN.TOP;

        const FONT = { HEADINGS: 'helvetica', BODY: 'times' };
        const COLOR = { TEXT: '#000000', LINK: '#0000EE' };
        
        const checkPageBreak = (elementHeight: number) => {
            if (y + elementHeight > PAGE_HEIGHT - MARGIN.BOTTOM) {
                pdf.addPage();
                y = MARGIN.TOP;
            }
        };

        const renderStyledText = (text: string, options: {
            fontSize: number;
            lineHeightFactor: number;
            spaceAfter: number;
            initialIndent?: number;
            hangingIndent?: number;
        }) => {
            const { fontSize, lineHeightFactor, spaceAfter, initialIndent = 0, hangingIndent = 0 } = options;
            const lineHeight = fontSize * lineHeightFactor;
            pdf.setFontSize(fontSize);
            pdf.setTextColor(COLOR.TEXT);

            const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
            const parts = text.split(regex).filter(Boolean);

            let currentX = MARGIN.LEFT + initialIndent;
            let isFirstLine = true;
            
            const lines = pdf.splitTextToSize(text, CONTENT_WIDTH - (isFirstLine ? initialIndent : hangingIndent));

            for(const line of lines) {
                checkPageBreak(lineHeight);
                pdf.text(line, MARGIN.LEFT + (isFirstLine ? initialIndent : hangingIndent), y);
                y += lineHeight;
                isFirstLine = false;
            }

            y += spaceAfter;
        };
        const imageParseRegex = /!\[(.*?)\]\((data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)\)/;
        const blocks = content.split(/\n\s*\n/);

        for (const block of blocks) {
            const trimmedBlock = block.trim();
            if (!trimmedBlock) continue;
            
            const imageMatch = trimmedBlock.match(imageParseRegex);
            
            if (trimmedBlock.startsWith('# ')) {
                checkPageBreak(24 * 1.2 + 15);
                pdf.setFont(FONT.HEADINGS, 'bold');
                renderStyledText(trimmedBlock.substring(2), { fontSize: 24, lineHeightFactor: 1.2, spaceAfter: 15 });
            } else if (trimmedBlock.startsWith('## ')) {
                checkPageBreak(18 * 1.2 + 12);
                pdf.setFont(FONT.HEADINGS, 'bold');
                renderStyledText(trimmedBlock.substring(3), { fontSize: 18, lineHeightFactor: 1.2, spaceAfter: 12 });
            } else if (trimmedBlock.startsWith('### ')) {
                checkPageBreak(14 * 1.2 + 10);
                pdf.setFont(FONT.HEADINGS, 'bold');
                renderStyledText(trimmedBlock.substring(4), { fontSize: 14, lineHeightFactor: 1.2, spaceAfter: 10 });
            } else if (imageMatch) {
                const [, , src] = imageMatch;
                try {
                    const SPACE_BEFORE = 10;
                    const SPACE_AFTER = 15;
                    const effectiveSpaceBefore = y > MARGIN.TOP + 1 ? SPACE_BEFORE : 0;
                    
                    const imgProps = pdf.getImageProperties(src);
                    const ratio = imgProps.height / imgProps.width;
                    const imgWidth = CONTENT_WIDTH;
                    const imgHeight = imgWidth * ratio;

                    checkPageBreak(effectiveSpaceBefore + imgHeight + SPACE_AFTER);
                    
                    y += effectiveSpaceBefore;

                    pdf.addImage(src, imgProps.fileType, MARGIN.LEFT, y, imgWidth, imgHeight);
                    y += imgHeight + SPACE_AFTER;
                } catch (e) {
                    console.error("Failed to add image to PDF", e);
                    renderStyledText('[Image could not be displayed]', { fontSize: 10, lineHeightFactor: 1.4, spaceAfter: 10 });
                }
            } else {
                const listLines = trimmedBlock.split('\n');
                const isUnorderedList = listLines.every(line => line.trim().startsWith('* ') || line.trim().startsWith('- '));
                const isOrderedList = listLines.every(line => /^\s*\d+\.\s/.test(line.trim()));

                if (isUnorderedList || isOrderedList) {
                    for (const [index, line] of listLines.entries()) {
                        const indent = 20;
                        checkPageBreak(10 * 1.4 + 5);
                        pdf.setFont(FONT.BODY, 'normal');
                        pdf.setFontSize(10);

                        if(isUnorderedList) {
                            pdf.text('•', MARGIN.LEFT, y);
                            renderStyledText(line.trim().substring(2), { fontSize: 10, lineHeightFactor: 1.4, spaceAfter: 5, initialIndent: indent, hangingIndent: indent });
                        } else {
                            const itemNumber = `${index + 1}.`;
                            pdf.text(itemNumber, MARGIN.LEFT, y);
                            renderStyledText(line.trim().replace(/^\d+\.\s/, ''), { fontSize: 10, lineHeightFactor: 1.4, spaceAfter: 5, initialIndent: indent, hangingIndent: indent });
                        }
                    }
                    y += 10;
                } else {
                    checkPageBreak(10 * 1.4 + 10);
                    renderStyledText(trimmedBlock, { fontSize: 11, lineHeightFactor: 1.4, spaceAfter: 10 });
                }
            }
        }
        
        if (sources.length > 0) {
            checkPageBreak(60 + 18 * 1.2);
            pdf.addPage();
            y = MARGIN.TOP;
            
            pdf.setFont(FONT.HEADINGS, 'bold');
            renderStyledText('Sources', { fontSize: 18, lineHeightFactor: 1.2, spaceAfter: 15 });
            
            for (const source of sources) {
                const text = `${source.title}`;
                const textLines = pdf.splitTextToSize(text, CONTENT_WIDTH);
                const textHeight = textLines.length * (9 * 1.2);
                checkPageBreak(textHeight + 5);
                
                pdf.setFont(FONT.BODY, 'normal');
                pdf.setFontSize(9);
                pdf.setTextColor(COLOR.LINK);
                pdf.textWithLink(text, MARGIN.LEFT, y, { url: source.uri });
                pdf.setTextColor(COLOR.TEXT);
                y += textHeight + 5;
            }
        }

        const pageCount = pdf.internal.pages.length;
        for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            pdf.setFont(FONT.BODY, 'normal');
            pdf.setFontSize(9);
            pdf.setTextColor('#888888');
            const pageNumText = `Page ${i}`;
            pdf.text(pageNumText, PAGE_WIDTH / 2, PAGE_HEIGHT - MARGIN.BOTTOM / 2, { align: 'center' });
        }

      const safeTopic = topic.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      const fileName = `${safeTopic || 'article'}_report.pdf`;
      pdf.save(fileName);

    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("An error occurred while generating the PDF. Please check the console for details.");
    } finally {
      setIsSavingPdf(false);
    }
  };

  return (
    <div className="mt-8 w-full animate-fade-in-up" style={{animationDelay: '0.4s'}}>
      {isAuthorModalOpen && (
        <div 
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="author-modal-title"
        >
            <div className="glass-pane p-6 rounded-xl shadow-2xl shadow-black/20 w-full max-w-sm m-4" onClick={e => e.stopPropagation()}>
                <h2 id="author-modal-title" className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">Enter Author Name</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">This will be added to the article's front matter.</p>
                <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g., Jane Doe"
                    className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100"
                    onKeyDown={(e) => e.key === 'Enter' && generateAndDownloadZip()}
                />
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        onClick={() => setIsAuthorModalOpen(false)}
                        className="px-4 py-2 rounded-md text-sm font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={generateAndDownloadZip}
                        disabled={isSavingMd || !authorName.trim()}
                        className="primary-button text-sm"
                    >
                        {isSavingMd ? 'Packaging...' : 'Confirm & Download'}
                    </button>
                </div>
            </div>
        </div>
      )}
      <ImageViewerModal
          isOpen={!!viewingImage}
          onClose={() => setViewingImage(null)}
          src={viewingImage?.src || null}
          alt={viewingImage?.alt || null}
      />
      <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Article Editor</h2>
        <div className="flex flex-wrap gap-2">
            <button
                onClick={() => setIsAuthorModalOpen(true)}
                disabled={isSavingMd}
                className="primary-button flex items-center gap-2"
                aria-label="Save article as Markdown ZIP"
            >
                <DocumentTextIcon className="w-5 h-5" />
                {isSavingMd ? 'Saving...' : 'Save as Markdown'}
            </button>
            <button
                onClick={handleSavePdf}
                disabled={isSavingPdf}
                className="primary-button flex items-center gap-2"
                aria-label="Save article as PDF"
            >
                <ArrowDownTrayIcon className="w-5 h-5" />
                {isSavingPdf ? 'Saving...' : 'Save as PDF'}
            </button>
        </div>
      </div>
      <div className="glass-pane p-4 sm:p-6 rounded-xl shadow-2xl shadow-black/20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[70vh]">
          {/* Markdown Editor */}
          <div className="flex flex-col">
            <label className="text-sm font-semibold mb-2 text-slate-600 dark:text-slate-300">EDITOR</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-full p-3 bg-slate-100/50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 dark:text-slate-100 resize-none font-mono text-sm leading-relaxed"
              aria-label="Article content in Markdown"
              spellCheck="false"
            />
          </div>
          {/* Preview */}
          <div className="flex flex-col">
            <label className="text-sm font-semibold mb-2 text-slate-600 dark:text-slate-300">PREVIEW</label>
            <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 h-full overflow-y-auto p-3 border border-slate-300 dark:border-slate-700 rounded-md bg-white/5 dark:bg-black/5">
              <MarkdownRenderer content={content} onImageClick={(src, alt) => setViewingImage({src, alt})} />
            </div>
          </div>
        </div>

        {sources.length > 0 && (
            <div className="mt-8 border-t border-slate-300 dark:border-slate-700 pt-6">
            <button
                onClick={() => setIsSourcesOpen(!isSourcesOpen)}
                className="w-full flex justify-between items-center text-left text-xl font-semibold text-blue-600 dark:text-blue-400 mb-2 p-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
                aria-expanded={isSourcesOpen}
                aria-controls="sources-list"
            >
                <span>Sources ({sources.length})</span>
                <ChevronDownIcon className={`w-6 h-6 transform transition-transform duration-300 ${isSourcesOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isSourcesOpen && (
                <ul id="sources-list" className="space-y-2 animate-fade-in pt-2 pl-2">
                {sources.map((source, index) => (
                    <li key={index} className="text-sm">
                    <a
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:underline break-all"
                    >
                        {source.title}
                    </a>
                    </li>
                ))}
                </ul>
            )}
            </div>
        )}
      </div>
    </div>
  );
};

export default ArticleEditor;