import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QR code test app",
  description:
    "A collaborative digital mosaic of love. Scan, share, and be part of the heart.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="text-2xl font-bold p-6 text-center border-b border-gray-100">
          QR code test app
        </header>
        <main className="max-w-4xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
