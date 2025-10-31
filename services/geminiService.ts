import { GoogleGenAI, Type } from "@google/genai";
import { Book } from '../types';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // remove "data:image/jpeg;base64," prefix
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const scanBooks = async (
  imageFiles: File[],
  onProgress: (progress: number) => void // progress is 0 to 1
): Promise<Book[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  onProgress(0);

  const totalFiles = imageFiles.length;
  let filesProcessed = 0;

  // File processing accounts for the first 50% of progress.
  const imageParts = await Promise.all(
    imageFiles.map(async (file) => {
      const base64Data = await fileToBase64(file);
      filesProcessed++;
      onProgress((filesProcessed / totalFiles) * 0.5);
      return {
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      };
    })
  );

  const prompt = `These are multiple, overlapping images of a single bookshelf row. Please meticulously identify every book, going from left to right across all images. For each book, extract its title and author. Do not miss any books. Return your findings as a JSON array of objects.`;

  // API call starts, marking progress at 50%
  onProgress(0.5);
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        ...imageParts,
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "The full title of the book.",
            },
            author: {
              type: Type.STRING,
              description: "The author or authors of the book.",
            },
            description: {
              type: Type.STRING,
              description: "A brief, one-sentence summary of the book. Optional.",
            },
          },
          required: ["title", "author"],
        },
      },
    },
  });

  // API call complete, marking progress at 95%
  onProgress(0.95);

  try {
    const parsedJson = JSON.parse(response.text);
    // Parsing complete, marking progress at 100%
    onProgress(1);
    return parsedJson as Book[];
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    throw new Error("Could not parse the list of books from the API response.");
  }
};