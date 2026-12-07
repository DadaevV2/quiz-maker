"use client";

import { useState, useEffect } from "react";
import { ImageUpload } from "./ImageUpload";
import { AIGenerator } from "./AIGenerator";
import { saveQuizToDatabase } from "@/lib/saveQuiz";
import { Quiz, Question, Option } from "@/lib/types";

export function QuizEditor() {
  const [quiz, setQuiz] = useState<Quiz>({ title: "", questions: [] });
  const [guestToken, setGuestToken] = useState("");
  const [mounted, setMounted] = useState(false);

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const saved = localStorage.getItem("quiz_draft");
    if (saved) {
      try {
        setQuiz(JSON.parse(saved));
      } catch {
        // битый черновик — игнорируем
      }
    }

    let token = localStorage.getItem("guest_token");
    if (!token) {
      token = crypto.randomUUID();
      localStorage.setItem("guest_token", token);
    }

    setGuestToken(token);
    setMounted(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!mounted) return;
    const timer = setTimeout(() => {
      localStorage.setItem("quiz_draft", JSON.stringify(quiz));
    }, 3000);
    return () => clearTimeout(timer);
  }, [quiz, mounted]);

  const addQuestion = () => {
    const newQuestion: Question = {
      id: crypto.randomUUID(),
      text: "",
      image_url: null,
      options: [
        { id: crypto.randomUUID(), text: "", is_correct: true },
        { id: crypto.randomUUID(), text: "", is_correct: false },
      ],
    };
    setQuiz({ ...quiz, questions: [...quiz.questions, newQuestion] });
  };

  const updateQuestion = (questionId: string, updates: Partial<Question>) => {
    setQuiz({
      ...quiz,
      questions: quiz.questions.map((q) =>
        q.id === questionId ? { ...q, ...updates } : q,
      ),
    });
  };

  const updateOption = (
    questionId: string,
    optionId: string,
    updates: Partial<Option>,
  ) => {
    setQuiz({
      ...quiz,
      questions: quiz.questions.map((q) => {
        if (q.id !== questionId) return q;

        const newOptions = q.options.map((opt) => {
          if (updates.is_correct && opt.id !== optionId) {
            return { ...opt, is_correct: false };
          }
          return opt.id === optionId ? { ...opt, ...updates } : opt;
        });

        return { ...q, options: newOptions };
      }),
    });
  };

  const addOption = (questionId: string) => {
    setQuiz({
      ...quiz,
      questions: quiz.questions.map((q) => {
        if (q.id !== questionId) return q;
        if (q.options.length >= 4) return q;

        return {
          ...q,
          options: [
            ...q.options,
            { id: crypto.randomUUID(), text: "", is_correct: false },
          ],
        };
      }),
    });
  };

  const deleteQuestion = (questionId: string) => {
    setQuiz({
      ...quiz,
      questions: quiz.questions.filter((q) => q.id !== questionId),
    });
  };

  const handleAIGenerate = (generatedQuestions: Question[]) => {
    setQuiz({
      ...quiz,
      questions: [...quiz.questions, ...generatedQuestions],
    });
  };

  const handlePublish = async () => {
    if (!quiz.title.trim()) {
      setError("Введите название викторины");
      return;
    }

    if (quiz.questions.length === 0) {
      setError("Добавьте хотя бы один вопрос");
      return;
    }

    setIsPublishing(true);
    setError("");

    const result = await saveQuizToDatabase(quiz, guestToken);

    if (result.success && result.quizId) {
      const url = `${window.location.origin}/quiz/${result.quizId}`;
      setPublishedUrl(url);
      localStorage.removeItem("quiz_draft");
    } else {
      setError("Не удалось опубликовать. Попробуйте еще раз.");
    }

    setIsPublishing(false);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Не удалось скопировать ссылку");
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mb-4"></div>
          <p className="text-gray-500 text-lg">Загрузка редактора...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50 pb-32">
      {/* Заголовок */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-5">
          <h1 className="text-3xl font-extrabold flex items-center gap-3">
            <span className="text-4xl">📝</span>
            <span className="bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Создание викторины
            </span>
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Название викторины */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition-all duration-200">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Название викторины
          </label>
          <input
            type="text"
            value={quiz.title}
            onChange={(e) => setQuiz({ ...quiz, title: e.target.value })}
            placeholder="Например: Деление на 5, 3 класс"
            className="w-full px-4 py-3 text-lg border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all"
          />
        </div>

        {/* Вопросы */}
        {quiz.questions.map((question, index) => (
          <div
            key={question.id}
            className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 space-y-4 hover:shadow-lg transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm">
                  {index + 1}
                </span>
                <h3 className="text-lg font-semibold text-gray-900">
                  Вопрос {index + 1}
                </h3>
              </div>
              <button
                onClick={() => deleteQuestion(question.id)}
                className="w-10 h-10 flex items-center justify-center rounded-full text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                aria-label="Удалить вопрос"
              >
                ✕
              </button>
            </div>

            {/* Текст вопроса */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Текст вопроса
              </label>
              <textarea
                value={question.text}
                onChange={(e) =>
                  updateQuestion(question.id, { text: e.target.value })
                }
                placeholder="Введите вопрос..."
                rows={2}
                className="w-full px-4 py-3 text-base border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all resize-none"
              />
            </div>

            {/* Загрузка картинки */}
            <ImageUpload
              imageUrl={question.image_url}
              onImageUpload={(url) =>
                updateQuestion(question.id, { image_url: url })
              }
            />

            {/* Варианты ответов */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700">
                Варианты ответов{" "}
                <span className="text-gray-500 font-normal">
                  (отметьте правильный)
                </span>
              </label>
              {question.options.map((option, optIndex) => (
                <div key={option.id} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct-${question.id}`}
                    checked={option.is_correct}
                    onChange={() =>
                      updateOption(question.id, option.id, {
                        is_correct: true,
                      })
                    }
                    className="w-5 h-5 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm text-gray-500 w-5">
                    {String.fromCharCode(1040 + optIndex)}.
                  </span>
                  <input
                    type="text"
                    value={option.text}
                    onChange={(e) =>
                      updateOption(question.id, option.id, {
                        text: e.target.value,
                      })
                    }
                    placeholder="Вариант ответа"
                    className="flex-1 px-4 py-3 text-base border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all"
                  />
                </div>
              ))}

              {question.options.length < 4 && (
                <button
                  onClick={() => addOption(question.id)}
                  className="w-full py-3 text-indigo-600 hover:text-indigo-700 font-medium border-2 border-dashed border-indigo-300 rounded-xl hover:border-indigo-400 hover:bg-indigo-50 transition-all min-h-12"
                >
                  + Добавить вариант
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Кнопка добавления вопроса */}
        <button
          onClick={addQuestion}
          className="w-full py-4 bg-white border-2 border-dashed border-gray-300 rounded-2xl text-gray-700 font-medium hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all min-h-14 text-lg shadow-sm"
        >
          + Добавить вопрос вручную
        </button>

        {/* Сообщение об ошибке */}
        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl">
            <p className="font-medium text-red-900">{error}</p>
          </div>
        )}

        {/* Кнопка публикации */}
        {!publishedUrl && (
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="w-full py-4 bg-linear-to-r from-emerald-500 to-green-600 text-white font-semibold rounded-2xl hover:from-emerald-600 hover:to-green-700 hover:-translate-y-0.5 hover:shadow-xl disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none transition-all duration-200 min-h-14 text-lg shadow-lg"
          >
            {isPublishing ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Публикуем...
              </span>
            ) : (
              "Опубликовать и получить ссылку"
            )}
          </button>
        )}

        {/* Ссылка после публикации */}
        {publishedUrl && (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <span className="text-2xl">✅</span>
              Викторина опубликована!
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                value={publishedUrl}
                readOnly
                className="flex-1 px-4 py-3 text-base border-2 border-gray-200 rounded-xl bg-gray-50"
              />
              <button
                onClick={handleCopyLink}
                className={`px-6 py-3 text-white font-medium rounded-xl transition-all duration-200 min-h-12 ${
                  copied
                    ? "bg-green-500 hover:bg-green-600"
                    : "bg-linear-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 hover:-translate-y-0.5 hover:shadow-lg"
                }`}
              >
                {copied ? "✓ Скопировано" : "Копировать"}
              </button>
            </div>

            <p className="text-sm text-gray-600">
              Отправьте эту ссылку ученикам, чтобы они могли пройти викторину.
            </p>
          </div>
        )}
      </div>

      {/* Плавающая кнопка AI-генерации */}
      {!publishedUrl && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-gray-200 shadow-2xl safe-bottom">
          <div className="max-w-2xl mx-auto px-4 py-4">
            <AIGenerator onGenerate={handleAIGenerate} />
          </div>
        </div>
      )}
    </div>
  );
}
