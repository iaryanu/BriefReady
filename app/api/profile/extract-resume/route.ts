import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';
export const maxDuration = 45;
const MAX_BYTES = 8 * 1024 * 1024;

function cleanList(value: unknown, limit = 20): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim()).filter(Boolean).slice(0, limit);
}
function parseJson(text: string): Record<string, unknown> {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const value: unknown = JSON.parse(cleaned);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Gemini returned an invalid profile format.');
  return value as Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const key = process.env.GEMINI_;
    if (!key) return NextResponse.json({ error: 'The separate resume-extraction Gemini key (GEMINI_) is not configured in Vercel.' }, { status: 503 });
    const form = await request.formData();
    const file = form.get('resume');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Upload a PDF resume.' }, { status: 400 });
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return NextResponse.json({ error: 'Only PDF resumes are supported.' }, { status: 415 });
    if (file.size < 1 || file.size > MAX_BYTES) return NextResponse.json({ error: 'The PDF must be between 1 byte and 8 MB.' }, { status: 413 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: [{
        inlineData: { mimeType: 'application/pdf', data: bytes.toString('base64') },
      }, {
        text: `Extract a factual freelancer profile from this resume. Do not infer, embellish, or invent anything. If a field is absent, return an empty string or empty array. Keep each experience, education, project, certification and link as a concise string. Skills must be explicitly supported by the resume. Return ONLY JSON with this exact shape: {"name":"","headline":"","bio":"","skills":[],"experience":[],"education":[],"projects":[],"certifications":[],"links":[]}. Do not add a rating or skill proficiency level.`,
      }],
      config: { responseMimeType: 'application/json', temperature: 0.1 },
    });
    if (!response.text) throw new Error('Gemini returned an empty extraction.');
    const raw = parseJson(response.text);
    return NextResponse.json({
      name: typeof raw.name === 'string' ? raw.name.trim() : '',
      headline: typeof raw.headline === 'string' ? raw.headline.trim() : '',
      bio: typeof raw.bio === 'string' ? raw.bio.trim() : '',
      skills: cleanList(raw.skills), experience: cleanList(raw.experience),
      education: cleanList(raw.education), projects: cleanList(raw.projects),
      certifications: cleanList(raw.certifications), links: cleanList(raw.links),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Resume extraction failed.';
    return NextResponse.json({ error: message }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
