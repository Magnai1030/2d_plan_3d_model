import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: "Floor Plan → 3D",
  description: "Convert floor plan images to interactive 3D models",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("h-full dark", geist.variable)}>
      <body className="h-full bg-background text-foreground antialiased font-sans">
        <TooltipProvider delay={400}>
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
