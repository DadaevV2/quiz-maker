import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { QuizPlayer } from "@/components/QuizPlayer";
import { QuizDB, QuestionDB } from "@/lib/types";

// Загружаем данные на сервере — быстро и с SEO
async function getQuiz(id: string): Promise<QuizDB | null> {
  const { data: quiz, error } = await supabase
    .from("quizzes")
    .select(
      "id, title, questions(id, text, image_url, order_index, options(id, text, is_correct))",
    )
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (error || !quiz) return null;
  return quiz as QuizDB;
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

  // Сортируем вопросы по порядку и приводим к формату QuestionDB
  const questions: QuestionDB[] = quiz.questions
    .sort((a, b) => a.order_index - b.order_index)
    .map((q) => ({
      id: q.id,
      quiz_id: quiz.id,
      order_index: q.order_index,
      text: q.text,
      image_url: q.image_url,
      options: q.options.map((opt) => ({
        id: opt.id,
        text: opt.text,
        is_correct: opt.is_correct,
      })),
    }));

  return <QuizPlayer quizTitle={quiz.title} questions={questions} />;
}
