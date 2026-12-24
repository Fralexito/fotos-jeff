import type { Metadata } from "next";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import "./empresa.css";

export const metadata: Metadata = {
  title: "FOTOS JEFFERSON",
  description: "Fotografía escolar en Nauta e Iquitos: promociones, graduaciones y carnets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
