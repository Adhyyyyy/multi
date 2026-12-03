import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-serif",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "EchoMind-AI | Family Memory & Storytelling Companion",
  description:
    "Academic AI-powered multimedia cognitive support system connecting individuals with autobiographical memories through vision, voice, and storytelling.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full ${lora.variable} ${jakarta.variable}`}>
      <body className="min-h-full flex flex-col bg-[#FAF6F0] text-[#23201D] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
