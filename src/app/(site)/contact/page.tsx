import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Write to Lothalt about your packing tables, your labels or your account." };
export default function Page() { return <main className="narrow"><h1>Write to us</h1><p>Tell us what you pack and how the codes are printed. If you have a question about one job, name the job, not the client&apos;s secrets.</p><ContactForm /></main>; }
