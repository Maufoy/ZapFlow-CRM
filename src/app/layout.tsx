
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/contexts/auth-context';
import { AppFooter } from '@/components/app/app-footer';
import { FirebaseClientProvider } from '@/firebase';
import { ClientOnly } from '@/components/client-only';

export const metadata: Metadata = {
  title: 'ZapFlow CRM',
  description: 'CRM de Mensagens para Empresas',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="font-body antialiased">
        <ClientOnly>
          <FirebaseClientProvider>
            <AuthProvider>
              {children}
              <AppFooter />
            </AuthProvider>
          </FirebaseClientProvider>
        </ClientOnly>
        <Toaster />
      </body>
    </html>
  );
}
