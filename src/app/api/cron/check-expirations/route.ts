
import { NextRequest, NextResponse } from 'next/server';
import { initializeApp, cert, getApps, getApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { addDays, differenceInHours, isPast, parseISO } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import type { Orcamento, EmpresaData } from '@/lib/types';

export const dynamic = 'force-dynamic';

// Função para inicializar o Firebase Admin de forma segura
const initializeFirebaseAdmin = () => {
  // Se já existe uma instância, use-a
  if (getApps().length > 0) {
    return getApp();
  }
  // Se não, inicialize uma nova
  try {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_KEY não configurada.');
    }
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY as string);
    return initializeApp({
      credential: cert(serviceAccount),
    });
  } catch (error: any) {
    // Loga o erro, mas não quebra a aplicação se já existir
    if (!/already exists/.test(error.message)) {
      console.error('Firebase Admin initialization error', error.stack);
    }
    // Retorna a app existente em caso de erro de inicialização concorrente
    if (getApps().length > 0) {
      return getApp();
    }
    throw error;
  }
};


export async function GET(request: NextRequest) {
  // Protege o endpoint para ser chamado apenas pelo Cloud Scheduler
  const schedulerToken = request.headers.get('Authorization')?.split('Bearer ')[1];
  // Esta verificação pode ser mais robusta, por exemplo, validando um ID token
  if (!process.env.CRON_SECRET || schedulerToken !== process.env.CRON_SECRET) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  // A inicialização agora acontece DENTRO da função GET
  const app = initializeFirebaseAdmin();
  const db = getFirestore(app);
  const messaging = getMessaging(app);


  try {
    const HORA = 60 * 60 * 1000;
    const DIA = 24 * HORA;
    const now = new Date();
    const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const contadores = { venceEm3Dias: 0, prestesAVencer: 0, vencidos: 0, saldoAReceber: 0, expirados: 0, semToken: 0, falhas: 0 };
    const tokenCache = new Map<string, string | null>();
    const getToken = async (userId?: string) => {
      if (!userId) return null;
      if (!tokenCache.has(userId)) {
        const userDoc = await db.collection('users').doc(userId).get();
        tokenCache.set(userId, userDoc.exists ? (userDoc.data()?.fcmToken || null) : null);
      }
      return tokenCache.get(userId) ?? null;
    };
    // Envia e so marca como enviado se houver token e o envio der certo.
    const avisar = async (doc: any, orcamento: Orcamento, marcador: string, title: string, body: string) => {
      if ((orcamento as any)[marcador]) return false;
      const token = await getToken(orcamento.userId);
      if (!token) { contadores.semToken++; return false; }
      try {
        await messaging.send({
          token,
          notification: { title, body },
          data: { link: `/orcamentos/${doc.id}` },
          android: { notification: { channelId: 'orcamentos' } },
        });
      } catch (e) {
        console.error(`Falha ao enviar aviso ${marcador} do orcamento ${doc.id}:`, e);
        contadores.falhas++;
        return false;
      }
      await doc.ref.update({ [marcador]: true });
      return true;
    };
    const snapshot = await db.collection('orcamentos').where('status', 'in', ['Pendente', 'Vencido', 'Concluído']).get();
    for (const doc of snapshot.docs) {
      const orcamento = doc.data() as Orcamento;
      const numero = orcamento.numeroOrcamento || doc.id;
      const cliente = (orcamento as any).clienteNome || (orcamento as any).cliente?.nome || 'Cliente';
      const valor = fmt(Number(orcamento.totalVenda) || 0);
      if (orcamento.status === 'Concluído') {
        const saldo = (Number(orcamento.totalVenda) || 0) - (Number(orcamento.valorPago) || 0);
        const conclusao = orcamento.dataConclusao ? parseISO(orcamento.dataConclusao) : null;
        if (conclusao && !isNaN(conclusao.getTime()) && now.getTime() - conclusao.getTime() >= 3 * DIA && saldo > 0.009) {
          if (await avisar(doc, orcamento, 'notificacaoSaldoEnviada', 'Saldo a receber', `Orcamento #${numero} (${cliente}): saldo de ${fmt(saldo)} a receber.`)) contadores.saldoAReceber++;
        }
        continue;
      }
      const validadeDias = Number(orcamento.validadeDias);
      if (!validadeDias || !orcamento.dataCriacao) continue;
      const dataValidade = addDays(parseISO(orcamento.dataCriacao), validadeDias);
      if (isNaN(dataValidade.getTime())) continue;
      const diff = dataValidade.getTime() - now.getTime();
      if (orcamento.status === 'Pendente' && diff <= 0) {
        await doc.ref.update({ status: 'Vencido' });
        contadores.expirados++;
        orcamento.status = 'Vencido';
      }
      if (orcamento.status === 'Vencido') {
        // Avisa a transicao para Vencido (e tenta de novo por ate 7 dias se faltar token).
        if (diff <= 0 && diff >= -7 * DIA) {
          if (await avisar(doc, orcamento, 'notificacaoVencidoEnviada', 'Orçamento vencido', `O orçamento #${numero} (${cliente}), de ${valor}, venceu.`)) contadores.vencidos++;
        }
      } else if (diff > 48 * HORA && diff <= 72 * HORA) {
        if (await avisar(doc, orcamento, 'notificacaoVence3DiasEnviada', 'Orçamento vence em 3 dias', `O orçamento #${numero} (${cliente}), de ${valor}, vence em 3 dias.`)) contadores.venceEm3Dias++;
      } else if (diff > 0 && diff <= 24 * HORA) {
        if (await avisar(doc, orcamento, 'notificacaoVencimentoEnviada', 'Orçamento prestes a vencer!', `O orçamento #${numero} para ${cliente} vence em menos de 24 horas.`)) contadores.prestesAVencer++;
      }
    }
    return NextResponse.json({ success: true, ...contadores });
  } catch (error) {
    console.error('Erro ao verificar vencimentos:', error);
    return NextResponse.json({ success: false, message: 'Erro interno.' }, { status: 500 });
  }
}
