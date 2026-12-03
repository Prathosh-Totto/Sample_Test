import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// API endpoint to generate flashcards and quiz questions
app.post('/api/generate-flashcards', async (req, res) => {
  try {
    const { topic } = req.body;

    if (!topic || typeof topic !== 'string' || topic.trim() === '') {
      return res.status(400).json({ error: 'Please enter a valid study topic.' });
    }

    const prompt = `Generate exactly 3 concise, high-yield study flashcards and a quick review quiz for the topic: "${topic}". 
Each flashcard must have a clear question/front, a concise explanatory answer/back, a difficulty level (Easy, Medium, Hard), a helpful hint, and a multiple-choice quiz question related to the card with 4 options and the correct option index (0-3).`;

    const generationConfig = {
      contents: prompt,
      config: {
        systemInstruction: 'You are an expert educational AI tutor that creates clear, accurate, and engaging flashcards and quizzes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topicTitle: { type: Type.STRING, description: 'Clean formatted title of the topic' },
            summary: { type: Type.STRING, description: '1-2 sentence overview of the topic' },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING, description: 'Concept or question on front of card' },
                  answer: { type: Type.STRING, description: 'Detailed explanation on back of card' },
                  difficulty: { type: Type.STRING, description: 'Easy, Medium, or Hard' },
                  hint: { type: Type.STRING, description: 'A helpful nudge or mnemonic hint' },
                  quiz: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING, description: 'Multiple choice quiz question' },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: '4 possible answers'
                      },
                      correctIndex: { type: Type.INTEGER, description: 'Index of correct answer (0-3)' },
                      explanation: { type: Type.STRING, description: 'Why the answer is correct' }
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation']
                  }
                },
                required: ['id', 'question', 'answer', 'difficulty', 'hint', 'quiz']
              },
              description: 'Array of exactly 3 flashcards'
            }
          },
          required: ['topicTitle', 'summary', 'flashcards']
        }
      },
    };

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        ...generationConfig,
      });
    } catch (err: any) {
      const errMsg = err?.message || err?.toString() || '';
      if (errMsg.includes('503') || err?.status === 503) {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          ...generationConfig,
        });
      } else {
        throw err;
      }
    }

    const text = response.text;
    if (!text) {
      throw new Error('No response received from Gemini AI.');
    }

    const data = JSON.parse(text);
    return res.json(data);
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to generate flashcards. Please check your API key in Settings > Secrets.' 
    });
  }
});

// Setup Vite middleware in development or static files in production
async function startServer() {
  const PORT = process.env.PORT || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

import url from 'url';

const isMain = process.argv[1] && url.pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  startServer();
}

export default app;
