import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Manager – Project Intelligence",
  description: "AI-powered engineering project oversight platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Sidebar />
        {/* On mobile the sidebar is hidden; on md+ it's fixed at w-60 */}
        <main className="min-h-screen bg-background md:ml-60">
          {children}
        </main>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "hsl(222 47% 10%)",
              color: "hsl(210 40% 95%)",
              border: "1px solid hsl(217 33% 18%)",
            },
          }}
        />
      </body>
    </html>
  );
}
