import type { Metadata, Viewport } from "next";
import ViagensApp from "@/components/ViagensApp";

type Props = { searchParams: Promise<{ v?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { v } = await searchParams;
  return {
    title: "Viagens",
    description: "O que levar em cada viagem",
    referrer: "no-referrer",
    manifest: `/viagens/manifest.webmanifest${typeof v === "string" ? `?v=${encodeURIComponent(v)}` : ""}`,
    appleWebApp: { capable: true, title: "Viagens", statusBarStyle: "default" },
    icons: { icon: "/viagens-icon.svg", apple: "/viagens-icon-192.png" },
  };
}
export const viewport: Viewport = { themeColor: "#f7b900", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function ViagensPage() {
  return (
    <>
      <style>{"body{background:#fff !important;padding:0 !important}"}</style>
      <ViagensApp />
    </>
  );
}
