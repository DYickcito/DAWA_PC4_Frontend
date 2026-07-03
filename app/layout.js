import "./globals.css";

export const metadata = {
  title: "Mesa de Ayuda | Sistema de Control de Incidencias",
  description: "Plataforma premium e intuitiva para el reporte, asignación y seguimiento de tickets de soporte técnico en tiempo real.",
  keywords: ["mesa de ayuda", "help desk", "soporte tecnico", "gestion de incidencias", "tickets de soporte"],
  authors: [{ name: "Help Desk System" }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
