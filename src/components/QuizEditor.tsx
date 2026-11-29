"use client";

import { useState, useEffect } from "react";
import { ImageUpload } from "./ImageUpload";
import { AIGenerator } from "./AIGenerator";
import { saveQuizToDatabase } from "@/lib/saveQuiz";

interface Option {
  id: string;
  text: string;
  is_correct: boolean;
}

interface Question {
  id: string;
  text: string;
  image_url: string | null;
  options: Option[];
}

interface Quiz {
  title: string;
  questions: Question[];
}

export function QuizEditor() {
  // ✅ Начинаем с пустого состояния — одинаково на сервере и клиенте
  const [quiz, setQuiz] = useState<Quiz>({ title: "", questions: [] });
  const [guestToken, setGuestToken] = useState("");
  const [mounted, setMounted] = useState(false);

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const [error, setError] = useState("");

  // ✅ Загружаем черновик и токен ПОСЛЕ монтирования (только на клиенте)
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

  // ✅ Автосохранение черновика
  useEffect(() => {
    if (!mounted) return; // не сохраняем до монтирования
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

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publishedUrl);
    alert("Ссылка скопирована!");
  };

  // ✅ Заглушка до монтирования — убирает Hydration mismatch
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500 text-lg">Загрузка редактора...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      {/* Заголовок */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Создание викторины
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Название викторины */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Название викторины
          </label>
          <input
            type="text"
            value={quiz.title}
            onChange={(e) => setQuiz({ ...quiz, title: e.target.value })}
            placeholder="Например: Деление на 5, 3 класс"
            className="w-full px-4 py-3 text-lg border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Вопросы */}
        {quiz.questions.map((question, index) => (
          <div
            key={question.id}
            className="bg-white rounded-xl shadow-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Вопрос {index + 1}
              </h3>
              <button
                onClick={() => deleteQuestion(question.id)}
                className="text-red-500 hover:text-red-700 p-2 min-h-12 min-w-12 flex items-center justify-center"
                aria-label="Удалить вопрос"
              >
                ✕
              </button>
            </div>

            {/* Текст вопроса */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Текст вопроса
              </label>
              <textarea
                value={question.text}
                onChange={(e) =>
                  updateQuestion(question.id, { text: e.target.value })
                }
                placeholder="Введите вопрос..."
                rows={2}
                className="w-full px-4 py-3 text-base border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors resize-none"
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
              <label className="block text-sm font-medium text-gray-700">
                Варианты ответов (отметьте правильный)
              </label>
              {question.options.map((option) => (
                <div key={option.id} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct-${question.id}`}
                    checked={option.is_correct}
                    onChange={() =>
                      updateOption(question.id, option.id, { is_correct: true })
                    }
                    className="w-6 h-6 text-blue-600 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={option.text}
                    onChange={(e) =>
                      updateOption(question.id, option.id, {
                        text: e.target.value,
                      })
                    }
                    placeholder="Вариант ответа"
                    className="flex-1 px-4 py-3 text-base border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              ))}

              {question.options.length < 4 && (
                <button
                  onClick={() => addOption(question.id)}
                  className="w-full py-3 text-blue-600 hover:text-blue-700 font-medium border-2 border-dashed border-blue-300 rounded-lg hover:border-blue-400 transition-colors min-h-12"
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
          className="w-full py-4 bg-white border-2 border-gray-200 rounded-xl text-gray-700 font-medium hover:border-blue-500 hover:text-blue-600 transition-colors min-h-14 text-lg"
        >
          + Добавить вопрос вручную
        </button>

        {/* Сообщение об ошибке */}
        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg">
            <p className="font-medium text-red-900">{error}</p>
          </div>
        )}

        {/* Кнопка публикации */}
        {!publishedUrl && (
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="w-full py-4 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors min-h-14 text-lg shadow-lg"
          >
            {isPublishing ? "Публикуем..." : "Опубликовать и получить ссылку"}
          </button>
        )}

        {/* Ссылка после публикации */}
        {publishedUrl && (
          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              ✅ Викторина опубликована!
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                value={publishedUrl}
                readOnly
                className="flex-1 px-4 py-3 text-base border-2 border-gray-200 rounded-lg bg-gray-50"
              />
              <button
                onClick={handleCopyLink}
                className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors min-h-12"
              >
                Копировать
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
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg safe-bottom">
          <div className="max-w-2xl mx-auto px-4 py-4">
            <AIGenerator onGenerate={handleAIGenerate} />
          </div>
        </div>
      )}
    </div>
  );
}
