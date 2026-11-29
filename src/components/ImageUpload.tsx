"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface ImageUploadProps {
  imageUrl: string | null;
  onImageUpload: (url: string) => void;
}

export function ImageUpload({ imageUrl, onImageUpload }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from("quiz-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data, error: urlError } = await supabase.storage
        .from("quiz-images")
        .createSignedUrl(filePath, 86400); // URL действителен 24 часа

      if (urlError) throw urlError;

      onImageUpload(data.signedUrl);
    } catch (error) {
      console.error("Error uploading image:", error);
      alert("Не удалось загрузить картинку");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Картинка к вопросу (необязательно)
      </label>

      {imageUrl ? (
        <div className="relative">
          <img
            src={imageUrl}
            alt="К вопросу"
            className="w-full h-48 object-cover rounded-lg border-2 border-gray-200"
          />
          <button
            onClick={() => onImageUpload("")}
            className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 min-h-[48px] min-w-[48px] flex items-center justify-center"
            aria-label="Удалить картинку"
          >
            ✕
          </button>
        </div>
      ) : (
        <label
          className={`
          flex flex-col items-center justify-center w-full h-32 
          border-2 border-dashed border-gray-300 rounded-lg 
          cursor-pointer hover:border-blue-500 hover:bg-blue-50 
          transition-colors min-h-[80px]
          ${isUploading ? "opacity-50 cursor-not-allowed" : ""}
        `}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <svg
                className="animate-spin h-8 w-8 text-blue-600"
                viewBox="0 0 24 24"
              >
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
              <span className="text-sm text-gray-600">Загрузка...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <span className="text-3xl">📷</span>
              <span className="text-sm text-gray-600">
                Нажмите, чтобы загрузить
              </span>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
            disabled={isUploading}
          />
        </label>
      )}
    </div>
  );
}
