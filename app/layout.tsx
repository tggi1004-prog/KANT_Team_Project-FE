import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";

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

const siteMetadata = {
  title: "방한칸",
  description: "내 방 한 칸, 치수부터 예산까지",
};

export const metadata: Metadata = {
  ...siteMetadata,
  openGraph: {
    title: siteMetadata.title,
    description:
      "내 방 치수에 맞춰 가구와 생활용품을 배치해보는 자취 살림 쇼핑몰",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} ${gmarketSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
