/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  BookOpen, 
  RotateCw, 
  Lightbulb, 
  Volume2, 
  CheckCircle2, 
  HelpCircle, 
  Clock, 
  Award, 
  Trash2, 
  Search, 
  Brain, 
  ArrowRight,
  BookmarkCheck,
  Flame,
  Check
} from 'lucide-react';

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  difficulty: string;
  hint: string;
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

interface StudyDeck {
  id: string;
  topicTitle: string;
  summary: string;
  flashcards: Flashcard[];
  createdAt: number;
}

const QUICK_TOPICS = [
  "Quantum Physics",
  "Photosynthesis",
  "Machine Learning Basics",
  "World War II Timeline",
  "Cellular Biology",
  "Macroeconomics 101"
];

export default function App() {
  const [topicInput, setTopicInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [activeDeck, setActiveDeck] = useState<StudyDeck | null>(null);
  const [savedDecks, setSavedDecks] = useState<StudyDeck[]>([]);
  
  // Flashcard interaction states
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [reviewedCards, setReviewedCards] = useState<Record<string, boolean>>({});

  // Mode: 'flashcards' | 'quiz' | 'history'
  const [activeTab, setActiveTab] = useState<'flashcards' | 'quiz' | 'history'>('flashcards');

  // Quiz states
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Load saved decks from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('mindspark_decks');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setSavedDecks(parsed);
        if (parsed.length > 0 && !activeDeck) {
          setActiveDeck(parsed[0]);
        }
      } catch (e) {
        console.error("Failed to parse saved decks", e);
      }
    }
  }, []);

  // Save decks to localStorage
  const saveDeckToHistory = (newDeck: StudyDeck) => {
    setSavedDecks(prev => {
      const filtered = prev.filter(d => d.topicTitle.toLowerCase() !== newDeck.topicTitle.toLowerCase());
      const updated = [newDeck, ...filtered].slice(0, 10); // keep last 10
      localStorage.setItem('mindspark_decks', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteDeck = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedDecks.filter(d => d.id !== id);
    setSavedDecks(updated);
    localStorage.setItem('mindspark_decks', JSON.stringify(updated));
    if (activeDeck?.id === id) {
      setActiveDeck(updated[0] || null);
    }
  };

  const handleGenerate = async (topicToGenerate?: string) => {
    const topic = (topicToGenerate !== undefined ? topicToGenerate : topicInput).trim();
    
    // Clear previous warnings/errors
    setWarningMessage(null);
    setError(null);

    if (!topic) {
      setWarningMessage("Please enter a study topic before generating flashcards!");
      return;
    }

    setLoading(true);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setReviewedCards({});
    setSelectedAnswers({});
    setQuizSubmitted(false);

    try {
      const res = await fetch('/api/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate study deck.');
      }

      const newDeck: StudyDeck = {
        id: Date.now().toString(),
        topicTitle: data.topicTitle || topic,
        summary: data.summary || `Study flashcards and quiz for ${topic}`,
        flashcards: data.flashcards || [],
        createdAt: Date.now(),
      };

      setActiveDeck(newDeck);
      saveDeckToHistory(newDeck);
      setActiveTab('flashcards');
      setTopicInput('');
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const markCardReviewed = (cardId: string) => {
    setReviewedCards(prev => ({ ...prev, [cardId]: true }));
  };

  const handleQuizOptionSelect = (cardIndex: number, optionIndex: number) => {
    if (quizSubmitted) return;
    setSelectedAnswers(prev => ({ ...prev, [cardIndex]: optionIndex }));
  };

  const calculateQuizScore = () => {
    if (!activeDeck) return 0;
    let score = 0;
    activeDeck.flashcards.forEach((card, idx) => {
      if (selectedAnswers[idx] === card.quiz.correctIndex) {
        score++;
      }
    });
    return score;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-none">MindSpark AI</h1>
              <span className="text-xs text-slate-500 font-medium">Flashcard & Quiz Studio</span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button 
              onClick={() => setActiveTab('flashcards')} 
              className={`transition-colors whitespace-nowrap shrink-0 ${activeTab === 'flashcards' ? 'text-indigo-600 font-semibold' : 'hover:text-slate-900'}`}
            >
              Study Flashcards
            </button>
            <button 
              onClick={() => setActiveTab('quiz')} 
              className={`transition-colors whitespace-nowrap shrink-0 ${activeTab === 'quiz' ? 'text-indigo-600 font-semibold' : 'hover:text-slate-900'}`}
            >
              Practice Quiz
            </button>
            <button 
              onClick={() => setActiveTab('history')} 
              className={`transition-colors whitespace-nowrap shrink-0 ${activeTab === 'history' ? 'text-indigo-600 font-semibold' : 'hover:text-slate-900'}`}
            >
              Saved Decks ({savedDecks.length})
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a 
              href="#generator" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm whitespace-nowrap"
            >
              New Topic
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
        
        {/* Generator Section */}
        <section id="generator" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Instant AI Study Generator</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-2">
              What do you want to learn today?
            </h2>
            <p className="text-sm text-slate-500">
              Type any subject, concept, or historical event. Gemini will instantly create 3 high-yield flashcards with flip answers and a quiz.
            </p>
          </div>

          <div className="space-y-4">
            <div className="relative flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => {
                    setTopicInput(e.target.value);
                    if (warningMessage) setWarningMessage(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGenerate();
                  }}
                  placeholder="e.g. Photosynthesis, Quantum Entanglement, French Revolution..."
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-sm"
                />
              </div>
              <button
                onClick={() => handleGenerate()}
                disabled={loading}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shrink-0 text-sm"
              >
                {loading ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Cards</span>
                  </>
                )}
              </button>
            </div>

            {/* Warning Message for Empty Input */}
            {warningMessage && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{warningMessage}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2 animate-fadeIn">
                <span>{error}</span>
              </div>
            )}

            {/* Quick Topic Suggestions */}
            <div className="pt-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Try popular topics:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => {
                      setTopicInput(topic);
                      handleGenerate(topic);
                    }}
                    disabled={loading}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 text-xs font-medium rounded-lg transition-colors border border-slate-200/60 disabled:opacity-50"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Active Deck View */}
        {activeDeck ? (
          <div className="space-y-6">
            {/* Deck Header & Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Generated {new Date(activeDeck.createdAt).toLocaleDateString()}</span>
                  <span>·</span>
                  <span>{activeDeck.flashcards.length} Flashcards</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{activeDeck.topicTitle}</h3>
                <p className="text-xs text-slate-600 mt-1">{activeDeck.summary}</p>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
                <button
                  onClick={() => setActiveTab('flashcards')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === 'flashcards' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Flashcards
                </button>
                <button
                  onClick={() => setActiveTab('quiz')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === 'quiz' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Quiz Mode
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === 'history' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  History
                </button>
              </div>
            </div>

            {/* TAB 1: FLASHCARDS VIEW */}
            {activeTab === 'flashcards' && (
              <div className="space-y-6">
                {/* Progress bar */}
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 px-1">
                  <span>Flashcard {currentCardIndex + 1} of {activeDeck.flashcards.length}</span>
                  <span>{Object.keys(reviewedCards).length} of {activeDeck.flashcards.length} Reviewed</span>
                </div>

                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full transition-all duration-300" 
                    style={{ width: `${((currentCardIndex + 1) / activeDeck.flashcards.length) * 100}%` }}
                  />
                </div>

                {/* Flip Card */}
                {activeDeck.flashcards[currentCardIndex] && (() => {
                  const card = activeDeck.flashcards[currentCardIndex];
                  const isReviewed = reviewedCards[card.id];

                  return (
                    <div className="space-y-4">
                      <div 
                        onClick={() => {
                          setIsFlipped(!isFlipped);
                          if (!isFlipped) markCardReviewed(card.id);
                        }}
                        className="relative min-h-[320px] sm:min-h-[360px] bg-white rounded-3xl border border-slate-200 p-8 shadow-md cursor-pointer transition-all hover:border-indigo-300 hover:shadow-lg flex flex-col justify-between group select-none"
                      >
                        {/* Top row badges */}
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            card.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                            card.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {card.difficulty}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleSpeak(isFlipped ? card.answer : card.question, e)}
                              className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Listen aloud"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            {isReviewed && (
                              <span className="flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full">
                                <Check className="w-3.5 h-3.5" /> Reviewed
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Center Card Content */}
                        <div className="my-auto py-6 text-center">
                          {!isFlipped ? (
                            <div className="space-y-3">
                              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Question / Concept</span>
                              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                                {card.question}
                              </h4>
                            </div>
                          ) : (
                            <div className="space-y-3 animate-fadeIn">
                              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Answer / Explanation</span>
                              <p className="text-base sm:text-lg text-slate-700 leading-relaxed font-medium">
                                {card.answer}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Footer prompt */}
                        <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs text-slate-400 font-medium">
                          <span className="group-hover:text-indigo-600 transition-colors">
                            {isFlipped ? "Click to flip back to question" : "Click anywhere on card to flip & reveal answer"}
                          </span>
                          <div className="flex items-center gap-1 font-semibold text-indigo-600">
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Flip Card</span>
                          </div>
                        </div>
                      </div>

                      {/* Hint Toggle */}
                      {card.hint && (
                        <div className="bg-amber-50/60 border border-amber-200/60 rounded-xl p-4 text-xs">
                          <button 
                            onClick={() => setShowHint(!showHint)} 
                            className="flex items-center gap-1.5 font-semibold text-amber-800 mb-1 hover:underline"
                          >
                            <Lightbulb className="w-4 h-4 text-amber-600" />
                            <span>{showHint ? "Hide Hint" : "Need a hint? Click to reveal"}</span>
                          </button>
                          {showHint && (
                            <p className="text-amber-900/80 mt-1 pl-5 animate-fadeIn">
                              {card.hint}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Navigation controls between flashcards */}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          onClick={() => {
                            setCurrentCardIndex(prev => Math.max(0, prev - 1));
                            setIsFlipped(false);
                            setShowHint(false);
                          }}
                          disabled={currentCardIndex === 0}
                          className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Previous Card
                        </button>

                        <div className="flex items-center gap-1.5">
                          {activeDeck.flashcards.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setCurrentCardIndex(idx);
                                setIsFlipped(false);
                                setShowHint(false);
                              }}
                              className={`w-2.5 h-2.5 rounded-full transition-all ${currentCardIndex === idx ? 'bg-indigo-600 w-6' : 'bg-slate-300'}`}
                            />
                          ))}
                        </div>

                        <button
                          onClick={() => {
                            if (currentCardIndex < activeDeck.flashcards.length - 1) {
                              setCurrentCardIndex(prev => prev + 1);
                              setIsFlipped(false);
                              setShowHint(false);
                            } else {
                              setActiveTab('quiz');
                            }
                          }}
                          className="px-4 py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors flex items-center gap-1 shadow-sm"
                        >
                          <span>{currentCardIndex === activeDeck.flashcards.length - 1 ? 'Take Quiz' : 'Next Card'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 2: QUIZ MODE */}
            {activeTab === 'quiz' && (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Practice Quiz: {activeDeck.topicTitle}</h3>
                    <p className="text-xs text-slate-500">Test your mastery of the 3 flashcard concepts.</p>
                  </div>
                  {quizSubmitted && (
                    <div className="px-4 py-2 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-xl">
                      Score: {calculateQuizScore()} / {activeDeck.flashcards.length}
                    </div>
                  )}
                </div>

                <div className="space-y-8">
                  {activeDeck.flashcards.map((card, cardIdx) => {
                    const userAnswer = selectedAnswers[cardIdx];
                    const isCorrect = userAnswer === card.quiz.correctIndex;

                    return (
                      <div key={card.id} className="space-y-3 pb-6 border-b border-slate-100 last:border-none">
                        <div className="flex items-start gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {cardIdx + 1}
                          </span>
                          <h4 className="text-sm font-semibold text-slate-900">{card.quiz.question}</h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-8">
                          {card.quiz.options.map((option, optIdx) => {
                            let btnStyle = "bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 hover:border-indigo-200";
                            if (userAnswer === optIdx) {
                              btnStyle = "bg-indigo-600 border-indigo-600 text-white shadow-sm";
                            }
                            if (quizSubmitted) {
                              if (optIdx === card.quiz.correctIndex) {
                                btnStyle = "bg-emerald-600 border-emerald-600 text-white font-semibold";
                              } else if (userAnswer === optIdx && !isCorrect) {
                                btnStyle = "bg-rose-600 border-rose-600 text-white font-semibold";
                              }
                            }

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleQuizOptionSelect(cardIdx, optIdx)}
                                className={`p-3 text-left rounded-xl border text-xs font-medium transition-all ${btnStyle}`}
                              >
                                <span className="opacity-70 mr-2">[{String.fromCharCode(65 + optIdx)}]</span>
                                {option}
                              </button>
                            );
                          })}
                        </div>

                        {quizSubmitted && (
                          <div className={`ml-8 p-3 rounded-xl text-xs font-medium ${isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                            <p className="font-semibold mb-0.5">{isCorrect ? 'Correct!' : 'Incorrect.'}</p>
                            <p className="text-slate-600">{card.quiz.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 flex items-center justify-end gap-3">
                  {!quizSubmitted ? (
                    <button
                      onClick={() => setQuizSubmitted(true)}
                      disabled={Object.keys(selectedAnswers).length < activeDeck.flashcards.length}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      Submit Quiz
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setQuizSubmitted(false);
                        setSelectedAnswers({});
                      }}
                      className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition-all"
                    >
                      Retake Quiz
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: SAVED DECKS / HISTORY */}
            {activeTab === 'history' && (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">Saved Study Decks</h3>
                {savedDecks.length === 0 ? (
                  <p className="text-xs text-slate-500">No saved decks yet. Generate some flashcards above!</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {savedDecks.map((deck) => (
                      <div
                        key={deck.id}
                        onClick={() => {
                          setActiveDeck(deck);
                          setActiveTab('flashcards');
                          setCurrentCardIndex(0);
                          setIsFlipped(false);
                        }}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          activeDeck?.id === deck.id ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold text-indigo-600">
                              {deck.flashcards.length} Cards
                            </span>
                            <button
                              onClick={(e) => deleteDeck(deck.id, e)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                              title="Delete deck"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm">{deck.topicTitle}</h4>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{deck.summary}</p>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(deck.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Empty State when no active deck */
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <BookOpen className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-bold text-slate-900">No active study deck</h3>
              <p className="text-xs text-slate-500 mt-1">
                Enter any subject in the search box above or click one of the popular quick topics to generate your first AI flashcards!
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-400 mt-auto">
        <p>FlashLearn AI Study Studio · Powered by Gemini AI</p>
      </footer>
    </div>
  );
}
