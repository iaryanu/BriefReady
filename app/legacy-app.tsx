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

const ACCOUNT_KEY = 'briefready.local.accounts.v1';
const SESSION_KEY = 'briefready.local.session.v1';
function readAccounts(): Array<{ email: string; name: string; role: 'recruiter' | 'freelancer' }> {
  try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY) || '[]'); } catch { return []; }
}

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
    const localUser = (account: { email: string; name: string; role: 'recruiter' | 'freelancer' }): LocalUser => ({
      id: `local-${btoa(account.email).replace(/[^a-z0-9]/gi, '').slice(0, 24)}`,
      email: account.email,
      user_metadata: { full_name: account.name, role: account.role },
    });
    window.briefReadyBackend = {
      configured: true,
      auth: {
        signUp: async ({ email, name, role }) => {
          const normalEmail = email.trim().toLowerCase();
          const accounts = readAccounts();
          if (accounts.some((account) => account.email === normalEmail)) return { user: null, session: null, error: 'A local profile with this email already exists. Sign in instead.' };
          const account = { email: normalEmail, name: name.trim(), role };
          localStorage.setItem(ACCOUNT_KEY, JSON.stringify([...accounts, account]));
          const user = localUser(account); localStorage.setItem(SESSION_KEY, JSON.stringify(account));
          return { user, session: { local: true }, error: null };
        },
        signIn: async ({ email }) => {
          const normalEmail = email.trim().toLowerCase();
          const account = readAccounts().find((item) => item.email === normalEmail);
          if (!account) return { user: null, session: null, error: 'No local profile found. Create one or use the demo.' };
          localStorage.setItem(SESSION_KEY, JSON.stringify(account));
          return { user: localUser(account), session: { local: true }, error: null };
        },
        signOut: async () => { localStorage.removeItem(SESSION_KEY); },
        getSession: async () => {
          try { const account = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return { user: account ? localUser(account) : null }; }
          catch { return { user: null }; }
        },
      },
      analyseRequest: (originalRequest) => request<{ summary: string; missingDetails: string[]; unclearDetails: string[]; clarifyingQuestions: string[]; riskFlags: string[] }>('/api/ai/analyze', { originalRequest }),
      publishProject: (payload) => request<{ project: Record<string, unknown>; aiReview: Record<string, unknown> }>('/api/projects', payload),
      // Published briefs and workspace data remain in this browser's localStorage.
      listProjects: async () => ({ projects: [] }),
      loadWorkspace: async () => ({ workspace: null }),
      saveWorkspace: async () => ({ ok: true }),
    };
    const boot = async () => {
      try {
        await loadScript('briefready-legacy-app', '/legacy/app.js');
        await loadScript('briefready-legacy-rings', '/legacy/rings.js');
        if (disposed) return;
        const { user } = await window.briefReadyBackend?.auth.getSession() || { user: null };
        if (user) window.dispatchEvent(new CustomEvent('briefready:restore-session', { detail: { user } }));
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
