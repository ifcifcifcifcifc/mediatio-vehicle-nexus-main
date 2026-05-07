import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { motion } from 'framer-motion';
import { Car, DollarSign, TrendingUp, Users, PieChart as PieChartIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';
import { formatCurrency, getScoreColor } from '@/lib/utils';
import { useVehicles } from '@/hooks/use-vehicles';
import { useLeads } from '@/hooks/use-leads';
import { StatCard } from '@/components/ui/StatCard';
import { GlowCard } from '@/components/ui/GlowCard';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';

// Shape real devolvido por GET /api/analytics/dashboard.
interface DashboardData {
  success: boolean;
  data: {
    veiculos: {
      total: number;
      valorTotal: number;
      comissaoTotal: number;
      porStatus: Record<string, { count: number; valorTotal: number; comissaoTotal: number }>;
    };
    leads: {
      total: number;
      porStatus: Record<string, number>;
    };
  };
}

const STATUS_LABELS: Record<string, string> = {
  disponivel: 'Disponível',
  contato_ativo: 'Contato Ativo',
  proposta: 'Proposta',
  vendido: 'Vendido',
  arquivado: 'Arquivado',
};

  const STATUS_COLORS: Record<string, string> = {
  disponivel: 'bg-green-500',
  contato_ativo: 'bg-blue-500',
  proposta: 'bg-yellow-500',
  vendido: 'bg-purple-500',
  arquivado: 'bg-slate-500',
};

const ANALYTICS_COLORS = ['#2563eb', '#22c55e', '#f59e0b', '#7c3aed', '#06b6d4'];
const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export default function Dashboard() {
  const user = getUser();
  const { data: vehicles, isLoading: loadingV } = useVehicles();
  const { data: leads, isLoading: loadingL } = useLeads();
  const { data: dashData, isLoading: loadingD } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/analytics/dashboard'),
  });

  // Additional queries for commission per month and conversion rate over time
  const { data: commissionMonthly, isLoading: cmLoading } = useQuery({
    queryKey: ['dashboard-commission-monthly'],
    queryFn: () => api.get('/analytics/commission-monthly'),
  });

  const { data: conversionRate, isLoading: crLoading } = useQuery({
    queryKey: ['dashboard-conversion-rate'],
    queryFn: () => api.get('/analytics/conversion-rate'),
  });

  // Analytics queries for dashboard integration
  const { data: pipeline, isLoading: pipelineLoading } = useQuery({
    queryKey: ['analytics-pipeline'],
    queryFn: () => api.get('/analytics/pipeline'),
  });

  const { data: comissoes, isLoading: comissoesLoading } = useQuery({
    queryKey: ['analytics-comissoes'],
    queryFn: () => api.get('/analytics/comissoes'),
  });

  // Mostra o skeleton só enquanto não houver nenhum sinal de dados — assim uma
  // requisição lenta não trava a tela. Queries isoladas podem terminar depois.
  if (loadingV && loadingL && loadingD && cmLoading && crLoading && pipelineLoading && comissoesLoading && !vehicles && !leads && !dashData) {
    return <PageSkeleton />;
  }

  const vehicleList = vehicles || [];
  const leadList = leads || [];
  const dash = dashData?.data;

  const totalVehicles = dash?.veiculos?.total ?? vehicleList.length;
  const totalLeads = dash?.leads?.total ?? leadList.length;
  
  // Cálculo de comissão baseada na lucro (Venda - Compra)
  const totalCommission = vehicleList.reduce(
    (sum: number, v: any) => sum + (Math.max(0, (v.precos?.venda || 0) - (v.precos?.compra || 0))),
    0,
  );

  const leadsFechados = leadList.filter((l: any) => l.status === 'fechado').length;
  const taxaConversao = totalLeads > 0 ? Math.round((leadsFechados / totalLeads) * 100) : 0;

  // Conta veículos por status: preferimos o agregado do backend, com fallback
  // pros dados carregados via useVehicles (quando dashData ainda está chegando).
  const statusCounts: Record<string, number> = {};
  if (dash?.veiculos?.porStatus) {
    Object.entries(dash.veiculos.porStatus).forEach(([status, info]) => {
      statusCounts[status] = info?.count || 0;
    });
  } else {
    vehicleList.forEach((v: any) => {
      const s = v.pipeline?.status || 'disponivel';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    });
  }

  const recentVehicles = vehicleList.slice(0, 5);
  const recentLeads = leadList.slice(0, 5);

  // Analytics data processing
  const pipelineData = (pipeline?.data || []).map((d: any) => ({
    name: d._id?.replace('_', ' ') || d._id,
    count: d.count,
    valor: d.valorTotal,
  }));

  const comissoesData = (comissoes?.data || [])
    .map((d: any) => ({
      name: `${MONTH_NAMES[d._id.month - 1]}/${String(d._id.year).slice(2)}`,
      total: d.total,
      count: d.count,
    }))
    .reverse();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">
          Olá, {user?.name?.split(' ')[0] || 'Vinícius'} 👋
        </h1>
        <p className="text-slate-400 text-sm mt-1">Aqui está o resumo do seu negócio hoje</p>
      </motion.div>

      {/* KPI Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <StatCard
          title="Veículos Ativos"
          value={String(totalVehicles)}
          icon={Car}
          gradient="blue"
        />
        <StatCard
          title="Total de Leads"
          value={String(totalLeads)}
          icon={Users}
          gradient="green"
        />
        <StatCard
          title="Comissão Estimada"
          value={formatCurrency(totalCommission)}
          icon={DollarSign}
          gradient="purple"
        />
        <StatCard
          title="Taxa de Conversão"
          value={`${taxaConversao}%`}
          icon={TrendingUp}
          gradient="cyan"
        />
        {/* Commission per Month Chart */}
        <GlowCard>
          <h2 className="text-lg font-semibold text-white mb-4">Comissão por Mês</h2>
          {(() => {
            const monthlyData: Record<string, number> = {};
            const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
            
            vehicleList.forEach((v: any) => {
              if (v.pipeline?.status === 'vendido' && v.pipeline?.dataVenda) {
                const date = new Date(v.pipeline.dataVenda);
                const monthName = months[date.getMonth()];
                const profit = Math.max(0, (v.precos?.venda || 0) - (v.precos?.compra || 0));
                monthlyData[monthName] = (monthlyData[monthName] || 0) + profit;
              }
            });

            const chartData = months.map(m => ({ name: m, total: monthlyData[m] || 0 })).filter(d => d.total > 0 || months.indexOf(d.name) <= new Date().getMonth());

            if (chartData.length === 0) return <div className="text-slate-400 text-sm text-center py-4">Sem dados de comissão</div>;

            return (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#60a5fa' }}
                    formatter={(v) => formatCurrency(Number(v))} 
                  />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            );
          })()}
        </GlowCard>
        {/* Conversion Rate Over Time Chart */}
        <GlowCard>
          <h2 className="text-lg font-semibold text-white mb-4">Taxa de Conversão</h2>
          {conversionRate && conversionRate.data && conversionRate.data.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={conversionRate.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Line type="monotone" dataKey="rate" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-slate-400 text-sm text-center py-4">Sem dados de taxa de conversão</div>
          )}
        </GlowCard>
        {/* Pipeline Distribution Chart */}
        <GlowCard>
          <h2 className="text-lg font-semibold text-white mb-4">Distribuição do Pipeline</h2>
          {pipelineData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={pipelineData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                  innerRadius={30}
                  label={({ name, count }) => `${name}: ${count}`}
                  labelLine={{ stroke: '#475569' }}
                >
                  {pipelineData.map((_: any, index: number) => (
                    <Cell key={index} fill={ANALYTICS_COLORS[index % ANALYTICS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [value, name]}
                  contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-slate-400 text-sm text-center py-4">Sem dados de pipeline</div>
          )}
        </GlowCard>
      </motion.div>

      {/* Pipeline */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <GlowCard>
          <h2 className="text-lg font-semibold text-white mb-4">Pipeline</h2>
          <div className="flex gap-2 flex-wrap">
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <div key={key} className="flex items-center gap-2 bg-slate-800/50 rounded-lg px-3 py-2">
                <div className={`w-2 h-2 rounded-full ${STATUS_COLORS[key]}`} />
                <span className="text-slate-300 text-sm">{label}</span>
                <span className="text-white font-semibold text-sm">{statusCounts[key] || 0}</span>
              </div>
            ))}
          </div>
        </GlowCard>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Vehicles */}
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <GlowCard>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Veículos Recentes</h2>
              <Link to="/vehicles" className="text-blue-400 text-sm hover:text-blue-300 transition-colors">
                Ver todos →
              </Link>
            </div>
            {recentVehicles.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">Nenhum veículo cadastrado</p>
            ) : (
              <div className="space-y-3">
                {recentVehicles.map((v: any) => (
                  <Link key={v._id} to={`/vehicles/${v._id}`} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 transition-colors">
                    <div>
                      <p className="text-white text-sm font-medium">{v.marca} {v.modelo} {v.ano}</p>
                      <p className="text-slate-400 text-xs">{v.codigo}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-green-400 text-sm font-semibold">{formatCurrency(v.precos?.venda || 0)}</p>
                      <StatusBadge status={v.pipeline?.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </GlowCard>
        </motion.div>

        {/* Recent Leads */}
        <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <GlowCard>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Leads Recentes</h2>
              <Link to="/leads" className="text-blue-400 text-sm hover:text-blue-300 transition-colors">
                Ver todos →
              </Link>
            </div>
            {recentLeads.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">Nenhum lead registrado</p>
            ) : (
              <div className="space-y-3">
                {recentLeads.map((l: any) => (
                  <div key={l._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40">
                    <div>
                      <p className="text-white text-sm font-medium">{l.nome}</p>
                      <p className="text-slate-400 text-xs">{l.whatsapp}</p>
                    </div>
                    <StatusBadge status={l.status} type="lead" />
                  </div>
                ))}
              </div>
            )}
          </GlowCard>
        </motion.div>
      </div>
    </div>
  );
}
