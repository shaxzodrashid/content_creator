import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';
import XMarkIcon from './icons/XMarkIcon';
import ArrowDownTrayIcon from './icons/ArrowDownTrayIcon';

interface ImageViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  src: string | null;
  alt: string | null;
}

const ImageViewerModal: React.FC<ImageViewerModalProps> = ({ isOpen, onClose, src, alt }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  const handleDownload = () => {
    if (!src) return;
    const link = document.createElement('a');
    link.href = src;
    const safeAlt = alt?.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'download';
    link.download = `${safeAlt}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen || !src) return null;

  const modalContent = (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 animate-fade-in backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Image viewer'}
    >
      <div className="relative w-full h-full p-4 sm:p-8 flex items-center justify-center" onClick={e => e.stopPropagation()}>
        <img
          src={src}
          alt={alt || ''}
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
        />

        <div className="absolute top-4 right-4 flex gap-3">
            <button
              onClick={handleDownload}
              className="p-2 bg-slate-800/60 rounded-full text-white hover:bg-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Download image"
            >
              <ArrowDownTrayIcon className="w-6 h-6" />
            </button>
            <button
              onClick={onClose}
              className="p-2 bg-slate-800/60 rounded-full text-white hover:bg-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Close image viewer"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
        </div>
        
        {alt && (
          <div className="absolute bottom-4 left-4 right-4 bg-black/50 text-white p-3 rounded-lg text-center text-sm sm:text-base">
            {alt}
          </div>
        )}
      </div>
    </div>
  );
  
  const modalRoot = document.getElementById('modal-root');
  return modalRoot ? ReactDOM.createPortal(modalContent, modalRoot) : null;
};

export default ImageViewerModal;
