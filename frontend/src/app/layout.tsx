import type { Metadata } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { OneMoreRepApp } from '@/components/OneMoreRepApp';
import './globals.css';

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const condensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'OneMoreSet',
  description: 'Log sessions, keep a streak, and see the monthly standings for your training group.',
  icons: { icon: '/icon.svg' },
};

const themeBoot = `(function(){try{if(localStorage.getItem('omr-theme')==='dark')document.documentElement.dataset.theme='dark';}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${barlow.variable} ${condensed.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <OneMoreRepApp />
        {children}
      </body>
    </html>
  );
}
