import { supabase } from "./supabase";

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

interface OptionToInsert {
  question_id: string;
  text: string;
  is_correct: boolean;
}

export async function saveQuizToDatabase(quiz: Quiz, guestToken: string) {
  try {
    // 1. Создаем викторину
    const { data: quizData, error: quizError } = await supabase
      .from("quizzes")
      .insert({
        title: quiz.title,
        guest_token: guestToken,
        is_published: true,
      })
      .select()
      .single();

    if (quizError) throw quizError;

    // 2. Создаем вопросы
    const questionsToInsert = quiz.questions.map((q, index) => ({
      quiz_id: quizData.id,
      order_index: index,
      text: q.text,
      image_url: q.image_url,
    }));

    const { data: questionsData, error: questionsError } = await supabase
      .from("questions")
      .insert(questionsToInsert)
      .select();

    if (questionsError) throw questionsError;

    // 3. Создаем варианты ответов
    const optionsToInsert: OptionToInsert[] = [];
    quiz.questions.forEach((question, qIndex) => {
      const questionId = questionsData[qIndex].id;
      question.options.forEach((option) => {
        optionsToInsert.push({
          question_id: questionId,
          text: option.text,
          is_correct: option.is_correct,
        });
      });
    });

    const { error: optionsError } = await supabase
      .from("options")
      .insert(optionsToInsert);

    if (optionsError) throw optionsError;

    return { quizId: quizData.id, success: true };
  } catch (error) {
    console.error("Error saving quiz:", error);
    return { success: false, error };
  }
}
