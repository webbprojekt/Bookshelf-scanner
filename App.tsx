import React, { useState, useCallback, useMemo, useRef } from 'react';
import { scanBooks } from './services/geminiService';
import { Book, ProcessedBook } from './types';
import { ImageUploader } from './components/ImageUploader';
import { BookList } from './components/BookList';
import { BookOpenIcon } from './components/icons/BookOpenIcon';
import { DownloadIcon } from './components/icons/DownloadIcon';
import { ProgressBar } from './components/ProgressBar';
import { ConfirmModal } from './components/ConfirmModal';
import { ClipboardIcon } from './components/icons/ClipboardIcon';
import { CheckCircleIcon } from './components/icons/CheckCircleIcon';
import { BookDetailPanel } from './components/BookDetailPanel';
import { ImportIcon } from './components/icons/ImportIcon';
import { ImportConfirmModal } from './components/ImportConfirmModal';
import { XCircleIcon } from './components/icons/XCircleIcon';

type SortableKeys = 'title' | 'author' | 'originalIndex';

// Helper function to parse a single row from a CSV file, handling quoted fields.
const parseCsvRow = (row: string): string[] => {
    const fields: string[] = [];
    let currentField = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
        const char = row[i];
        if (char === '"') {
            // If we're inside quotes and the next character is also a quote, it's an escaped quote
            if (inQuotes && row[i + 1] === '"') {
                currentField += '"';
                i++; // Skip the next quote
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            fields.push(currentField);
            currentField = '';
        } else {
            currentField += char;
        }
    }
    fields.push(currentField);
    return fields.map(f => f.trim());
};

// Main function to parse CSV text into an array of Book objects.
const parseCSV = (csvText: string): Book[] => {
  const lines = csvText.trim().replace(/\r\n/g, '\n').split('\n');
  const headerLine = lines.shift();
  if (!headerLine) throw new Error("CSV is empty or has no header row.");

  const headers = parseCsvRow(headerLine).map(h => h.toLowerCase());
  
  const titleIndex = headers.indexOf('title');
  const authorIndex = headers.indexOf('author');
  const descriptionIndex = headers.indexOf('description');

  if (titleIndex === -1 || authorIndex === -1) {
    throw new Error("CSV must contain 'Title' and 'Author' columns.");
  }

  // FIX: Explicitly type the return of the map function to `Book | null`.
  // This ensures the parameter type in the following `.filter` is correct for the type predicate.
  return lines.map((line): Book | null => {
    if (!line.trim()) return null; // Skip empty lines
    const values = parseCsvRow(line);
    const title = values[titleIndex];
    const author = values[authorIndex];

    if (!title || !author) return null; // Skip rows without title or author

    return {
      title,
      author,
      description: values[descriptionIndex] || '',
    };
  }).filter((book): book is Book => book !== null);
};


const App: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'asc' | 'desc' }>({ key: 'originalIndex', direction: 'asc' });
  const [bookToDeleteIndex, setBookToDeleteIndex] = useState<number | null>(null);
  const [isClearConfirmationOpen, setIsClearConfirmationOpen] = useState<boolean>(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [selectedBook, setSelectedBook] = useState<ProcessedBook | null>(null);
  const [parsedCsvBooks, setParsedCsvBooks] = useState<Book[] | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleScan = useCallback(async () => {
    if (files.length === 0) {
      setError("Please upload at least one image of your bookshelf.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setBooks([]);
    setSearchQuery('');
    setSelectedBook(null);
    setSortConfig({ key: 'originalIndex', direction: 'asc' }); // Reset sort on new scan
    setScanProgress(0);

    try {
      const result = await scanBooks(files, (progress) => {
        setScanProgress(progress * 100);
      });
      setBooks(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
      console.error(err);
    } finally {
      setIsLoading(false);
      setTimeout(() => setScanProgress(0), 500); // Keep 100% bar for a moment
    }
  }, [files]);

  const handleSort = useCallback((key: SortableKeys) => {
    setSortConfig(currentConfig => {
      const isSameKey = currentConfig.key === key;
      // If it's the same key, toggle direction. Otherwise, default to 'asc'.
      let newDirection: 'asc' | 'desc' = 'asc';
      if(isSameKey) {
        newDirection = currentConfig.direction === 'asc' ? 'desc' : 'asc';
      }
      return { key, direction: newDirection };
    });
  }, []);
  
  const handleUpdateBook = useCallback((originalIndex: number, updatedBook: Book) => {
    setBooks(currentBooks =>
      currentBooks.map((book, index) => {
        if (index === originalIndex) {
          return { ...book, ...updatedBook };
        }
        return book;
      })
    );
  }, []);

  const handleRequestDelete = (originalIndex: number) => {
    if (originalIndex >= 0 && originalIndex < books.length) {
      setBookToDeleteIndex(originalIndex);
    }
  };

  const handleConfirmDelete = () => {
    if (bookToDeleteIndex !== null) {
      setBooks(currentBooks => currentBooks.filter((_, index) => index !== bookToDeleteIndex));
      setBookToDeleteIndex(null);
      setSelectedBook(null);
    }
  };
  
  const handleCancelDelete = () => {
    setBookToDeleteIndex(null);
  };

  const handleConfirmClear = useCallback(() => {
    setFiles([]);
    setBooks([]);
    setSearchQuery('');
    setSelectedBook(null);
    setSortConfig({ key: 'originalIndex', direction: 'asc' });
    setError(null);
    setIsClearConfirmationOpen(false);
  }, []);

  const handleCancelClear = () => {
    setIsClearConfirmationOpen(false);
  };

  const processedBooks = useMemo(() => {
    // 1. Attach original index to each book
    const booksWithOriginalIndex: ProcessedBook[] = books.map((book, index) => ({
      ...book,
      originalIndex: index,
    }));

    // 2. Filter books based on search query
    let processableBooks = booksWithOriginalIndex;
    if (searchQuery) {
        const lowercasedQuery = searchQuery.toLowerCase();
        processableBooks = processableBooks.filter(book =>
            book.title.toLowerCase().includes(lowercasedQuery) ||
            book.author.toLowerCase().includes(lowercasedQuery)
        );
    }

    // 3. Sort the filtered books
    const sortedBooks = [...processableBooks];
    if (sortConfig) {
      sortedBooks.sort((a, b) => {
        if (sortConfig.key === 'originalIndex') {
          return sortConfig.direction === 'asc'
            ? a.originalIndex - b.originalIndex
            : b.originalIndex - a.originalIndex;
        }

        const valA = a[sortConfig.key].toLowerCase();
        const valB = b[sortConfig.key].toLowerCase();

        if (sortConfig.direction === 'desc') {
          if (valA < valB) return 1;
          if (valA > valB) return -1;
        } else { // asc
          if (valA < valB) return -1;
          if (valA > valB) return 1;
        }
        return 0;
      });
    }

    return sortedBooks;
  }, [books, searchQuery, sortConfig]);

  const handleExportCSV = useCallback(() => {
    if (processedBooks.length === 0) return;

    // Helper to escape CSV fields
    const escapeCsvField = (field: string | undefined) => {
      const strField = field || '';
      // If the field contains a comma, double quote, or newline, wrap it in double quotes.
      // Also, double up any existing double quotes.
      if (/[",\n]/.test(strField)) {
        return `"${strField.replace(/"/g, '""')}"`;
      }
      return strField;
    };

    const header = ['Title', 'Author', 'Description'].join(',');
    const rows = processedBooks.map(book =>
      [escapeCsvField(book.title), escapeCsvField(book.author), escapeCsvField(book.description)].join(',')
    );

    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'bookshelf_collection.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }, [processedBooks]);

  const handleCopyToClipboard = useCallback(() => {
    if (processedBooks.length === 0 || copyStatus === 'copied') return;

    const textToCopy = processedBooks
      .map(book => {
        let entry = `${book.title} by ${book.author}`;
        if (book.description) {
          entry += `\nDescription: ${book.description.replace(/\n/g, '\n  ')}`;
        }
        return entry;
      })
      .join('\n\n');
      
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
      // You could set an error state here if needed
    });
  }, [processedBooks, copyStatus]);
  
  const bookToDelete = useMemo(() => 
    bookToDeleteIndex !== null ? books[bookToDeleteIndex] : null,
  [books, bookToDeleteIndex]);

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleFileImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const csvText = event.target?.result as string;
        if (!csvText) {
            throw new Error("File is empty.");
        }
        const parsedBooks = parseCSV(csvText);
        if(parsedBooks.length === 0) {
            setError("No valid book entries found in the CSV file.");
            return;
        }
        setParsedCsvBooks(parsedBooks);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse CSV file.");
        console.error(err);
      }
    };
    reader.onerror = () => {
      setError("Failed to read the file.");
    };
    reader.readAsText(file);
    // Reset input value to allow re-uploading the same file
    e.target.value = '';
  };
  
  const handleConfirmImport = useCallback((mode: 'merge' | 'replace') => {
    if (!parsedCsvBooks) return;

    if (mode === 'replace') {
      setBooks(parsedCsvBooks);
    } else { // merge
      const existingBookKeys = new Set(
        books.map(b => `${b.title.toLowerCase()}|${b.author.toLowerCase()}`)
      );
      const newBooks = parsedCsvBooks.filter(b => 
        !existingBookKeys.has(`${b.title.toLowerCase()}|${b.author.toLowerCase()}`)
      );
      setBooks(currentBooks => [...currentBooks, ...newBooks]);
    }
    
    // Reset states
    setParsedCsvBooks(null);
    setSearchQuery('');
    setSelectedBook(null);
    setSortConfig({ key: 'originalIndex', direction: 'asc' });
  }, [books, parsedCsvBooks]);

  const handleCancelImport = () => {
    setParsedCsvBooks(null);
  };


  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <div className="flex justify-center items-center gap-4 mb-4">
            <BookOpenIcon className="w-12 h-12 text-blue-400" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
              Bookshelf Scanner
            </h1>
          </div>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Upload images of your bookshelf, and let AI catalog your collection for you.
          </p>
        </header>

        <div className="max-w-4xl mx-auto bg-slate-800/50 rounded-xl shadow-2xl shadow-slate-950/50 backdrop-blur-sm border border-slate-700">
          <div className="p-6 md:p-8">
            <ImageUploader files={files} setFiles={setFiles} disabled={isLoading} />
            <div className="mt-6">
               <div className="flex flex-col md:flex-row justify-center items-center gap-4">
                  <button
                    onClick={handleScan}
                    disabled={isLoading || files.length === 0}
                    className="w-full md:w-auto px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:shadow-none transition-all duration-300 ease-in-out transform hover:scale-105"
                  >
                    {isLoading ? 'Scanning...' : 'Scan Bookshelf'}
                  </button>
                  <div className="text-sm text-slate-400 font-medium">OR</div>
                   <button
                        onClick={handleImportClick}
                        disabled={isLoading}
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-slate-700 text-slate-200 font-semibold rounded-lg shadow-md hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:shadow-none transition-all duration-300 ease-in-out transform hover:scale-105"
                        aria-label="Import collection from CSV"
                      >
                        <ImportIcon className="w-5 h-5" />
                        Import CSV
                  </button>
                  <input type="file" ref={importInputRef} onChange={handleFileImportChange} className="hidden" accept=".csv" />
              </div>
              {isLoading && (
                <div className="mt-6 max-w-sm mx-auto text-center">
                  <ProgressBar progress={scanProgress} />
                </div>
              )}
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-b-xl px-6 md:px-8 py-6">
            {books.length > 0 && !isLoading && !error && (
              <div className="mb-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
                  <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-400">
                    Your Collection ({processedBooks.length} found)
                  </h2>
                  <div className="flex items-center gap-2">
                     <button
                        onClick={handleCopyToClipboard}
                        disabled={processedBooks.length === 0 || copyStatus === 'copied'}
                        className={`flex items-center justify-center sm:w-auto w-full gap-2 px-4 py-2 text-slate-200 font-semibold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 disabled:cursor-not-allowed transition-all duration-300 ease-in-out ${
                          copyStatus === 'copied' 
                            ? 'bg-green-600' 
                            : 'bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500'
                        }`}
                        aria-label="Copy collection to clipboard"
                      >
                        {copyStatus === 'copied' ? <CheckCircleIcon className="w-5 h-5" /> : <ClipboardIcon className="w-5 h-5" />}
                        {copyStatus === 'copied' ? 'Copied!' : 'Copy List'}
                      </button>
                     <button
                        onClick={handleExportCSV}
                        disabled={processedBooks.length === 0}
                        className="flex items-center justify-center sm:w-auto w-full gap-2 px-4 py-2 bg-slate-700 text-slate-200 font-semibold rounded-lg shadow-md hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-all duration-300 ease-in-out"
                        aria-label="Export collection to CSV"
                      >
                        <DownloadIcon className="w-5 h-5" />
                        Export CSV
                      </button>
                      <button
                        onClick={() => setIsClearConfirmationOpen(true)}
                        disabled={books.length === 0}
                        className="flex items-center justify-center sm:w-auto w-full gap-2 px-4 py-2 bg-red-800 text-red-100 font-semibold rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-75 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-all duration-300 ease-in-out"
                        aria-label="Clear collection"
                      >
                        <XCircleIcon className="w-5 h-5" />
                        Clear All
                      </button>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                  </div>
                  <input
                    type="search"
                    placeholder="Filter by title or author..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                    aria-label="Filter books by title or author"
                  />
                </div>
              </div>
            )}
            <BookList
              books={processedBooks}
              isLoading={isLoading}
              error={error}
              totalBookCount={books.length}
              sortConfig={sortConfig}
              onSort={handleSort}
              onUpdateBook={handleUpdateBook}
              onRequestDelete={handleRequestDelete}
              onSelectBook={setSelectedBook}
            />
          </div>
        </div>

        <footer className="text-center mt-12 text-slate-500 text-sm">
          <p>Powered by Google Gemini</p>
        </footer>
      </main>
      
      <ConfirmModal
        isOpen={bookToDelete !== null}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        title="Confirm Deletion"
        message={`Are you sure you want to delete "${bookToDelete?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />

      <BookDetailPanel 
        book={selectedBook} 
        onClose={() => setSelectedBook(null)} 
      />

      <ImportConfirmModal
        isOpen={parsedCsvBooks !== null}
        bookCount={parsedCsvBooks?.length || 0}
        onConfirm={handleConfirmImport}
        onCancel={handleCancelImport}
      />

      <ConfirmModal
        isOpen={isClearConfirmationOpen}
        onConfirm={handleConfirmClear}
        onCancel={handleCancelClear}
        title="Clear Collection"
        message="Are you sure you want to clear your entire collection? This will remove all scanned books and uploaded images. This action cannot be undone."
        confirmText="Clear All"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />
    </div>
  );
};

export default App;