import { initializeApp, getApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { 
  getFirestore, 
  type Firestore
} from "firebase/firestore";
import { getMessaging, isSupported } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyDiKZq6bOkazeGAbh-bpjePrOeT5EhPX_0",
  authDomain: "gutters-budget-pro.firebaseapp.com",
  databaseURL: "https://gutters-budget-pro-default-rtdb.firebaseio.com",
  projectId: "gutters-budget-pro",
  storageBucket: "gutters-budget-pro.firebasestorage.app",
  messagingSenderId: "766057124102",
  appId: "1:766057124102:web:a9237decae5382d2980e87"
};

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

const auth: Auth = getAuth(app);
const db: Firestore = getFirestore(app);

let messaging: any = null;

if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app);
    }
  }).catch((err) => {
    console.error('Firebase Messaging não suportado:', err);
  });
}

export { app, auth, db, messaging };

