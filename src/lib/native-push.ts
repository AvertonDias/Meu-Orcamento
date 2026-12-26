import { Capacitor } from "@capacitor/core";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export const PUSH_CHANNEL_ID = "orcamentos";

// Push nativo FCM no APK: POST_NOTIFICATIONS, canal, registro e token
// em empresas/{uid}.fcmToken (campo usado pelo cron de notificacoes).
export async function registerNativePush(uid?: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  uid = uid || auth.currentUser?.uid;
  if (!uid) return false;
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let perm = await PushNotifications.checkPermissions();
  if (perm.receive !== "granted") perm = await PushNotifications.requestPermissions();
  if (perm.receive !== "granted") return false;
  await PushNotifications.createChannel({ id: PUSH_CHANNEL_ID, name: "Orcamentos e vencimentos", description: "Alertas de orcamentos e vencimentos", importance: 5, visibility: 1, vibration: true }).catch(() => undefined);
  return new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (v: boolean) => { if (!done) { done = true; resolve(v); } };
    PushNotifications.addListener("registration", async (token) => {
      try { await setDoc(doc(db, "empresas", uid), { fcmToken: token.value, fcmTokenUpdatedAt: new Date().toISOString(), fcmPlatform: "android" }, { merge: true }); finish(true); }
      catch (e) { console.error("Erro ao salvar token FCM nativo", e); finish(false); }
    });
    PushNotifications.addListener("registrationError", (err) => { console.error("Erro registro push", err); finish(false); });
    PushNotifications.register().catch((e) => { console.error(e); finish(false); });
    setTimeout(() => finish(false), 15000);
  });
}

export async function setupNativePushListeners(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const { PushNotifications } = await import("@capacitor/push-notifications");
  await PushNotifications.addListener("pushNotificationReceived", (n) => console.log("Push recebido", n.title, n.body));
  await PushNotifications.addListener("pushNotificationActionPerformed", (a) => { const url = (a.notification.data as any)?.url; if (typeof url === "string" && url) window.location.href = url; });
}
