import "./globals.css";

export const metadata = {
  title: "DKM Paramadina Events — Pendaftaran & Dashboard",
  description: "Sistem pendaftaran dan dashboard kehadiran acara DKM Universitas Paramadina",
  icons: "/favicon.ico",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/icon_dkm.png" />
      </head>
      <body className="bg-slate-950 text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}

