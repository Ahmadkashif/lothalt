import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { env } from "@/server/env";
import "./style.css";
export const metadata: Metadata = { metadataBase: new URL(env.appUrl), title: { default: "Lothalt: stop the wrong label at the packing table", template: "%s | Lothalt" }, description: "For contract packers who pack by hand. A tablet over the table checks each box for this job's label, barcode, lot code and date, and says stop when one is wrong.", openGraph: { type: "website", siteName: "Lothalt", images: [{ url: "/share.png", width: 1200, height: 630, alt: "A box with one wrong character in its lot code, and a tablet that says stop" }] }, twitter: { card: "summary_large_image" } };
export const viewport: Viewport = { themeColor: "#2a1568" };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en"><head><link rel="preload" as="font" type="font/woff2" crossOrigin="" href="/fonts/archivo.woff2" /></head><body>{children}</body></html>; }
