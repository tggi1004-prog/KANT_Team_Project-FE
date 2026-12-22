import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
<<<<<<< HEAD
import Header from "@/components/layout/Header";
=======
import { CartProvider } from "@/components/cart/CartProvider";
>>>>>>> 76e4f3a01a58e689b2544389c2b82410aa966b1b

const pretendard = localFont({
  src: "../fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  display: "swap",
  weight: "45 920",
  adjustFontFallback: false,
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

const gmarketSans = localFont({
  src: "../fonts/GmarketSansTTFBold.ttf",
  variable: "--font-gmarket-sans",
  weight: "700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "자취 바구니",
  description: "예산 안에서 담는 자취방 꿀템 장바구니",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} ${gmarketSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Header />
        {children}
      </body>
    </html>
  );
}
