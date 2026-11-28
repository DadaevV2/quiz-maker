import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Конструктор викторин для учителей",
  description:
    "Создайте викторину за 1 минуту и поделитесь ссылкой с учениками",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
