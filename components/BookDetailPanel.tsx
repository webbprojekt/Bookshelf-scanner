import React from 'react';
import { ProcessedBook } from '../types';
import { XIcon } from './icons/XIcon';
import { ImageIcon } from './icons/ImageIcon';

interface BookDetailPanelProps {
  book: ProcessedBook | null;
  onClose: () => void;
}

export const BookDetailPanel: React.FC<BookDetailPanelProps> = ({ book, onClose }) => {
  const isOpen = book !== null;

  return (
    <div
      className={`fixed inset-0 z-40 transition-opacity duration-300 ease-in-out ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      aria-labelledby="slide-over-title"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={onClose}
        aria-hidden="true"
      ></div>

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div
          className={`relative w-screen max-w-md transform transition duration-500 ease-in-out sm:duration-700 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
          {/* Panel content */}
          {book && (
            <div className="flex h-full flex-col overflow-y-scroll bg-slate-800 border-l border-slate-700 shadow-xl">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <h2 id="slide-over-title" className="text-lg font-semibold leading-6 text-slate-200">
                    Book Details
                  </h2>
                  <div className="ml-3 flex h-7 items-center">
                    <button
                      type="button"
                      className="relative rounded-md bg-slate-800 text-slate-400 hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onClick={onClose}
                      aria-label="Close panel"
                    >
                      <XIcon className="h-6 w-6" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="relative mt-6 flex-1 px-6">
                {/* Book Cover Placeholder */}
                <div className="aspect-w-2 aspect-h-3 bg-slate-700/50 rounded-lg flex items-center justify-center">
                   <ImageIcon className="w-24 h-24 text-slate-500" />
                </div>

                {/* Book Info */}
                <div className="mt-6">
                  <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-400">
                    {book.title}
                  </h3>
                  <p className="mt-1 text-lg text-slate-400">{book.author}</p>
                </div>
                
                {/* Book Description */}
                <div className="mt-8 border-t border-slate-700 pt-6">
                   <h4 className="font-semibold text-slate-300">Description</h4>
                   <p className="mt-2 text-sm text-slate-400 whitespace-pre-wrap">
                     {book.description ? book.description : "No description available."}
                   </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};