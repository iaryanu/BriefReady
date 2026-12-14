'use client';

import { useEffect, useRef, useState } from 'react';

type ApiResult<T> = T & { error?: string };
type LocalUser = { id: string; email: string; user_metadata: { full_name: string; role: 'recruiter' | 'freelancer' } };
type BriefReadyBackend = {
  configured: boolean;
  auth: {
    signUp: (input: { email: string; password: string; name: string; role: 'recruiter' | 'freelancer' }) => Promise<{ user: LocalUser | null; session: unknown; error: string | null }>;
    signIn: (input: { email: string; password: string }) => Promise<{ user: LocalUser | null; session: unknown; error: string | null }>;
    signOut: () => Promise<void>;
    getSession: () => Promise<{ user: LocalUser | null }>;
  };
  analyseRequest: (originalRequest: string) => Promise<ApiResult<{ summary: string; missingDetails: string[]; unclearDetails: string[]; clarifyingQuestions: string[]; riskFlags: string[] }>>;
  publishProject: (payload: Record<string, unknown>) => Promise<ApiResult<{ project: Record<string, unknown>; aiReview: Record<string, unknown> }>>;
  listProjects: () => Promise<ApiResult<{ projects: Record<string, unknown>[] }>>;
  loadWorkspace: () => Promise<ApiResult<{ workspace: Record<string, unknown> | null }>>;
  saveWorkspace: (workspace: Record<string, unknown>) => Promise<ApiResult<{ ok: boolean }>>;
  createDemoSession: (input: { mode: 'shared'; role: 'recruiter' | 'freelancer' } | { mode: 'create-freelancer'; name: string } | { mode: 'restore'; accessToken: string }) => Promise<ApiResult<{ profileId: string; name: string; role: 'recruiter' | 'freelancer'; accessToken: string; accessCode?: string; shared: boolean }>>;
};

declare global { interface Window { briefReadyBackend?: BriefReadyBackend } }

function loadScript(id: string, src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing?.dataset.loaded === 'true') return resolve();
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement('script'); script.id = id; script.src = src; script.async = false;
    script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
    script.onerror = () => reject(new Error(`Could not load ${src}`)); document.body.appendChild(script);
  });
}

const SESSION_KEY = 'briefready.supabase.demo.session.v1';
export default function LegacyApp() {
  const [bootError, setBootError] = useState('');
  const [showIntro, setShowIntro] = useState(true);
  const introFrame = useRef<HTMLIFrameElement | null>(null);
  useEffect(() => {
    let disposed = false;
    const handleIntroMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== introFrame.current?.contentWindow || event.data?.type !== 'briefready:intro:close') return;
      setShowIntro(false);
    };
    window.addEventListener('message', handleIntroMessage);
    const request = async <T,>(path: string, body: Record<string, unknown>): Promise<ApiResult<T>> => {
      const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
      return result as ApiResult<T>;
    };
    const sessionRequest = async (input: Record<string, unknown>) => { const result = await request<{ profileId: string; name: string; role: 'recruiter' | 'freelancer'; accessToken: string; accessCode?: string; shared: boolean }>('/api/demo/session', input); if (input.mode !== 'restore') localStorage.setItem(SESSION_KEY, result.accessToken); return result; };
    const sessionUser = (session: { profileId: string; name: string; role: 'recruiter' | 'freelancer' }) => ({ id: session.profileId, email: `${session.role}@briefready.demo`, user_metadata: { full_name: session.name, role: session.role } });
    window.briefReadyBackend = {
      configured: true,
      auth: {
        signUp: async ({ name, role }) => {
          if (role !== 'freelancer') return { user: null, session: null, error: 'New individual demo accounts are currently freelancer accounts.' };
          try { const result = await sessionRequest({ mode: 'create-freelancer', name }); localStorage.setItem(SESSION_KEY, result.accessToken); return { user: sessionUser(result), session: { accessToken: result.accessToken, accessCode: result.accessCode }, error: null }; }
          catch (error) { return { user: null, session: null, error: error instanceof Error ? error.message : 'Could not create demo account.' }; }
        },
        signIn: async () => ({ user: null, session: null, error: 'Use a demo access code or choose a shared demo account.' }),
        signOut: async () => { localStorage.removeItem(SESSION_KEY); },
        getSession: async () => {
          const accessToken = localStorage.getItem(SESSION_KEY); if (!accessToken) return { user: null };
          try { const result = await sessionRequest({ mode: 'restore', accessToken }); return { user: sessionUser(result) }; }
          catch { localStorage.removeItem(SESSION_KEY); return { user: null }; }
        },
      },
      createDemoSession: sessionRequest,
      analyseRequest: (originalRequest) => request<{ summary: string; missingDetails: string[]; unclearDetails: string[]; clarifyingQuestions: string[]; riskFlags: string[] }>('/api/ai/analyze', { originalRequest }),
      publishProject: (payload) => request<{ project: Record<string, unknown>; aiReview: Record<string, unknown> }>('/api/projects', payload),
      listProjects: async () => ({ projects: [] }),
      loadWorkspace: async () => { const token = localStorage.getItem(SESSION_KEY); if (!token) return { workspace: null }; const response = await fetch('/api/demo/workspace', { headers: { 'x-briefready-session': token }, cache: 'no-store' }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not load workspace.'); return result; },
      saveWorkspace: async (workspace) => { const token = localStorage.getItem(SESSION_KEY); if (!token) throw new Error('Demo session expired.'); const response = await fetch('/api/demo/workspace', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-briefready-session': token }, body: JSON.stringify(workspace) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not save workspace.'); return result; },
    };
    const boot = async () => {
      try {
        await loadScript('briefready-legacy-app', '/legacy/app.js?v=round3-home-after-intro-20261214');
        await loadScript('briefready-legacy-rings', '/legacy/rings.js');
        if (disposed) return;
        // Always leave visitors on the public homepage after the intro closes.
        // Do not silently restore a prior demo session here: entering a demo must
        // happen only after the visitor explicitly chooses a recruiter/freelancer action.
      } catch (error) { setBootError(error instanceof Error ? error.message : 'Could not start BriefReady.'); }
    };
    void boot();
    return () => {
      disposed = true;
      delete window.briefReadyBackend;
      window.removeEventListener('message', handleIntroMessage);
    };
  }, []);

  // Keep the homepage completely stationary while the full-screen introduction is open.
  // Preserve the user's exact scroll position and inline styles, then restore them on Enter/Skip.
  useEffect(() => {
    if (!showIntro) return;

    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const previous = {
      htmlOverflow: html.style.overflow,
      htmlOverscrollBehavior: html.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
      bodyOverscrollBehavior: body.style.overscrollBehavior,
      bodyTouchAction: body.style.touchAction,
    };

    // Fix the body in place so wheel, trackpad, keyboard, and touch scrolling
    // cannot move the page behind the intro. Set width before hiding the scrollbar
    // to avoid a horizontal layout shift.
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.width = `${html.clientWidth}px`;
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    body.style.touchAction = 'none';

    const preventPageScroll = (event: Event) => event.preventDefault();
    window.addEventListener('wheel', preventPageScroll, { passive: false });
    window.addEventListener('touchmove', preventPageScroll, { passive: false });

    return () => {
      window.removeEventListener('wheel', preventPageScroll);
      window.removeEventListener('touchmove', preventPageScroll);
      html.style.overflow = previous.htmlOverflow;
      html.style.overscrollBehavior = previous.htmlOverscrollBehavior;
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.left = previous.bodyLeft;
      body.style.width = previous.bodyWidth;
      body.style.overflow = previous.bodyOverflow;
      body.style.overscrollBehavior = previous.bodyOverscrollBehavior;
      body.style.touchAction = previous.bodyTouchAction;
      window.scrollTo(0, scrollY);
    };
  }, [showIntro]);

  return <><div className="ambient-sky" aria-hidden="true"><canvas id="ambient-rings-canvas" /></div><div id="app" aria-live="polite" /><div id="toast-root" className="toast-root" aria-live="polite" aria-atomic="true" />{showIntro ? <div className="briefready-intro-overlay" role="dialog" aria-label="BriefReady introduction" aria-modal="true"><iframe ref={introFrame} title="BriefReady introduction" src="/legacy/intro.html" scrolling="no" /></div> : null}{bootError ? <div role="alert" className="fixed bottom-4 left-4 z-50 rounded-xl border border-red-300/30 bg-red-950/90 px-4 py-3 text-sm text-red-100">{bootError}</div> : null}</>;
}
