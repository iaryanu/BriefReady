import { NextRequest, NextResponse } from 'next/server';
import { reviewProjectForPublishing } from '@/lib/gemini';

export const runtime = 'nodejs';
export const maxDuration = 30;

const REQUIRED_FIELDS = ['projectGoal', 'deliverables', 'requiredSkills', 'deadline', 'budget', 'assets', 'hosting', 'acceptance'] as const;
type DetailKey = (typeof REQUIRED_FIELDS)[number];
function normaliseFields(value: unknown): Record<DetailKey, string> {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(REQUIRED_FIELDS.map((key) => [key, typeof source[key] === 'string' ? source[key].trim().slice(0, 3000) : ''])) as Record<DetailKey, string>;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const originalRequest = typeof body?.originalRequest === 'string' ? body.originalRequest.trim() : '';
    const fields = normaliseFields(body?.detailFields);
    const filledCount = REQUIRED_FIELDS.filter((key) => fields[key].length > 0).length;
    const completeness = Math.round((filledCount / REQUIRED_FIELDS.length) * 100);
    if (originalRequest.length < 20) return NextResponse.json({ error: 'The original client request is missing or too short.' }, { status: 400 });
    if (filledCount < 6) return NextResponse.json({ error: 'Publishing is locked until at least 6 of 8 project details are completed.', missingFields: REQUIRED_FIELDS.filter((key) => !fields[key]), completeness }, { status: 422 });

    const aiReview = await reviewProjectForPublishing(originalRequest, fields);
    const title = (fields.projectGoal || body?.title || 'New project').split(/[.!?\n]/)[0].trim().slice(0, 90) || 'New project';
    const requiredSkills = Array.isArray(body?.requiredSkills)
      ? body.requiredSkills.filter((value: unknown): value is string => typeof value === 'string').map((value: string) => value.trim()).filter(Boolean).slice(0, 30)
      : fields.requiredSkills.split(',').map((value) => value.trim()).filter(Boolean).slice(0, 30);
    const project = {
      id: `br-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      owner: 'recruiter', ownerName: String(body?.ownerName || 'BriefReady user').slice(0, 120), title,
      summary: aiReview.summary || String(body?.summary || '').slice(0, 1000), createdAt: Date.now(), status: 'open', sample: false,
      result: body?.analysis && typeof body.analysis === 'object' ? { ...body.analysis, aiReview } : { aiReview },
      brief: String(body?.brief || '').slice(0, 30000), checklist: Array.isArray(body?.checklist) ? body.checklist.slice(0, 30) : [],
      questions: [...new Set([...(Array.isArray(body?.questions) ? body.questions : []), ...aiReview.clarifyingQuestions])].filter((value) => typeof value === 'string').slice(0, 20),
      tags: requiredSkills, requiredSkills, detailFields: fields, completeness, budget: fields.budget || 'To be discussed', aiReview,
      qualityAssessment: body?.qualityAssessment && typeof body.qualityAssessment === 'object' ? body.qualityAssessment : null,
    };
    return NextResponse.json({ project, aiReview }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Project review failed.';
    const status = message.includes('not configured') ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
