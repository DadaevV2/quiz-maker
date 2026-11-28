"use client";

import { useState } from "react";

// Определяем тип для вопроса, чтобы избавиться от any
interface Question {
  id: string;
  text: string;
  image_url: string | null;
  options: {
    id: string;
    text: string;
    is_correct: boolean;
  }[];
}

interface AIGeneratorProps {
  onGenerate: (questions: Question[]) => void;
}

export function AIGenerator({ onGenerate }: AIGeneratorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Введите тему");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim() }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Ошибка генерации");
      }

      const data = await response.json();
      onGenerate(data.questions);

      setIsOpen(false);
      setTopic("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Произошла ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full py-4 bg-linear-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-blue-700 transition-all min-h-14 text-lg shadow-lg flex items-center justify-center gap-2"
        >
          <span className="text-2xl">✨</span>
          Сгенерировать вопросы с ИИ
        </button>
      )}

      {isOpen && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Генерация с ИИ
            </h3>
            <button
              onClick={() => {
                setIsOpen(false);
                setError("");
                setTopic("");
              }}
              className="text-gray-500 hover:text-gray-700 p-2 min-h-12 min-w-12 flex items-center justify-center"
              aria-label="Закрыть"
            >
              ✕
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              О чем викторина?
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setError("");
              }}
              placeholder="Например: Таблица умножения на 7"
              className="w-full px-4 py-3 text-base border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:outline-none transition-colors"
              disabled={isLoading}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isLoading) {
                  handleGenerate();
                }
              }}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border-2 border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full py-4 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors min-h-14 text-lg flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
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
                Генерируем...
              </>
            ) : (
              <>
                <span className="text-xl">✨</span>
                Создать 5 вопросов
              </>
            )}
          </button>

          <p className="text-xs text-gray-500 text-center">
            ИИ создаст 5 готовых вопросов. Вы сможете их отредактировать.
          </p>
        </div>
      )}
    </>
  );
}
