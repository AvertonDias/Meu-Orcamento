import { Capacitor } from "@capacitor/core";
import { GoogleAuthProvider, signInWithCredential, signInWithPopup, type Auth, type UserCredential } from "firebase/auth";

// APK: plugin nativo @capacitor-firebase/authentication (popup web nao funciona no WebView). Web: popup.
export async function signInWithGoogle(auth: Auth): Promise<UserCredential> {
  if (Capacitor.isNativePlatform()) {
    const { FirebaseAuthentication } = await import("@capacitor-firebase/authentication");
    const result = await FirebaseAuthentication.signInWithGoogle({ useCredentialManager: false } as any);
    const idToken = result.credential?.idToken;
    if (!idToken) throw new Error("Login Google nativo nao retornou idToken.");
    return signInWithCredential(auth, GoogleAuthProvider.credential(idToken, result.credential?.accessToken));
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}
