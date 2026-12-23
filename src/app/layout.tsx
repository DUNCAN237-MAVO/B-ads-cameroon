import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import "./globals.css";

export const metadata: Metadata = {
  title: "B-ADS Cameroon | Every Business, Every Customer",
  description:
    "Create promotional videos and reach customers across Cameroon with B-ADS. Create, promote and connect in FCFA.",
  applicationName: "B-ADS Cameroon",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "B-ADS",
  },
  icons: {
    icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0b0a",
};

function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10">
      <div className="page-shell flex flex-col gap-5 py-8 text-sm text-[#a4a198] sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} B-ADS Cameroon. Built for local business.</p>
        <p>Every Business, Every Customer, One Platform.</p>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link
          rel="apple-touch-startup-image"
          href="/splash-1290x2796.png"
          media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)"
        />
      </head>
      <body>
        <Navbar />
        <main className="min-h-[65vh]">{children}</main>
        <Footer />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
