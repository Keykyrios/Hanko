import type { Metadata } from "next";
import "@fontsource/dela-gothic-one/400.css";
import "@fontsource/zen-kaku-gothic-new/400.css";
import "@fontsource/zen-kaku-gothic-new/500.css";
import "@fontsource/zen-kaku-gothic-new/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import GsapInit from "@/components/GsapInit";

export const metadata: Metadata = {
  title: "Hanko: a control layer for AI agents",
  description:
    "Hanko seals every step an AI agent takes, caps what a run can spend, stops retry loops and asks a person before anything irreversible happens.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-sumi focus:px-4 focus:py-2 focus:text-washi">
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <GsapInit />
      </body>
    </html>
  );
}
