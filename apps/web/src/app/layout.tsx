import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

/** Provisional: the real metadata, canonical and social tags land with step 31. */
export const metadata: Metadata = {
  title: "Eduardo Colissi",
  description: "Currículo e portfólio — versionado, bilíngue e legível por máquina.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-[--color-ink] text-[--color-paper] antialiased">{children}</body>
    </html>
  );
}
