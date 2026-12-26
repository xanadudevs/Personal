import type { Metadata, Viewport } from "next";
import CasaApp from "@/components/casa/CasaApp";
import "./casa.css";

export const metadata: Metadata = {
  title: "Casa",
  description: "O painel da casa",
  manifest: "/casa/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Casa", statusBarStyle: "default" },
  icons: { icon: "/casa-icon.svg", apple: "/casa-icon-192.png" },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e4eae6" },
    { media: "(prefers-color-scheme: dark)", color: "#101714" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function CasaPage() {
  return <CasaApp />;
}
