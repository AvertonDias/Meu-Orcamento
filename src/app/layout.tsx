import '@/lib/firebase';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { UnifiedThemeProvider } from '@/contexts/unified-theme-provider';
import PwaRegistry from './pwa-registry';
import { PermissionDialogProvider } from '@/hooks/use-permission-dialog';
import FirebaseAuthHandler from '@/components/firebase-auth-handler';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DirtyStateProvider } from '@/contexts/dirty-state-context';
import { ApkUpdateBanner } from '@/components/apk-update-banner';
import { APP_VERSION } from '@/lib/app-version'; import ApkInstalledNotice from '@/components/ApkInstalledNotice';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Meu orçamento',
  description: 'Gere orçamentos de serviços de forma rápida, precisa e profissional.',
  manifest: '/manifest.json',
  icons: { icon: '/ico_v2.jpg', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Meu orçamento' },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  themeColor: '#64B5F6',
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const currentYear = new Date().getFullYear();
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Meu orçamento" />
        <meta name="application-name" content="Meu orçamento" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/ico_v2.jpg" />
        <link rel="apple-touch-icon" href="/ico_v2.jpg" />
      </head>
      <body className={`${inter.variable} font-body antialiased min-h-screen flex flex-col`}>
        <UnifiedThemeProvider>
          <DirtyStateProvider>
            <TooltipProvider>
              <PermissionDialogProvider>
                <PwaRegistry /><SentryInit />
                <FirebaseAuthHandler />
                <main className="flex-grow">{children}</main>
                <footer className="w-full py-2 px-4 text-center text-xs text-muted-foreground bg-background/80 backdrop-blur-sm border-t">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-x-4 gap-y-1">
                    <span>© {currentYear} Ton Apps - Todos os direitos reservados.</span>
                    <span>Versão {APP_VERSION}</span>
                    <a href="https://aplicativos-ton.vercel.app/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-primary transition-colors">
                      Conheça outros aplicativos <ExternalLink className="h-3 w-3" />
                    </a>
                    <a href="https://wa.me/5535997797376?text=Ol%C3%A1!%20Preciso%20de%20suporte%20com%20o%20aplicativo%20Meu%20Or%C3%A7amento." target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-primary transition-colors">
                      <MessageCircle className="h-3 w-3" /> Suporte
                    </a>
                  </div>
                </footer>
                <ApkUpdateBanner /><ApkInstalledNotice />
                <Toaster />
              </PermissionDialogProvider>
            </TooltipProvider>
          </DirtyStateProvider>
        </UnifiedThemeProvider>
      </body>
    </html>
  );
}
import { SentryInit } from '@/components/sentry-init';

