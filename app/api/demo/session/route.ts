import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const mode = String(body?.mode || '');
    if (mode === 'shared') {
      const role = body?.role === 'freelancer' ? 'freelancer' : 'recruiter';
      const demoKey = role === 'freelancer' ? 'shared_freelancer' : 'shared_recruiter';
      const rows = await db<Array<{profile_id:string; profiles:{id:string;display_name:string;role:string}}>>(
        `demo_accounts?select=profile_id,profiles(id,display_name,role)&demo_key=eq.${demoKey}&enabled=eq.true&limit=1`
      );
      const account = rows?.[0];
      if (!account) return NextResponse.json({ error: 'The shared demo account is missing. Check the demo account SQL setup.' }, { status: 404 });
      return NextResponse.json({ profileId: account.profile_id, name: account.profiles?.display_name || (role === 'freelancer' ? 'Freelancer Demo' : 'Recruiter Demo'), role, accessToken: `shared:${demoKey}`, shared: true });
    }
    if (mode === 'restore') {
      const token = String(body?.accessToken || '');
      if (token.startsWith('shared:')) {
        const demoKey = token.slice(7);
        if (!['shared_freelancer','shared_recruiter'].includes(demoKey)) return NextResponse.json({ error:'Invalid demo session.' }, { status:401 });
        const role = demoKey.endsWith('freelancer') ? 'freelancer' : 'recruiter';
        const rows = await db<Array<{profile_id:string;profiles:{display_name:string}}>>(`demo_accounts?select=profile_id,profiles(display_name)&demo_key=eq.${demoKey}&enabled=eq.true&limit=1`);
        if (!rows[0]) return NextResponse.json({ error:'Demo account not found.' }, { status:404 });
        return NextResponse.json({ profileId:rows[0].profile_id, name:rows[0].profiles.display_name, role, accessToken:token, shared:true });
      }
      return NextResponse.json({ error:'Invalid shared demo session.' }, { status:401 });
    }
    return NextResponse.json({ error:'Unsupported demo session action.' }, { status:400 });
  } catch (error) {
    return NextResponse.json({ error:error instanceof Error ? error.message : 'Could not create demo session.' }, { status:500 });
  }
}
