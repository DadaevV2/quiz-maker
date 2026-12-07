"use client";
import { useState } from "react";
import { Question } from "@/lib/types";

interface QuizPlayerProps {
  quizTitle: string;
  questions: Question[];
}

export function QuizPlayer({ quizTitle, questions }: QuizPlayerProps) {
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;

  const handleSelect = (optionId: string) => {
    if (answered) return;
    setSelectedOptionId(optionId);
  };

  const handleCheck = () => {
    if (!selectedOptionId) return;
    const selectedOption = currentQuestion.options.find(
      (o) => o.id === selectedOptionId,
    );
    if (selectedOption?.is_correct) {
      setScore(score + 1);
    }
    setAnswered(true);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= totalQuestions) {
      setFinished(true);
    } else {
      setCurrentIndex(currentIndex + 1);
      setSelectedOptionId(null);
      setAnswered(false);
    }
  };

  const handleRestart = () => {
    setStarted(false);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
  };

  // ── Экран 1: Приветствие ──
  if (!started) {
    return (
      <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-100 p-8 max-w-md w-full text-center space-y-6 hover:shadow-3xl transition-all duration-300">
          <div className="text-7xl animate-bounce">🎯</div>
          <h1 className="text-3xl font-extrabold bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            {quizTitle}
          </h1>
          <p className="text-lg text-gray-600">
            {totalQuestions} {getQuestionWord(totalQuestions)} — готовься!
          </p>
          <button
            onClick={() => setStarted(true)}
            className="w-full py-5 bg-linear-to-r from-emerald-500 to-green-600 text-white text-xl font-bold rounded-2xl hover:from-emerald-600 hover:to-green-700 hover:-translate-y-0.5 hover:shadow-xl active:scale-95 transition-all duration-200 shadow-lg min-h-14"
          >
            Начать викторину
          </button>
        </div>
      </div>
    );
  }

  // ── Экран 2: Результат ──
  if (finished) {
    const percent = Math.round((score / totalQuestions) * 100);
    const emoji =
      percent === 100
        ? "🏆"
        : percent >= 70
          ? "🎉"
          : percent >= 40
            ? "👍"
            : "💪";
    const message =
      percent === 100
        ? "Идеально! Ты настоящий знаток!"
        : percent >= 70
          ? "Отличный результат!"
          : percent >= 40
            ? "Хорошая попытка! Повтори тему."
            : "Не расстраивайся — попробуй еще раз!";

    return (
      <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-100 p-8 max-w-md w-full text-center space-y-6">
          <div className="text-8xl animate-bounce">{emoji}</div>
          <h1 className="text-3xl font-extrabold bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Викторина пройдена!
          </h1>
          <div className="bg-linear-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 border border-indigo-100">
            <p className="text-5xl font-extrabold bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              {score} / {totalQuestions}
            </p>
            <p className="text-lg text-gray-700 mt-2">{message}</p>
            <p className="text-sm text-gray-500 mt-1">
              Правильных ответов: {percent}%
            </p>
          </div>
          <button
            onClick={handleRestart}
            className="w-full py-5 bg-linear-to-r from-indigo-600 to-purple-600 text-white text-xl font-bold rounded-2xl hover:from-indigo-700 hover:to-purple-700 hover:-translate-y-0.5 hover:shadow-xl active:scale-95 transition-all duration-200 shadow-lg min-h-14"
          >
            Пройти еще раз
          </button>
        </div>
      </div>
    );
  }

  // ── Экран 3: Вопрос ──
  const correctOption = currentQuestion.options.find((o) => o.is_correct);

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50 flex flex-col">
      {/* Прогресс */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-gray-900 truncate mr-4">
              {quizTitle}
            </h1>
            <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full whitespace-nowrap">
              Вопрос {currentIndex + 1} из {totalQuestions}
            </span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-indigo-500 to-purple-600 transition-all duration-500 ease-out"
              style={{
                width: `${((currentIndex + 1) / totalQuestions) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-2xl mx-auto px-4 py-6 w-full space-y-4">
        {/* Текст вопроса */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition-all duration-200">
          <h2 className="text-2xl font-bold text-gray-900 leading-relaxed">
            {currentQuestion.text}
          </h2>
          {currentQuestion.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentQuestion.image_url}
              alt="К вопросу"
              className="mt-4 w-full max-h-64 object-contain rounded-xl border-2 border-gray-100"
            />
          )}
        </div>

        {/* Варианты ответов */}
        <div className="space-y-3">
          {currentQuestion.options.map((option) => {
            const isSelected = selectedOptionId === option.id;
            const isCorrectAnswer = option.is_correct;
            const showResult = answered;

            let buttonClass =
              "bg-white border-2 border-gray-200 hover:border-indigo-500 hover:shadow-md";
            if (showResult) {
              if (isCorrectAnswer) {
                buttonClass = "bg-green-50 border-2 border-green-600 shadow-md";
              } else if (isSelected && !isCorrectAnswer) {
                buttonClass = "bg-red-50 border-2 border-red-600 shadow-md";
              } else {
                buttonClass = "bg-white border-2 border-gray-200 opacity-60";
              }
            } else if (isSelected) {
              buttonClass = "bg-indigo-50 border-2 border-indigo-600 shadow-md";
            }

            return (
              <button
                key={option.id}
                onClick={() => handleSelect(option.id)}
                disabled={answered}
                className={`w-full px-5 py-4 text-lg font-medium text-left rounded-xl transition-all duration-200 min-h-14 flex items-center gap-3 ${buttonClass}`}
              >
                <span
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-all
                    ${
                      isSelected || (showResult && isCorrectAnswer)
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-600"
                    }
                  `}
                >
                  {option.text.charAt(0).toUpperCase()}
                </span>
                <span className="text-gray-900">{option.text}</span>
                {showResult && isCorrectAnswer && (
                  <span className="ml-auto text-2xl">✓</span>
                )}
                {showResult && isSelected && !isCorrectAnswer && (
                  <span className="ml-auto text-2xl">✗</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Фидбек после ответа */}
        {answered && (
          <div
            className={`
              p-4 rounded-xl text-center font-semibold text-lg animate-fade-in
              ${
                selectedOptionId === correctOption?.id
                  ? "bg-green-50 text-green-800 border-2 border-green-200"
                  : "bg-red-50 text-red-800 border-2 border-red-200"
              }
            `}
          >
            {selectedOptionId === correctOption?.id
              ? "🎉 Правильно!"
              : `😅 Неверно. Правильный ответ: ${correctOption?.text}`}
          </div>
        )}
      </div>

      {/* Нижняя панель с кнопкой действия */}
      <div className="sticky bottom-0 bg-white/80 backdrop-blur-xl border-t border-gray-200 shadow-2xl safe-bottom">
        <div className="max-w-2xl mx-auto px-4 py-4">
          {!answered ? (
            <button
              onClick={handleCheck}
              disabled={!selectedOptionId}
              className="w-full py-4 bg-linear-to-r from-indigo-600 to-purple-600 text-white text-lg font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 hover:-translate-y-0.5 hover:shadow-xl disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none transition-all duration-200 min-h-14 shadow-lg"
            >
              Ответить
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="w-full py-4 bg-linear-to-r from-emerald-500 to-green-600 text-white text-lg font-bold rounded-xl hover:from-emerald-600 hover:to-green-700 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 min-h-14 shadow-lg"
            >
              {currentIndex + 1 >= totalQuestions
                ? "Показать результат"
                : "Следующий вопрос"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Вспомогательная функция для склонения слова "вопрос"
function getQuestionWord(n: number): string {
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return "вопросов";
  if (lastDigit === 1) return "вопрос";
  if (lastDigit >= 2 && lastDigit <= 4) return "вопроса";
  return "вопросов";
}
