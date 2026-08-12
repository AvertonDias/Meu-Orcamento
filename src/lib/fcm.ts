'use client';

import { getToken, getMessaging, isSupported } from 'firebase/messaging';
import { app, auth } from './firebase';
import { saveFcmToken } from '@/services/empresaService';

let isRequestingToken = false;

export const requestForToken = async () => {
  if (isRequestingToken) {
    return null;
  }
  isRequestingToken = true;

  try {
    const supported = await isSupported();
    if (!supported || !('serviceWorker' in navigator) || !('Notification' in window)) {
      isRequestingToken = false;
      return null;
    }
    
    const messaging = getMessaging(app);
    const vapidKey = process.env.NEXT_PUBLIC_FCM_VAPID_KEY || process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    
    if (!vapidKey) {
      isRequestingToken = false;
      return null;
    }

    const currentToken = await getToken(messaging, { vapidKey });
    
    if (currentToken) {
      const user = auth.currentUser;
      if (user) {
        await saveFcmToken(user.uid, currentToken);
      }
    } 
    isRequestingToken = false;
    return currentToken;
  } catch (err) {
    console.warn('Erro ao recuperar token FCM:', err);
    isRequestingToken = false;
    return null;
  }
};