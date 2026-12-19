export interface QuizItem {
  question: string;
  answer: string;
}

export interface StudyAiResult {
  summary: string;
  quizzes: QuizItem[];
  model: string;
}

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b';

export async function generateStudySummaryAndQuiz(sourceText: string, title = '학습 자료'): Promise<StudyAiResult> {
  const trimmed = sourceText.trim().slice(0, 6000);
  const prompt = `당신은 농촌지도사(재배학·작물생리학·토양학·농촌지도론 등) 수험생의 아이패드 공부 도우미 AI입니다. 아래 학습 자료("${title}")를 분석하여 시험 출제 포인트 중심으로 반드시 유효한 JSON 객체만 출력하세요. 다른 설명이나 마크다운 코드펜스를 넣지 마세요.

출력 JSON 형식:
{
  "summary": "시험 출제 핵심 개념과 암기 키워드를 한국어 마크다운 불릿 포인트로 3~6줄 요약",
  "quizzes": [
    { "question": "농촌지도사 시험 스타일 복습 질문 1", "answer": "핵심 키워드가 포함된 명확한 정답 1" },
    { "question": "농촌지도사 시험 스타일 복습 질문 2", "answer": "핵심 키워드가 포함된 명확한 정답 2" },
    { "question": "농촌지도사 시험 스타일 복습 질문 3", "answer": "핵심 키워드가 포함된 명확한 정답 3" }
  ]
}

학습 자료:
${trimmed}`;

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      format: 'json'
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama 요청 실패 (${response.status}): ${await response.text()}`);
  }

  const data = (await response.json()) as { response?: string };
  const raw = data.response?.trim() ?? '{}';

  try {
    const parsed = JSON.parse(raw) as { summary?: string; quizzes?: QuizItem[] };
    return {
      summary: parsed.summary || '요약을 생성하지 못했습니다.',
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      model: OLLAMA_MODEL
    };
  } catch {
    return {
      summary: raw,
      quizzes: [],
      model: OLLAMA_MODEL
    };
  }
}
