import React, { useState } from 'react';
import { Book, ProcessedBook } from '../types';
import { Loader } from './Loader';
import { ArrowDownIcon } from './icons/ArrowDownIcon';
import { ArrowUpIcon } from './icons/ArrowUpIcon';
import { PencilIcon } from './icons/PencilIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XIcon } from './icons/XIcon';
import { TrashIcon } from './icons/TrashIcon';

type SortableKeys = 'title' | 'author' | 'originalIndex';

interface BookListProps {
  books: ProcessedBook[];
  isLoading: boolean;
  error: string | null;
  totalBookCount: number;
  sortConfig: { key: SortableKeys; direction: 'asc' | 'desc' };
  onSort: (key: SortableKeys) => void;
  onUpdateBook: (index: number, updatedBook: Book) => void;
  onRequestDelete: (index: number) => void;
  onSelectBook: (book: ProcessedBook) => void;
}

export const BookList: React.FC<BookListProps> = ({ books, isLoading, error, totalBookCount, sortConfig, onSort, onUpdateBook, onRequestDelete, onSelectBook }) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedBook, setEditedBook] = useState<Book | null>(null);

  const handleEditClick = (e: React.MouseEvent, book: ProcessedBook, index: number) => {
    e.stopPropagation();
    setEditingIndex(index);
    setEditedBook({ title: book.title, author: book.author, description: book.description || '' });
  };

  const handleCancelClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingIndex(null);
    setEditedBook(null);
  };

  const handleSaveClick = (e: React.MouseEvent, originalIndex: number) => {
    e.stopPropagation();
    if (editedBook) {
      onUpdateBook(originalIndex, editedBook);
    }
    setEditingIndex(null);
    setEditedBook(null);
  };
  
  const handleRequestDeleteClick = (e: React.MouseEvent, originalIndex: number) => {
      e.stopPropagation();
      onRequestDelete(originalIndex);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (editedBook) {
      setEditedBook({
        ...editedBook,
        [e.target.name]: e.target.value,
      });
    }
  };


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px]">
        <Loader />
        <p className="mt-4 text-slate-400 animate-pulse">Analyzing your bookshelf...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center min-h-[200px] flex flex-col justify-center items-center bg-red-900/20 border border-red-500/30 rounded-lg p-4">
        <p className="font-semibold text-red-400">An Error Occurred</p>
        <p className="text-sm text-red-300 mt-1">{error}</p>
      </div>
    );
  }

  if (totalBookCount === 0) {
    return (
      <div className="text-center min-h-[200px] flex justify-center items-center">
        <p className="text-slate-500">Your scanned books will appear here.</p>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="text-center min-h-[200px] flex justify-center items-center">
        <p className="text-slate-500">No books match your search.</p>
      </div>
    );
  }

  const SortableHeader = ({ columnKey, title, className = '' }: { columnKey: SortableKeys, title: string, className?: string }) => {
    const isSorted = sortConfig.key === columnKey;
    const SortIcon = sortConfig.direction === 'asc' ? ArrowUpIcon : ArrowDownIcon;

    return (
        <th scope="col" className={`py-3.5 text-left text-sm font-semibold text-slate-300 ${className}`}>
            <button onClick={() => onSort(columnKey)} className="group inline-flex items-center gap-1.5 focus:outline-none" aria-label={`Sort by ${title}`}>
                {title}
                <span className={`transition-opacity ${isSorted ? 'opacity-100 text-slate-200' : 'opacity-0 group-hover:opacity-100 text-slate-500'}`}>
                    {isSorted ? <SortIcon className="h-4 w-4" /> : <ArrowUpIcon className="h-4 w-4" />}
                </span>
            </button>
        </th>
    );
  };

  return (
    <div className="flow-root">
      <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
        <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
          <table className="min-w-full divide-y divide-slate-700">
            <thead>
              <tr>
                <SortableHeader columnKey="originalIndex" title="#" className="pl-4 pr-3 sm:pl-0 w-12" />
                <SortableHeader columnKey="title" title="Title" className="px-3"/>
                <SortableHeader columnKey="author" title="Author" className="px-3" />
                <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-0">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {books.map((book, index) => {
                 const isEditing = editingIndex === index;
                 return (
                   <React.Fragment key={`${book.title}-${book.originalIndex}`}>
                     <tr
                       onClick={() => onSelectBook(book)}
                       className={`cursor-pointer hover:bg-slate-800/50 transition-colors duration-200 ${isEditing ? 'bg-slate-800/50' : ''}`}
                     >
                       <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm text-slate-500 sm:pl-0">
                         {book.originalIndex + 1}
                       </td>
                       <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-slate-200">
                         {isEditing ? (
                           <input
                             type="text"
                             name="title"
                             value={editedBook?.title || ''}
                             onChange={handleEditChange}
                             onClick={(e) => e.stopPropagation()}
                             className="w-full bg-slate-700 border border-slate-600 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                             aria-label="Edit title"
                           />
                         ) : (
                           book.title
                         )}
                       </td>
                       <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-400">
                         {isEditing ? (
                           <input
                             type="text"
                             name="author"
                             value={editedBook?.author || ''}
                             onChange={handleEditChange}
                             onClick={(e) => e.stopPropagation()}
                             className="w-full bg-slate-700 border border-slate-600 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                             aria-label="Edit author"
                           />
                         ) : (
                           book.author
                         )}
                       </td>
                       <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                         {isEditing ? (
                           <div className="flex items-center justify-end gap-2">
                             <button onClick={(e) => handleSaveClick(e, book.originalIndex)} className="text-green-400 hover:text-green-300" aria-label="Save changes">
                               <CheckIcon className="w-5 h-5" />
                             </button>
                             <button onClick={handleCancelClick} className="text-red-400 hover:text-red-300" aria-label="Cancel editing">
                               <XIcon className="w-5 h-5" />
                             </button>
                           </div>
                         ) : (
                           <div className="flex items-center justify-end gap-3">
                             <button onClick={(e) => handleEditClick(e, book, index)} className="text-blue-400 hover:text-blue-300" aria-label={`Edit ${book.title}`}>
                               <PencilIcon className="w-5 h-5" />
                             </button>
                             <button onClick={(e) => handleRequestDeleteClick(e, book.originalIndex)} className="text-red-400 hover:text-red-300" aria-label={`Delete ${book.title}`}>
                               <TrashIcon className="w-5 h-5" />
                             </button>
                           </div>
                         )}
                       </td>
                     </tr>
                     {isEditing && (
                       <tr className="bg-slate-800/50">
                         <td colSpan={4} className="px-4 py-2 sm:px-3 lg:px-3">
                           <label htmlFor={`description-${book.originalIndex}`} className="block text-xs font-medium text-slate-400 mb-1">
                             Description
                           </label>
                           <textarea
                             id={`description-${book.originalIndex}`}
                             name="description"
                             value={editedBook?.description || ''}
                             onChange={handleEditChange}
                             onClick={(e) => e.stopPropagation()}
                             className="w-full bg-slate-700 border border-slate-600 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                             rows={3}
                             aria-label="Edit description"
                           />
                         </td>
                       </tr>
                     )}
                   </React.Fragment>
                 );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};