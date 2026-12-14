import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';
export const runtime = 'nodejs';
async function verify(token:string) {
  if (token.startsWith('shared:')) {
    const key=token.slice(7); if(!['shared_freelancer','shared_recruiter'].includes(key)) throw new Error('Invalid shared demo session.');
    const rows=await db<Array<{profile_id:string}>>(`demo_accounts?select=profile_id&demo_key=eq.${key}&enabled=eq.true&limit=1`);
    if(!rows[0]) throw new Error('Shared demo account not found.'); return rows[0].profile_id;
  }
  throw new Error('A valid demo session is required.');
}
export async function GET(request:NextRequest) {
  try { const token=request.headers.get('x-briefready-session')||''; const profileId=await verify(token);
    const rows=await db<Array<{workspace_state:Record<string,unknown>}>>(`demo_workspace_state?select=workspace_state&profile_id=eq.${profileId}&limit=1`);
    return NextResponse.json({ workspace:rows[0]?.workspace_state||null });
  } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:'Could not load workspace.'},{status:401}); }
}
export async function PUT(request:NextRequest) {
  try { const token=request.headers.get('x-briefready-session')||''; const profileId=await verify(token); const workspace=await request.json();
    const rows=await db<Array<{profile_id:string}>>(`demo_workspace_state?on_conflict=profile_id`,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify([{profile_id:profileId,workspace_state:workspace}])});
    return NextResponse.json({ok:true,profileId:rows[0]?.profile_id||profileId});
  } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:'Could not save workspace.'},{status:400}); }
}
