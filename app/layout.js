import "./globals.css";
import { Metal_Mania } from "next/font/google";

const font = Metal_Mania({ subsets: ["latin"], weight: "400", display: "swap", variable: "--f" });

export const metadata = {
  title: "kirim file",
  description: "upload file sampai 5 mb, dapat link langsung yang permanen",
};
export const viewport = { themeColor: "#f6f1e7" };

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
