import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Офис-CRM",
  description: "Внутренняя CRM для веб-студии",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('office-crm-theme');var dark=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
