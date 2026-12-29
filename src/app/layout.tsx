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
import { APP_VERSION } from '@/lib/app-version';
import ApkInstalledNotice from '@/components/ApkInstalledNotice';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Meu orçamento',
  description: 'Gere orçamentos de serviços de forma rápida, precisa e profissional.',
  manifest: '/manifest.json?v=3',
  icons: { icon: '/ico_v3.png', apple: '/apple-touch-icon.png' },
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
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentYear = new Date().getFullYear();

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased`}>
        <UnifiedThemeProvider>
          <PermissionDialogProvider>
            <DirtyStateProvider>
              <TooltipProvider>
                <div className="flex flex-col min-h-screen">
                  <div className="flex-grow">{children}</div>
                  <footer className="border-t py-6 px-4 text-center text-sm text-muted-foreground print:hidden">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <a href="https://aplicativos-ton.vercel.app/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-medium hover:text-primary">
                          <ExternalLink className="h-4 w-4" />
                          Conheça meus aplicativos
                        </a>
                        <span>|</span>
                        <a href="https://wa.me/5535997797376?text=Ol%C3%A1!%20Preciso%20de%20suporte%20com%20o%20aplicativo%20Meu%20Or%C3%A7amento." target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-medium hover:text-primary">
                          <MessageCircle className="h-4 w-4" />
                          Suporte
                        </a>
                      </div>
                      <span>© {currentYear} Meu Orçamento • v{APP_VERSION}</span>
                    </div>
                  </footer>
                </div>
                <Toaster />
              </TooltipProvider>
            </DirtyStateProvider>
          </PermissionDialogProvider>
        </UnifiedThemeProvider>
        <FirebaseAuthHandler />
        <ApkUpdateBanner />
        <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pwaInstallPrompt=e;});" }} /><ApkInstalledNotice />
        <PwaRegistry />
      </body>
    </html>
  );
}
