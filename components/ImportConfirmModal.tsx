import React from 'react';

interface ImportConfirmModalProps {
  isOpen: boolean;
  bookCount: number;
  onConfirm: (mode: 'merge' | 'replace') => void;
  onCancel: () => void;
}

export const ImportConfirmModal: React.FC<ImportConfirmModalProps> = ({ isOpen, bookCount, onConfirm, onCancel }) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md p-6 m-4 bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
        <h2 id="modal-title" className="text-lg font-semibold text-slate-200">
          Import Collection
        </h2>
        <div className="mt-4 text-sm text-slate-400">
          <p>Your file contains <span className="font-bold text-slate-200">{bookCount}</span> books.</p>
          <p className="mt-2">How would you like to add them to your collection?</p>
          <ul className="list-disc list-inside mt-3 space-y-1 text-xs">
              <li><span className="font-semibold text-blue-400">Merge:</span> Adds new books and ignores any duplicates.</li>
              <li><span className="font-semibold text-red-400">Replace:</span> Deletes your current collection and replaces it with the imported books.</li>
          </ul>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-700 rounded-md hover:bg-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 focus-visible:ring-blue-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm('merge')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 focus-visible:ring-blue-500"
          >
            Merge
          </button>
          <button
            type="button"
            onClick={() => onConfirm('replace')}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 focus-visible:ring-red-500"
          >
            Replace
          </button>
        </div>
      </div>
    </div>
  );
};
