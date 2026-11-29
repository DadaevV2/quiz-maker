import { NextRequest, NextResponse } from "next/server";

interface GeneratedOption {
  text: string;
  is_correct: boolean;
}

interface GeneratedQuestion {
  text: string;
  options: GeneratedOption[];
}

interface GigaChatResponse {
  questions: GeneratedQuestion[];
}

// Кэш access_token (живёт 30 минут)
let cachedToken: string | null = null;
let tokenExpiry: number = 0;

async function getAccessToken(): Promise<string> {
  const token = cachedToken;
  if (token && Date.now() < tokenExpiry) {
    return token;
  }

  const authKey = process.env.GIGACHAT_API_KEY;
  if (!authKey) {
    throw new Error("GigaChat API key not configured");
  }

  // Шаг 1: OAuth — получаем access_token
  const response = await fetch(
    "https://ngw.devices.sberbank.ru:9443/api/v2/oauth",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        RqUID: crypto.randomUUID(),
        Authorization: `Basic ${authKey}`, // ключ БЕЗ Base64
      },
      body: "scope=GIGACHAT_API_PERS",
    },
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OAuth error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  cachedToken = data.access_token;
  // expires_at в секундах, переводим в мс и отнимаем 5 минут (300 сек) на запас
  tokenExpiry = data.expires_at * 1000 - 300000;

  return cachedToken!;
}

export async function POST(request: NextRequest) {
  try {
    const { topic } = await request.json();

    const accessToken = await getAccessToken();

    const prompt = `Ты — опытный педагог. Создай 5 вопросов для викторины на тему "${topic}".

ТРЕБОВАНИЯ:
- Вопросы должны быть понятны школьникам
- К каждому вопросу ровно 4 варианта ответа
- Только один правильный ответ
- Язык: русский

ФОРМАТ ОТВЕТА (строго JSON):
{
  "questions": [
    {
      "text": "Текст вопроса 1",
      "options": [
        {"text": "Вариант 1", "is_correct": true},
        {"text": "Вариант 2", "is_correct": false},
        {"text": "Вариант 3", "is_correct": false},
        {"text": "Вариант 4", "is_correct": false}
      ]
    }
  ]
}

ВАЖНО: Верни ТОЛЬКО JSON, без дополнительного текста.`;

    // Шаг 2: Генерация вопросов
    let response = await fetch(
      "https://ngw.devices.sberbank.ru:9443/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          model: "GigaChat",
          messages: [
            {
              role: "system",
              content:
                "Ты помогаешь учителям создавать викторины для школьников.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      },
    );

    // Если токен истёк — обновляем и пробуем ещё раз
    if (response.status === 401) {
      cachedToken = null; // сбрасываем кэш
      const newToken = await getAccessToken();

      response = await fetch(
        "https://ngw.devices.sberbank.ru:9443/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${newToken}`,
          },
          body: JSON.stringify({
            model: "GigaChat",
            messages: [
              {
                role: "system",
                content:
                  "Ты помогаешь учителям создавать викторины для школьников.",
              },
              {
                role: "user",
                content: prompt,
              },
            ],
            temperature: 0.7,
            max_tokens: 2000,
          }),
        },
      );
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`GigaChat API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    let parsed: GigaChatResponse;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch {
      console.error("Failed to parse GigaChat response:", content);
      return NextResponse.json(
        { error: "Не удалось сгенерировать вопросы. Попробуйте еще раз." },
        { status: 500 },
      );
    }

    const questions = parsed.questions.map((q) => ({
      id: crypto.randomUUID(),
      text: q.text,
      image_url: null,
      options: q.options.map((opt) => ({
        id: crypto.randomUUID(),
        text: opt.text,
        is_correct: opt.is_correct,
      })),
    }));

    return NextResponse.json({ questions });
  } catch (error) {
    console.error("Error generating questions:", error);
    const message =
      error instanceof Error ? error.message : "Ошибка генерации вопросов";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
