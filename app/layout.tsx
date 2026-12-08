import type { Metadata } from 'next';
import './globals.css';
import './legacy.css';

export const metadata: Metadata = {
  title: 'BriefReady — Clarity before commitment',
  description: 'Turn vague project requests into clear, evidence-backed briefs.',
  applicationName: 'BriefReady',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#1d0a12" />
      </head>
      <body>{children}</body>
    </html>
  );
}
