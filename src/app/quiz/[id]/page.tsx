import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { QuizPlayer } from "@/components/QuizPlayer";

export const dynamic = "force-dynamic";
export const dynamicParams = false;

interface OptionData {
  id: string;
  text: string;
  is_correct: boolean;
}

interface QuestionData {
  id: string;
  text: string;
  image_url: string | null;
  order_index: number;
  options: OptionData[];
}

interface QuizData {
  id: string;
  title: string;
  questions: {
    id: string;
    text: string;
    image_url: string | null;
    order_index: number;
    options: {
      id: string;
      text: string;
      is_correct: boolean;
    }[];
  }[];
}

// Загружаем данные на сервере — быстро и с SEO
async function getQuiz(id: string): Promise<QuizData | null> {
  const { data: quiz, error } = await supabase
    .from("quizzes")
    .select(
      "id, title, questions(id, text, image_url, order_index, options(id, text, is_correct))",
    )
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (error || !quiz) return null;
  return quiz as QuizData;
}

export default async function QuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const quiz = await getQuiz(id);

  if (!quiz) {
    notFound();
  }

  // Сортируем вопросы по порядку
  const questions: QuestionData[] = quiz.questions
    .sort((a, b) => a.order_index - b.order_index)
    .map((q) => ({
      id: q.id,
      text: q.text,
      image_url: q.image_url,
      order_index: q.order_index,
      options: q.options.map((opt) => ({
        id: opt.id,
        text: opt.text,
        is_correct: opt.is_correct,
      })),
    }));

  return <QuizPlayer quizTitle={quiz.title} questions={questions} />;
}
