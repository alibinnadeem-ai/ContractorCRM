import "./globals.css";

export const metadata = {
  title: "Contractor CRM",
  description: "California contractor lead intelligence platform",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
