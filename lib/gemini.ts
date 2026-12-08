import { GoogleGenAI } from '@google/genai';

export type AiProjectReview = {
  summary: string;
  missingDetails: string[];
  unclearDetails: string[];
  clarifyingQuestions: string[];
  riskFlags: string[];
};

let client: GoogleGenAI | null = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured on the server.');
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean).slice(0, 10);
}

function safeParse(text: string): Record<string, unknown> {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const parsed: unknown = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Gemini returned an invalid response shape.');
  return parsed as Record<string, unknown>;
}

async function generateJson(prompt: string): Promise<Record<string, unknown>> {
  const ai = getClient();
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });
  const text = response.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return safeParse(text);
}

export async function summarizeRequest(originalRequest: string) {
  const prompt = `You are BriefReady, a project-scope clarity assistant. Analyse the exact client request below. Do not invent facts, fill gaps, or turn guesses into confirmed requirements. Preserve the client's intent. Return ONLY valid JSON with this exact shape: {"summary":"string","missingDetails":["string"],"unclearDetails":["string"],"clarifyingQuestions":["string"],"riskFlags":["string"]}. The summary must be a concise, factual summary of only what the request states. List unanswered decisions in missingDetails. List vague or ambiguous wording in unclearDetails. Ask concise questions that would resolve the gaps. Use empty arrays when none apply. Request:\n---\n${originalRequest.slice(0, 18000)}\n---`;
  const raw = await generateJson(prompt);
  return {
    summary: typeof raw.summary === 'string' ? raw.summary.trim() : '',
    missingDetails: cleanStringArray(raw.missingDetails),
    unclearDetails: cleanStringArray(raw.unclearDetails),
    clarifyingQuestions: cleanStringArray(raw.clarifyingQuestions),
    riskFlags: cleanStringArray(raw.riskFlags),
  } satisfies AiProjectReview;
}

export async function reviewProjectForPublishing(originalRequest: string, fields: Record<string, string>): Promise<AiProjectReview> {
  const prompt = `You are BriefReady's final project-brief quality reviewer. Review the original client request and the recruiter's structured details before publication. Do not invent or add requirements. The structured fields may contain extra clarification provided by the recruiter; treat them as intended scope, but flag vague or contradictory text. Do not reject a project solely because optional detail is absent; identify remaining unanswered items. Return ONLY valid JSON with this exact shape: {"summary":"string","missingDetails":["string"],"unclearDetails":["string"],"clarifyingQuestions":["string"],"riskFlags":["string"]}. The summary must describe the intended project in plain language based only on the supplied information. missingDetails should list important details still absent or empty. unclearDetails should list fields that are present but too vague to be actionable. clarifyingQuestions should ask specific questions. riskFlags should call out contradictions, unrealistic or untestable acceptance criteria, undefined dependencies, or other scope risks. Do not fill gaps for the user.\nOriginal client request:\n${originalRequest.slice(0, 18000)}\n\nStructured project details (JSON):\n${JSON.stringify(fields).slice(0, 10000)}`;
  const raw = await generateJson(prompt);
  return {
    summary: typeof raw.summary === 'string' ? raw.summary.trim() : '',
    missingDetails: cleanStringArray(raw.missingDetails),
    unclearDetails: cleanStringArray(raw.unclearDetails),
    clarifyingQuestions: cleanStringArray(raw.clarifyingQuestions),
    riskFlags: cleanStringArray(raw.riskFlags),
  } satisfies AiProjectReview;
}
