
export interface Book {
  title: string;
  author: string;
  description?: string;
}

export interface ProcessedBook extends Book {
  originalIndex: number;
}