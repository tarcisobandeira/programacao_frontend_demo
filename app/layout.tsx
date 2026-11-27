import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/styles/globals.css";
import Header from "@/components/Header";
import SidebarArea from "@/components/SidebarArea";
import { RecursoProvider } from "@/context/RecursoContext";
import { AuthProvider } from "@/context/AuthContext";
import DemoAviso from "@/components/DemoAviso";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Metadados da aplicação expostos ao Next.js. */
export const metadata: Metadata = {
  title: "Programação",
  description: "Dashboard de programação de produção",
};

/** Layout raiz: aplica fontes, contextos de autenticação e recurso, e monta a shell com Header + Sidebar. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body>
        <AuthProvider>
          <RecursoProvider>
            <div className="flex flex-col h-dvh">
              <Header />
              <div className="flex flex-row flex-1 min-h-0 overflow-hidden">
                <SidebarArea />
                <div className="flex-7 flex flex-col overflow-hidden">{children}</div>
              </div>
            </div>
            <DemoAviso />
          </RecursoProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
