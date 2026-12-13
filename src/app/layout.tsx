import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { UiProvider } from "@/components/ui/UiProvider";
import { PeriodProvider } from "@/components/PeriodProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Narrow grotesk for headings and stage numerals, like the header rows of the paper forms.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SIMONEV Perwalian - Fakultas Teknik UKWMS",
  description: "Sistem Informasi Monitoring dan Evaluasi Akademik Mahasiswa oleh Wali Studi FT UKWMS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-900">
        <AuthProvider>
          <UiProvider>
            <PeriodProvider>{children}</PeriodProvider>
          </UiProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
