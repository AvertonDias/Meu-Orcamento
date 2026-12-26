"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { APP_VERSION, APK_DOWNLOAD_URL } from "@/lib/app-version";

function isOlder(installed: string, latest: string) {
  const a = installed.split(".").map(Number);
  const b = latest.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) < (b[i] || 0)) return true;
    if ((a[i] || 0) > (b[i] || 0)) return false;
  }
  return false;
}

export function ApkUpdateBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    App.getInfo()
      .then((info) => setShow(isOlder(info.version, APP_VERSION)))
      .catch(() => setShow(false));
  }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-50 rounded-xl border bg-background p-4 shadow-lg">
      <p className="text-sm">
        Atualize o aplicativo para a versão {APP_VERSION} para continuar
        recebendo melhorias e correções.
      </p>
      <a
        className="mt-2 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        href={APK_DOWNLOAD_URL}
      >
        Baixar atualização
      </a>
    </div>
  );
}
