import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.meuorcamento.app',
  appName: 'Meu Orçamento',
  webDir: 'out',
  server: {
    allowNavigation: ["meuorcamento.vercel.app"], url: 'https://meuorcamento.vercel.app',
    cleartext: false,
    androidScheme: 'https',
  },
  plugins: {
    FirebaseAuthentication: { skipNativeAuth: true, providers: ["google.com"] },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
    Contacts: {
      useLegacyIntent: false,
    },
  },
};

export default config;
