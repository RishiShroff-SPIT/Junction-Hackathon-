import type { Metadata } from "next";
import "./globals.css";
import { PartRelayProvider } from "@/components/providers/partrelay-provider";

export const metadata: Metadata = {
  title: "PartRelay — Local Spare Parts Network",
  description:
    "Find critical industrial spare parts in minutes from nearby factories, dealers, and repair shops across MIDC and MIHAN.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <PartRelayProvider>{children}</PartRelayProvider>
      </body>
    </html>
  );
}
