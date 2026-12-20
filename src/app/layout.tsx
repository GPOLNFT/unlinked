import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Unlinked | Wallet Exposure Scanner & Privacy Migration on BNB Chain",
  description:
    "See what any stranger can learn from your BNB Chain wallet in 30 seconds, then cut the links safely over Nym Mixnet and shielded transfers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-[#FBFBFC] text-zinc-950 font-sans transition-colors duration-300 dark:bg-[#08090A] dark:text-zinc-100 selection:bg-amber-500/20 selection:text-amber-900 dark:selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
