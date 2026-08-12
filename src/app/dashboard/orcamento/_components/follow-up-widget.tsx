'use client';

import React, { useState } from 'react';
import type { Orcamento, EmpresaData } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BellRing, 
  MessageCircle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  PhoneCall
} from 'lucide-react';
import { differenceInDays, parseISO, format } from 'date-fns';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface FollowUpWidgetProps {
  budgets: Orcamento[];
  empresa: EmpresaData | null;
  onUpdateStatus: (
    budgetId: string,
    status: 'Pendente' | 'Aceito' | 'Recusado' | 'Concluído' | 'Pago'
  ) => Promise<void>;
}

export function FollowUpWidget({ budgets, empresa, onUpdateStatus }: FollowUpWidgetProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const { toast } = useToast();

  // Filtra orçamentos pendentes com 3 ou mais dias de criação
  const now = new Date();
  const pendingBudgetsForFollowUp = budgets
    .filter(o => o.status === 'Pendente')
    .map(o => {
      const createdDate = parseISO(o.dataCriacao);
      const daysPending = differenceInDays(now, createdDate);
      return {
        ...o,
        daysPending: Math.max(0, daysPending),
      };
    })
    .filter(o => o.daysPending >= 3)
    .sort((a, b) => b.daysPending - a.daysPending);

  if (pendingBudgetsForFollowUp.length === 0) {
    return null;
  }

  const handleSendFollowUpWhatsApp = (orcamento: Orcamento & { daysPending: number }) => {
    const phones = orcamento.cliente.telefones?.filter(t => t.numero) ?? [];

    if (phones.length === 0) {
      toast({
        title: 'Cliente sem telefone cadastrado',
        description: 'Cadastre um número de telefone para enviar mensagem via WhatsApp.',
        variant: 'destructive',
      });
      return;
    }

    const phone = phones.find(p => p.principal)?.numero ?? phones[0].numero;
    const cleanPhone = `55${phone.replace(/\D/g, '')}`;

    const defaultMsg = 
      `Olá {Nome do Cliente}!\n\nPassando para saber se teve a chance de analisar a proposta de orçamento Nº {Nº do Orçamento} no valor de {Valor Total}.\n\nFico à total disposição para tirar dúvidas ou ajustar as condições conforme suas necessidades!\n\n{Nome da Empresa}`;

    let text = defaultMsg;
    text = text.replace(/{Nome do Cliente}/g, orcamento.cliente.nome);
    text = text.replace(/{Nº do Orçamento}/g, orcamento.numeroOrcamento);
    text = text.replace(/{Valor Total}/g, formatCurrency(orcamento.totalVenda));
    text = text.replace(/{Nome da Empresa}/g, empresa?.nome || 'Nossa Empresa');

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <Card className="border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 shadow-sm overflow-hidden">
      <CardHeader className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500 text-white shadow-xs shrink-0 relative">
            <BellRing className="h-5 w-5 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
              {pendingBudgetsForFollowUp.length}
            </span>
          </div>
          <div>
            <CardTitle className="text-base sm:text-lg flex items-center gap-2 text-amber-950 dark:text-amber-100 font-bold">
              Alertas de Follow-up (Acompanhamento de Vendas)
            </CardTitle>
            <CardDescription className="text-xs text-amber-800/80 dark:text-amber-300/80">
              {pendingBudgetsForFollowUp.length === 1
                ? 'Existe 1 orçamento pendente há mais de 3 dias aguardando retorno.'
                : `Existem ${pendingBudgetsForFollowUp.length} orçamentos pendentes há mais de 3 dias aguardando retorno.`}
            </CardDescription>
          </div>
        </div>

        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-amber-900 dark:text-amber-200">
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </CardHeader>

      {isExpanded && (
        <CardContent className="p-4 sm:p-5 pt-0 space-y-3">
          <div className="grid gap-2.5 max-h-[360px] overflow-y-auto pr-1">
            {pendingBudgetsForFollowUp.map(o => (
              <div
                key={o.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-white/90 dark:bg-zinc-900/90 shadow-2xs gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm truncate">{o.cliente.nome}</span>
                    <Badge variant="outline" className="text-[10px] h-5 border-amber-300 text-amber-900 dark:text-amber-300">
                      Nº {o.numeroOrcamento}
                    </Badge>
                    <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] h-5 gap-1">
                      <Clock className="h-3 w-3" />
                      Aguardando há {o.daysPending} dias
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span>Valor: <strong className="text-foreground">{formatCurrency(o.totalVenda)}</strong></span>
                    <span>•</span>
                    <span>Enviado em: {format(parseISO(o.dataCriacao), 'dd/MM/yyyy')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap justify-end">
                  <Button
                    size="sm"
                    onClick={() => handleSendFollowUpWhatsApp(o)}
                    className="h-8 text-xs bg-green-600 hover:bg-green-700 text-white gap-1.5 shadow-2xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Cobrar Resposta
                  </Button>

                  <div className="flex items-center gap-1 border-l pl-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onUpdateStatus(o.id, 'Aceito')}
                      title="Marcar como Aceito"
                      className="h-8 text-xs text-green-600 border-green-200 hover:bg-green-50 dark:hover:bg-green-950/40"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Aceito
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onUpdateStatus(o.id, 'Recusado')}
                      title="Marcar como Recusado"
                      className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Recusado
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
