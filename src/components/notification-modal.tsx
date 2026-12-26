'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { BellRing, CheckCircle2, Clock, ShieldCheck, Sparkles, AlertTriangle } from 'lucide-react';
import { registerNativePush, setupNativePushListeners } from '@/lib/native-push';
import { requestForToken } from '@/lib/fcm';
import { useToast } from '@/hooks/use-toast';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export function NotificationModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Verifica se já perguntou na sessão atual
    const dismissedThisSession = sessionStorage.getItem('notif_modal_dismissed');
    if (dismissedThisSession) return;

    // Aguarda montagem da página
    const timer = setTimeout(async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          const perm = await LocalNotifications.checkPermissions();
          if (perm.display !== 'granted') { setIsOpen(true); } else { await setupNativePushListeners(); await registerNativePush(); }
        } catch (e) {
          console.error('Erro ao verificar permissão de notificação Capacitor:', e);
        }
      } else if ('Notification' in window) {
        if (Notification.permission === 'default') {
          setIsOpen(true);
        }
      }
    }, 1500); // Exibe 1.5s após abrir o app para não atropelar o carregamento inicial

    return () => clearTimeout(timer);
  }, []);

  const handleEnableNotifications = async () => {
    setLoading(true);
    try {
      if (Capacitor.isNativePlatform()) {
        const res = await LocalNotifications.requestPermissions();
        if (res.display === 'granted') await registerNativePush();
        if (res.display === 'granted') {
          toast({
            title: 'Notificações Ativadas! 🔔',
            description: 'Você receberá alertas sobre orçamentos vencidos e cobranças.',
          });
        }
      } else if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          // Solicita o token FCM
          await requestForToken();
          toast({
            title: 'Notificações Ativadas! 🔔',
            description: 'Você receberá alertas importantes sobre seus orçamentos e vendas.',
          });
        } else if (permission === 'denied') {
          toast({
            title: 'Permissão Negada',
            description: 'Você pode ativar as notificações nas configurações do seu navegador.',
            variant: 'destructive',
          });
        }
      }
    } catch (error) {
      console.error('Erro ao solicitar permissões de notificação:', error);
    } finally {
      setLoading(false);
      setIsOpen(false);
      sessionStorage.setItem('notif_modal_dismissed', 'true');
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem('notif_modal_dismissed', 'true');
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleDismiss()}>
      <DialogContent className="sm:max-w-[480px] border-amber-200 dark:border-amber-900 shadow-xl overflow-hidden p-0">
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 p-6 text-white text-center relative">
          <div className="mx-auto w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mb-3 border border-white/30 shadow-inner">
            <BellRing className="w-8 h-8 text-white animate-bounce" />
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-1">
            Não perca nenhum orçamento! 🔔
          </DialogTitle>
          <DialogDescription className="text-amber-100 text-xs sm:text-sm">
            Ative as notificações para ser avisado automaticamente sobre prazos e cobranças.
          </DialogDescription>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-foreground">Aviso de Orçamentos Vencidos</h4>
                <p className="text-xs text-muted-foreground">
                  Seja notificado no momento exato em que uma proposta expirar para renová-la ou contatar o cliente.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-foreground">Alertas de Follow-up</h4>
                <p className="text-xs text-muted-foreground">
                  Lembretes automáticos para acompanhar propostas pendentes enviadas há mais de 3 dias.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-foreground">Recebimentos e Vendas</h4>
                <p className="text-xs text-muted-foreground">
                  Confirmações de pagamento e alertas de estoque baixo diretamente no seu dispositivo.
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-2 sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={handleDismiss}
            className="w-full sm:w-auto text-muted-foreground text-xs sm:text-sm order-2 sm:order-1"
          >
            Lembrar mais tarde
          </Button>
          <Button
            type="button"
            onClick={handleEnableNotifications}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold gap-2 shadow-md order-1 sm:order-2"
          >
            {loading ? (
              'Ativando...'
            ) : (
              <>
                <BellRing className="w-4 h-4" />
                Ativar Notificações
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
