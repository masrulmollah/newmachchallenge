
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateQuestion } from './services/mathLogic';
import { VoiceAssistant } from './services/voiceService';
import { Question, QuestionType, InteractionMode, GameState } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    currentQuestion: null,
    feedback: null,
    streak: 0,
  });
  const [inputValue, setInputValue] = useState('');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const voiceAssistantRef = useRef<VoiceAssistant | null>(null);

  const nextQuestion = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      currentQuestion: generateQuestion(),
      feedback: null
    }));
    setInputValue('');
    setTranscribedText('');
  }, []);

  useEffect(() => {
    nextQuestion();
  }, [nextQuestion]);

  const handleAnswer = (answer: string | number) => {
    if (!gameState.currentQuestion || gameState.feedback) return;

    const isCorrect = String(answer).trim().toLowerCase() === String(gameState.currentQuestion.answer).trim().toLowerCase();
    
    setGameState(prev => ({
      ...prev,
      score: isCorrect ? prev.score + 10 : Math.max(0, prev.score - 10),
      feedback: isCorrect ? 'correct' : 'wrong',
      streak: isCorrect ? prev.streak + 1 : 0
    }));

    // Trigger next question after a delay
    setTimeout(() => {
      nextQuestion();
    }, 1500);
  };

  const toggleVoice = async () => {
    if (isVoiceActive) {
      voiceAssistantRef.current?.stop();
      setIsVoiceActive(false);
    } else {
      const assistant = new VoiceAssistant((text) => {
        setTranscribedText(text);
        // Basic pattern matching for digits in transcription
        const matches = text.match(/\d+/);
        if (matches) {
          handleAnswer(matches[0]);
        }
      });
      await assistant.start();
      voiceAssistantRef.current = assistant;
      setIsVoiceActive(true);
    }
  };

  const { currentQuestion, score, feedback, streak } = gameState;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-blue-50 to-indigo-100">
      {/* Header / Scoreboard */}
      <header className="fixed top-0 left-0 right-0 p-6 flex justify-between items-center max-w-4xl mx-auto w-full z-10">
        <div className="bg-white px-6 py-2 rounded-full shadow-lg border-b-4 border-blue-200 flex items-center space-x-3 transition-transform hover:scale-105">
          <i className="fas fa-star text-yellow-400 text-2xl animate-pulse"></i>
          <span className="text-2xl font-fredoka text-blue-600">Score: {score}</span>
        </div>
        
        {streak > 1 && (
          <div className="bg-orange-400 px-4 py-1 rounded-full text-white font-bold animate-bounce shadow-md">
            🔥 {streak} Streak!
          </div>
        )}

        <button 
          onClick={toggleVoice}
          className={`px-6 py-2 rounded-full font-bold shadow-lg transition-all flex items-center space-x-2 border-b-4 ${
            isVoiceActive 
              ? 'bg-red-500 hover:bg-red-600 border-red-700 text-white' 
              : 'bg-green-500 hover:bg-green-600 border-green-700 text-white'
          }`}
        >
          <i className={`fas ${isVoiceActive ? 'fa-stop' : 'fa-microphone'}`}></i>
          <span>{isVoiceActive ? 'Stop Voice' : 'Use Voice'}</span>
        </button>
      </header>

      {/* Main Challenge Area */}
      <main className="w-full max-w-lg mt-20">
        {currentQuestion && (
          <div className={`bg-white rounded-3xl p-8 shadow-2xl border-b-8 border-gray-200 transform transition-all duration-300 ${
            feedback === 'correct' ? 'scale-105 border-green-400 bg-green-50' : 
            feedback === 'wrong' ? 'shake border-red-400 bg-red-50' : ''
          }`}>
            
            {/* Question Label */}
            <div className="text-center mb-6">
              <span className="bg-indigo-100 text-indigo-600 px-4 py-1 rounded-full text-sm font-bold uppercase tracking-widest">
                {currentQuestion.type.replace('_', ' ')}
              </span>
            </div>

            {/* Question Prompt */}
            <div className="text-center mb-10">
              <h1 className="text-5xl md:text-6xl font-fredoka text-gray-800 tracking-tighter">
                {currentQuestion.prompt}
              </h1>
            </div>

            {/* Interaction Area */}
            {currentQuestion.mode === InteractionMode.MULTIPLE_CHOICE ? (
              <div className="grid grid-cols-2 gap-4">
                {currentQuestion.options?.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(opt)}
                    disabled={!!feedback}
                    className={`p-6 rounded-2xl text-2xl font-bold transition-all border-b-4 active:border-b-0 active:translate-y-1 ${
                      feedback === 'correct' && opt === currentQuestion.answer ? 'bg-green-500 text-white border-green-700' :
                      feedback === 'wrong' && opt === currentQuestion.answer ? 'bg-green-200 text-green-800' :
                      'bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-4">
                <input
                  type="number"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAnswer(inputValue)}
                  disabled={!!feedback}
                  autoFocus
                  placeholder="?"
                  className="w-32 text-center text-4xl font-fredoka border-4 border-indigo-100 rounded-2xl p-4 focus:outline-none focus:border-indigo-400 text-indigo-600 placeholder-indigo-100"
                />
                <button
                  onClick={() => handleAnswer(inputValue)}
                  disabled={!!feedback || !inputValue}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-xl hover:bg-indigo-700 transition-colors shadow-lg"
                >
                  Check My Answer!
                </button>
              </div>
            )}

            {/* Voice Transcription Hint */}
            {isVoiceActive && (
              <div className="mt-8 text-center bg-gray-50 rounded-xl p-3 border border-dashed border-gray-300">
                <p className="text-sm text-gray-500 italic">
                  Listening: {transcribedText || 'Say your answer...'}
                </p>
                <div className="flex justify-center mt-2">
                  <div className="flex space-x-1">
                    <div className="w-1 h-3 bg-indigo-400 animate-bounce"></div>
                    <div className="w-1 h-3 bg-indigo-400 animate-bounce delay-75"></div>
                    <div className="w-1 h-3 bg-indigo-400 animate-bounce delay-150"></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Feedback Message */}
        <div className="h-20 flex items-center justify-center mt-6">
          {feedback === 'correct' && (
            <div className="text-green-500 text-3xl font-fredoka animate-bounce flex items-center space-x-2">
              <i className="fas fa-check-circle"></i>
              <span>Great Job! +10</span>
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="text-red-500 text-3xl font-fredoka flex items-center space-x-2">
              <i className="fas fa-times-circle"></i>
              <span>Oops! Try again -10</span>
            </div>
          )}
        </div>
      </main>

      {/* Decorative Elements */}
      <div className="fixed bottom-4 left-4 opacity-30 pointer-events-none hidden md:block">
        <img src="https://picsum.photos/200/200?random=1" className="w-24 h-24 rounded-full grayscale" alt="" />
      </div>
      <div className="fixed bottom-4 right-4 opacity-30 pointer-events-none hidden md:block">
        <img src="https://picsum.photos/200/200?random=2" className="w-24 h-24 rounded-full grayscale" alt="" />
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .shake {
          animation: shake 0.2s ease-in-out 0s 2;
        }
      `}</style>
    </div>
  );
};

export default App;
