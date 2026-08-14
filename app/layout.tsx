import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import { SafetyGate } from "@/components/SafetyGate";
import { SiteNav } from "@/components/SiteNav";
import { CallButton } from "@/components/CallButton";
import { Footer } from "@/components/Footer";
import { LangProvider } from "@/components/LangProvider";
import { getMeta } from "@/lib/knowledge";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const body = Geist({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MAC & Moore | Marine Air Conditioning & Refrigeration",
  description:
    "MAC & Moore — your one-stop marine air conditioning and refrigeration company serving South Florida. Plain-language troubleshooting, fault codes, and 24/7 service.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const meta = getMeta();

  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Apply saved theme + language before paint to avoid a flash */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('marineac_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}var l=localStorage.getItem('marineac_lang');if(l){document.documentElement.lang=l;}}catch(e){}})();",
          }}
        />
        <LangProvider>
          {/* Safety acknowledgement pop-up — shows on entry to the app */}
          <SafetyGate />
          <SiteNav
            business={meta.business}
            phone={meta.phone}
            phoneHref={meta.phoneHref}
          />
          <CallButton phone={meta.phone} phoneHref={meta.phoneHref} />
          {children}
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
