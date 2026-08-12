'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/dexie';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { formatCurrency } from '@/lib/utils';
import type { Orcamento } from '@/lib/types';
import { updateOrcamentoStatus } from '@/services/orcamentosService';
import { useToast } from '@/hooks/use-toast';
import { StatusUpdateDialog } from '@/app/dashboard/orcamento/_components/status-update-dialog';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Banknote, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  Loader2,
  BarChart3,
  Lightbulb,
  ShieldCheck,
  PiggyBank,
  Zap,
  CalendarDays,
  Percent,
  Target,
  DollarSign,
  Search,
  ArrowRight,
  Receipt,
  Filter,
  AlertCircle
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Bar, 
  BarChart, 
  CartesianGrid, 
  XAxis, 
  YAxis,
  ResponsiveContainer,
} from 'recharts';
import { 
  ChartConfig, 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent
} from "@/components/ui/chart";
import { 
  subMonths, 
  format as formatDate, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval, 
  parseISO,
  eachDayOfInterval,
  startOfDay,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ChartDataItem {
  label: string;
  recebido: number;
  aReceber: number;
  timestamp: Date;
}

const chartConfig = {
  recebido: {
    label: "Recebido",
    color: "#22c55e",
  },
  aReceber: {
    label: "A Receber",
    color: "#f59e0b",
  },
} satisfies ChartConfig;

export default function FinanceiroPage() {
  const [user, loadingAuth] = useAuthState(auth);
  const [mounted, setMounted] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllPending, setShowAllPending] = useState(false);
  
  // Estado para o modal de dar baixa em pagamento
  const [paymentBudget, setPaymentBudget] = useState<Orcamento | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  const orcamentosRaw = useLiveQuery(
    () => (user ? db.orcamentos.where('userId').equals(user.uid).toArray() : []),
    [user]
  );

  // Todos os orçamentos (incluindo recusados para KPI de conversão)
  const todosOrcamentos = useMemo(() => {
    if (!orcamentosRaw) return [];
    return orcamentosRaw.map(o => o.data);
  }, [orcamentosRaw]);

  // Apenas ativos/válidos (exclui recusados para métricas financeiras)
  const orcamentosBase = useMemo(() => {
    return todosOrcamentos.filter(o => o.status !== 'Recusado');
  }, [todosOrcamentos]);

  // Opções do seletor (Últimos 12 meses)
  const periodOptions = useMemo(() => {
    if (!mounted) return [];
    
    const options = [{ label: 'Todo o Período', value: 'all' }];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = subMonths(now, i);
      options.push({
        label: formatDate(d, 'MMMM yyyy', { locale: ptBR }),
        value: formatDate(d, 'yyyy-MM')
      });
    }
    return options;
  }, [mounted]);

  // Datas para atalhos rápidos
  const currentMonthValue = useMemo(() => formatDate(new Date(), 'yyyy-MM'), []);
  const lastMonthValue = useMemo(() => formatDate(subMonths(new Date(), 1), 'yyyy-MM'), []);

  // Filtragem de orçamentos por período para os CARDS
  const orcamentosFiltradosPeriodo = useMemo(() => {
    if (selectedPeriod === 'all') return orcamentosBase;
    return orcamentosBase.filter(o => o.dataCriacao.startsWith(selectedPeriod));
  }, [orcamentosBase, selectedPeriod]);

  // Cálculos financeiros totais (Respeita o período selecionado)
  const totais = useMemo(() => {
    return orcamentosFiltradosPeriodo.reduce(
      (acc, orc) => {
        const total = orc.totalVenda || 0;
        const pago = orc.valorPago || 0;
        const saldo = total - pago;

        acc.recebido += pago;
        acc.aReceber += Math.max(0, saldo);
        acc.totalGeral += total;
        
        return acc;
      },
      { recebido: 0, aReceber: 0, totalGeral: 0 }
    );
  }, [orcamentosFiltradosPeriodo]);

  // Taxa de quitação (% quitado)
  const taxaQuitacao = useMemo(() => {
    if (totais.totalGeral <= 0) return 0;
    return Math.min(100, Math.round((totais.recebido / totais.totalGeral) * 100));
  }, [totais]);

  // KPIs de Desempenho (Taxa de conversão, Ticket Médio, Aprovados)
  const kpis = useMemo(() => {
    const criadosNoPeriodo = selectedPeriod === 'all' 
      ? todosOrcamentos 
      : todosOrcamentos.filter(o => o.dataCriacao.startsWith(selectedPeriod));
    
    const totalCriados = criadosNoPeriodo.length;
    const aprovados = criadosNoPeriodo.filter(o => ['Aceito', 'Concluído', 'Pago'].includes(o.status));
    const qtdAprovados = aprovados.length;
    
    const taxaConversao = totalCriados > 0 ? Math.round((qtdAprovados / totalCriados) * 100) : 0;
    const somaValorAprovados = aprovados.reduce((acc, o) => acc + (o.totalVenda || 0), 0);
    const ticketMedio = qtdAprovados > 0 ? somaValorAprovados / qtdAprovados : 0;

    return {
      totalCriados,
      qtdAprovados,
      taxaConversao,
      ticketMedio
    };
  }, [todosOrcamentos, selectedPeriod]);

  // Lista de Orçamentos com Saldo a Receber (A Receber)
  const orcamentosAReceber = useMemo(() => {
    return orcamentosBase
      .filter(o => {
        const saldo = (o.totalVenda || 0) - (o.valorPago || 0);
        if (saldo <= 0.01) return false;

        // Se a opção "Mostrar todos os pendentes" estiver ativa, ignora filtro de mês
        if (!showAllPending && selectedPeriod !== 'all') {
          if (!o.dataCriacao.startsWith(selectedPeriod)) return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const nomeCliente = (o.cliente?.nome || '').toLowerCase();
          const num = String(o.numeroOrcamento || '').toLowerCase();
          return nomeCliente.includes(q) || num.includes(q);
        }

        return true;
      })
      .map(o => ({
        ...o,
        saldoPendente: Math.max(0, (o.totalVenda || 0) - (o.valorPago || 0))
      }))
      .sort((a, b) => b.saldoPendente - a.saldoPendente);
  }, [orcamentosBase, selectedPeriod, showAllPending, searchQuery]);

  // Dados para o gráfico (Evolução 12 meses OU Dias do mês)
  const chartData = useMemo(() => {
    if (!mounted) return [];
    
    if (selectedPeriod === 'all') {
      const months: ChartDataItem[] = [];
      const now = new Date();
      
      for (let i = 11; i >= 0; i--) {
        const d = subMonths(now, i);
        months.push({
          label: formatDate(d, 'MMM/yy', { locale: ptBR }),
          recebido: 0,
          aReceber: 0,
          timestamp: startOfMonth(d)
        });
      }

      orcamentosBase.forEach(orc => {
        const dataOrc = parseISO(orc.dataCriacao);
        const total = orc.totalVenda || 0;
        const pago = orc.valorPago || 0;
        const saldo = Math.max(0, total - pago);

        const monthIndex = months.findIndex(m => 
          isWithinInterval(dataOrc, { 
            start: m.timestamp, 
            end: endOfMonth(m.timestamp) 
          })
        );

        if (monthIndex !== -1) {
          months[monthIndex].recebido += pago;
          months[monthIndex].aReceber += saldo;
        }
      });
      return months;
    } else {
      // Evolução DIÁRIA do mês selecionado
      const [year, month] = selectedPeriod.split('-').map(Number);
      const start = startOfMonth(new Date(year, month - 1));
      const end = endOfMonth(start);
      const days = eachDayOfInterval({ start, end });
      
      const data: ChartDataItem[] = days.map(d => ({
        label: formatDate(d, 'dd'),
        recebido: 0,
        aReceber: 0,
        timestamp: startOfDay(d)
      }));

      orcamentosBase.forEach(orc => {
        const dataOrc = parseISO(orc.dataCriacao);
        if (formatDate(dataOrc, 'yyyy-MM') === selectedPeriod) {
           const dayIndex = dataOrc.getDate() - 1;
           if (data[dayIndex]) {
              data[dayIndex].recebido += orc.valorPago || 0;
              data[dayIndex].aReceber += Math.max(0, (orc.totalVenda || 0) - (orc.valorPago || 0));
           }
        }
      });
      return data;
    }
  }, [orcamentosBase, mounted, selectedPeriod]);

  // Handler para dar baixa em pagamento diretamente na tela de Financeiro
  const handleOpenPaymentModal = (budget: Orcamento) => {
    setPaymentBudget(budget);
    setIsPaymentDialogOpen(true);
  };

  const handleSavePaymentStatus = async (
    budgetId: string,
    status: 'Aceito' | 'Recusado' | 'Concluído' | 'Pago',
    date: Date,
    valorPagoAdicional?: number
  ) => {
    if (!paymentBudget) return;

    if (status === 'Pago' && valorPagoAdicional !== undefined) {
      const novoValorPagoTotal = (paymentBudget.valorPago || 0) + valorPagoAdicional;
      const foiTotalmentePago = novoValorPagoTotal >= paymentBudget.totalVenda;
      const finalStatus = foiTotalmentePago ? 'Pago' : paymentBudget.status;

      const payload = {
        valorPago: Math.min(novoValorPagoTotal, paymentBudget.totalVenda),
        dataPagamento: date.toISOString(),
      };

      await updateOrcamentoStatus(budgetId, finalStatus, payload);
      toast({
        title: `Pagamento de ${formatCurrency(valorPagoAdicional)} registrado!`,
        description: foiTotalmentePago 
          ? 'Orçamento totalmente quitado com sucesso.' 
          : `Saldo restante: ${formatCurrency(paymentBudget.totalVenda - novoValorPagoTotal)}`,
      });
    }
  };

  if (!mounted || loadingAuth) {
    return (
      <div className="container mx-auto p-6 flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const selectedPeriodLabel = periodOptions.find(o => o.value === selectedPeriod)?.label;

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* CABEÇALHO E FILTROS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Banknote className="text-primary h-6 w-6" />
            Financeiro
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm">
            Controle de entradas, saldos a receber, taxa de quitação e desempenho financeiro.
          </p>
        </div>

        {/* ATALHOS RÁPIDOS E SELETOR DE PERÍODO */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border text-xs w-full sm:w-auto justify-between sm:justify-start">
            <Button
              variant={selectedPeriod === 'all' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedPeriod('all')}
              className="h-7 text-xs px-2.5 rounded-md"
            >
              Todo o Período
            </Button>
            <Button
              variant={selectedPeriod === currentMonthValue ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedPeriod(currentMonthValue)}
              className="h-7 text-xs px-2.5 rounded-md"
            >
              Este Mês
            </Button>
            <Button
              variant={selectedPeriod === lastMonthValue ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedPeriod(lastMonthValue)}
              className="h-7 text-xs px-2.5 rounded-md"
            >
              Mês Passado
            </Button>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <CalendarDays className="text-muted-foreground h-4 w-4 hidden sm:block" />
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-full sm:w-[170px] h-8 text-xs">
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                {periodOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="capitalize text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* CARDS DE RESUMO */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="border-l-4 border-l-green-500 shadow-sm">
          <CardHeader className="p-3 sm:p-4 pb-1 sm:pb-2">
            <CardDescription className="flex items-center gap-1 uppercase font-bold text-[10px] tracking-wider">
              <CheckCircle2 className="h-3 w-3 text-green-500" /> Total Recebido
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl text-green-600 truncate">
              {formatCurrency(totais.recebido)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <p className="text-[10px] text-muted-foreground">
              {selectedPeriod === 'all' ? 'Dinheiro já em conta' : `Entradas em ${selectedPeriodLabel}`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500 shadow-sm">
          <CardHeader className="p-3 sm:p-4 pb-1 sm:pb-2">
            <CardDescription className="flex items-center gap-1 uppercase font-bold text-[10px] tracking-wider">
              <Clock className="h-3 w-3 text-amber-500" /> A Receber
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl text-amber-600 truncate">
              {formatCurrency(totais.aReceber)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <p className="text-[10px] text-muted-foreground">Saldos pendentes no período</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-primary shadow-sm">
          <CardHeader className="p-3 sm:p-4 pb-1 sm:pb-2">
            <CardDescription className="flex items-center gap-1 uppercase font-bold text-[10px] tracking-wider">
              <TrendingUp className="h-3 w-3 text-primary" /> Projeção Total
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl text-primary truncate">
              {formatCurrency(totais.totalGeral)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <p className="text-[10px] text-muted-foreground">Faturamento bruto contratado</p>
          </CardContent>
        </Card>
      </div>

      {/* MÉTRICA DE TAXA DE QUITAÇÃO COM BARRA DE PROGRESSO */}
      <Card className="shadow-sm border">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-green-100 dark:bg-green-950/40 text-green-600">
                <Receipt className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Taxa de Quitação do Período</h3>
                <p className="text-xs text-muted-foreground">
                  Porcentagem do faturamento contratado que já foi efetivamente pago.
                </p>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5 self-end sm:self-auto">
              <span className="text-2xl font-black text-green-600">{taxaQuitacao}%</span>
              <span className="text-xs text-muted-foreground font-medium">recebido</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Progress value={taxaQuitacao} className="h-3 bg-amber-100 dark:bg-amber-950/30" />
            <div className="flex justify-between items-center text-[11px] text-muted-foreground font-medium pt-0.5">
              <span className="text-green-600 font-semibold flex items-center gap-1">
                ● Recebido: {formatCurrency(totais.recebido)} ({taxaQuitacao}%)
              </span>
              <span className="text-amber-600 font-semibold flex items-center gap-1">
                ● A Receber: {formatCurrency(totais.aReceber)} ({100 - taxaQuitacao}%)
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIS DE DESEMPENHO DO NEGÓCIO */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="shadow-sm">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 shrink-0">
              <DollarSign className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground truncate">Ticket Médio</p>
              <p className="text-base sm:text-lg font-bold text-foreground truncate">
                {formatCurrency(kpis.ticketMedio)}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">Por serviço aprovado</p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 shrink-0">
              <Percent className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground truncate">Taxa de Conversão</p>
              <p className="text-base sm:text-lg font-bold text-purple-600 truncate">
                {kpis.taxaConversao}%
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {kpis.qtdAprovados} de {kpis.totalCriados} orçamentos
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 shrink-0">
              <Target className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground truncate">Aprovados/Concluídos</p>
              <p className="text-base sm:text-lg font-bold text-emerald-600 truncate">
                {kpis.qtdAprovados}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">Contratos fechados</p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground truncate">Com Saldo Pendente</p>
              <p className="text-base sm:text-lg font-bold text-amber-600 truncate">
                {orcamentosAReceber.length}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">Clientes a cobrar</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* LISTA DETALHADA DE ORÇAMENTOS A RECEBER */}
      <Card className="shadow-sm border">
        <CardHeader className="p-4 sm:p-6 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-500" />
                Orçamentos A Receber / Saldos Pendentes
              </CardTitle>
              <CardDescription className="text-xs">
                Lista de clientes com pagamentos pendentes ou parciais para acompanhamento e baixa de caixa.
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllPending(!showAllPending)}
              className="text-xs h-8 w-full sm:w-auto"
            >
              <Filter className="h-3.5 w-3.5 mr-1.5" />
              {showAllPending ? 'Filtrado por período' : 'Mostrar todos os pendentes'}
            </Button>
          </div>

          <div className="mt-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar cliente ou número do orçamento..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 pt-0">
          {orcamentosAReceber.length === 0 ? (
            <div className="text-center py-8 border border-dashed rounded-lg bg-muted/20">
              <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2 opacity-80" />
              <p className="text-sm font-semibold">Nenhum saldo pendente encontrado!</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                {showAllPending 
                  ? 'Todos os seus orçamentos ativos foram totalmente quitados.' 
                  : 'Nenhum saldo a receber registrado para o período selecionado.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orcamentosAReceber.map(o => {
                const total = o.totalVenda || 0;
                const pago = o.valorPago || 0;
                const saldo = o.saldoPendente;
                const pctPago = total > 0 ? Math.round((pago / total) * 100) : 0;

                return (
                  <div
                    key={o.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-lg border bg-card hover:bg-muted/30 transition-colors gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm truncate">
                          {o.cliente?.nome || 'Cliente sem nome'}
                        </span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
                          Nº {o.numeroOrcamento}
                        </Badge>
                        <Badge 
                          variant={o.status === 'Concluído' ? 'default' : 'secondary'}
                          className="text-[10px] px-1.5 py-0 h-5"
                        >
                          {o.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span>Total: <strong className="text-foreground">{formatCurrency(total)}</strong></span>
                        <span>•</span>
                        <span>Pago: <span className="text-green-600 font-medium">{formatCurrency(pago)} ({pctPago}%)</span></span>
                        <span>•</span>
                        <span>Criado em: {formatDate(parseISO(o.dataCriacao), 'dd/MM/yyyy')}</span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 gap-2 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                          Falta Receber
                        </span>
                        <span className="text-base font-bold text-amber-600">
                          {formatCurrency(saldo)}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => handleOpenPaymentModal(o)}
                        className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shadow-xs"
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        Dar Baixa
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* GRÁFICO DE EVOLUÇÃO */}
      <Card className="shadow-sm overflow-hidden">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 p-1.5 rounded-md">
                <BarChart3 className="text-primary h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg">
                  {selectedPeriod === 'all' ? 'Evolução dos Últimos 12 Meses' : `Evolução Diária - ${selectedPeriodLabel}`}
                </CardTitle>
                <CardDescription className="text-xs">
                  {selectedPeriod === 'all' 
                    ? 'Recebimentos e saldos pendentes por mês.' 
                    : 'Acompanhamento diário das vendas e recebimentos do mês.'}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-1 sm:p-6 pt-0">
          <div className="h-[280px] sm:h-[350px] w-full pt-4">
            <ChartContainer config={chartConfig} className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.2} />
                  <XAxis 
                    dataKey="label" 
                    tickLine={false} 
                    tickMargin={10} 
                    axisLine={false}
                    className="text-[9px] sm:text-[10px] font-medium"
                    interval={selectedPeriod === 'all' ? 0 : 2}
                  />
                  <YAxis 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `R$${value >= 1000 ? (value/1000).toFixed(0) + 'k' : value}`}
                    className="text-[9px] sm:text-[10px] font-medium"
                  />
                  <ChartTooltip 
                    cursor={{fill: 'var(--muted)', opacity: 0.2}}
                    content={<ChartTooltipContent 
                      formatter={(value) => formatCurrency(Number(value))}
                    />} 
                  />
                  <Bar 
                    dataKey="recebido" 
                    fill="var(--color-recebido)" 
                    stackId="a" 
                    radius={[0, 0, 0, 0]}
                    barSize={selectedPeriod === 'all' ? 25 : 8}
                  />
                  <Bar 
                    dataKey="aReceber" 
                    fill="var(--color-aReceber)" 
                    stackId="a" 
                    radius={[4, 4, 0, 0]}
                    barSize={selectedPeriod === 'all' ? 25 : 8}
                  />
                  <ChartLegend content={<ChartLegendContent className="text-[10px] sm:text-xs" />} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        </CardContent>
      </Card>

      {/* DICAS FINANCEIRAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <Card className="shadow-sm">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Lightbulb className="text-amber-500 h-4 w-4 sm:h-5 sm:w-5" />
              Dicas de Gestão
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
            <div className="flex gap-3">
              <div className="mt-0.5 bg-amber-100 dark:bg-amber-900/30 p-2 rounded-full h-fit shrink-0">
                <ShieldCheck className="h-4 w-4 text-amber-600" />
              </div>
              <div>
                <p className="font-bold text-sm">Peça sempre um Sinal</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Solicitar 50% de entrada garante a compra dos materiais e cobre seus custos iniciais, além de firmar o compromisso do cliente.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="mt-0.5 bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full h-fit shrink-0">
                <Zap className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="font-bold text-sm">Mantenha os Status em Dia</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Atualize orçamentos para &apos;Aceito&apos; ou &apos;Concluído&apos; assim que ocorrer a mudança. Isso mantém sua projeção financeira sempre real.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <PiggyBank className="text-green-500 h-4 w-4 sm:h-5 sm:w-5" />
              Saúde do seu Negócio
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
            <div className="flex gap-3">
              <div className="mt-0.5 bg-green-100 dark:bg-green-900/30 p-2 rounded-full h-fit shrink-0">
                <TrendingUp className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="font-bold text-sm">Planeje seu Fluxo de Caixa</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Use o valor &apos;A Receber&apos; para planejar o pagamento de fornecedores e evitar retiradas maiores do que o seu lucro real.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="mt-0.5 bg-purple-100 dark:bg-purple-900/30 p-2 rounded-full h-fit shrink-0">
                <PiggyBank className="h-4 w-4 text-purple-600" />
              </div>
              <div>
                <p className="font-bold text-sm">Reserva de Emergência</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tente separar 10% de cada serviço recebido para cobrir manutenções de ferramentas ou períodos com menos serviços.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* DIÁLOGO PARA REGISTRAR BAIXA DE PAGAMENTO */}
      {paymentBudget && (
        <StatusUpdateDialog
          isOpen={isPaymentDialogOpen}
          onOpenChange={setIsPaymentDialogOpen}
          updateInfo={{ budget: paymentBudget, status: 'Pago' }}
          onSave={handleSavePaymentStatus}
        />
      )}
    </div>
  );
}

