import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, 
  UserPlus, 
  TrendingUp, 
  Target, 
  Search,
  Bell,
  RefreshCw
} from 'lucide-react';
import { Lead } from '@/types/lead';
import { ClientConfig } from '@/services/clientDataService';
import { useLeadsOptimized } from '@/hooks/useLeadsOptimized';
import { ModernStatsCard, ModernPieChart, ModernLineChart } from '@/components/charts/ModernCharts';
import { ModernFunnel } from '@/components/charts/ModernFunnel';
import { LoadingSpinner, LoadingOverlay } from '@/components/ui/ModernLoading';
import { VirtualizedList } from '@/components/ui/VirtualizedList';

interface DashboardOptimizedProps {
  leads: Lead[];
  currentClient: ClientConfig | null;
  searchTerm: string;
  statusFilter: string;
  startDate: string;
  endDate: string;
  selectedOrigemFilter: string;
  isLoading: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onDateChange: (start: string, end: string) => void;
  onOrigemFilterChange: (value: string) => void;
  onRefresh: () => void;
  onSelectLead: (lead: Lead) => void;
  availableEtiquetas: string[];
}

export const DashboardOptimized: React.FC<DashboardOptimizedProps> = ({
  leads,
  currentClient,
  searchTerm,
  statusFilter,
  startDate,
  endDate,
  selectedOrigemFilter,
  isLoading,
  onSearchChange,
  onStatusFilterChange,
  onDateChange,
  onOrigemFilterChange,
  onRefresh,
  onSelectLead,
  availableEtiquetas
}) => {
  // Usar o hook otimizado
  const { filteredLeads, stats, mapOrigemName, getOriginalOrigemName } = useLeadsOptimized({
    leads,
    searchTerm,
    statusFilter,
    startDate,
    endDate,
    selectedOrigemFilter,
    currentClient
  });

  // Dados para gráficos otimizados
  const origemChartData = useMemo(() => {
    const groupedOrigins: Record<string, number> = {};
    
    Object.entries(stats.leadsPorOrigem).forEach(([origem, count]) => {
      const mappedName = mapOrigemName(origem);
      
      if (mappedName === 'Google') {
        groupedOrigins['Google'] = (groupedOrigins['Google'] || 0) + count;
      } else {
        groupedOrigins[mappedName] = (groupedOrigins[mappedName] || 0) + count;
      }
    });
    
    return Object.entries(groupedOrigins).map(([origem, count]) => ({
      name: origem,
      value: count,
      percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100) : 0
    }));
  }, [stats.leadsPorOrigem, stats.totalLeads, mapOrigemName]);

  // Dados para o funil
  const funnelSteps = useMemo(() => [
    {
      name: 'Leads Recebidos',
      value: stats.totalLeads,
      percentage: 100,
      color: '#3b82f6',
      description: 'Todos os Leads'
    },
    {
      name: 'Perdido',
      value: stats.leadsPerdidos,
      percentage: stats.totalLeads > 0 ? ((stats.leadsPerdidos / stats.totalLeads) * 100) : 0,
      color: '#ef4444',
      description: 'Perdidos (prazo, preço, região, etc.)'
    },
    {
      name: 'Qualificados',
      value: stats.leadsQualificados,
      percentage: stats.totalLeads > 0 ? ((stats.leadsQualificados / stats.totalLeads) * 100) : 0,
      color: '#8b5cf6',
      description: 'Leads em negociação'
    },
    {
      name: 'Pré Fechamento',
      value: stats.leadsPreFechamento,
      percentage: stats.totalLeads > 0 ? ((stats.leadsPreFechamento / stats.totalLeads) * 100) : 0,
      color: '#f97316',
      description: 'Leads na fase final'
    },
    {
      name: 'Fechados',
      value: Math.floor(stats.totalLeads * (stats.taxaConversao / 100)),
      percentage: stats.taxaConversao,
      color: '#16a34a',
      description: 'Venda Concluída'
    }
  ], [stats]);

  // Dados para gráfico de conversão semanal
  const weeklyConversionData = useMemo(() => {
    const weeks = [];
    const today = new Date();
    const conversionTags = currentClient?.etiquetasConversao || [];
    
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - (i * 7) - 6);
      const weekEnd = new Date(today);
      weekEnd.setDate(today.getDate() - (i * 7));
      
      const format = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth()+1).padStart(2, '0')}`;
      const periodo = `${format(weekStart)} a ${format(weekEnd)}`;
      
      const weekLeads = leads.filter(lead => {
        const leadDate = lead.data.split(' ')[0];
        const [day, month, year] = leadDate.split('/');
        const leadDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return leadDateObj >= weekStart && leadDateObj <= weekEnd;
      });
      
      const totalWeekLeads = weekLeads.length;
      
      let fechadosWeek = 0;
      if (conversionTags.length > 0) {
        fechadosWeek = weekLeads.filter(lead => {
          const etiqueta = lead.etapaEtiquetas?.toLowerCase() || '';
          return conversionTags.some(tag => etiqueta.includes(tag.toLowerCase()));
        }).length;
      } else {
        fechadosWeek = weekLeads.filter(lead => {
          const etiqueta = lead.etapaEtiquetas?.toLowerCase() || '';
          return etiqueta.includes('fechado') || etiqueta.includes('negocio fechado') || etiqueta.includes('venda concluida');
        }).length;
      }
      
      const taxa = totalWeekLeads > 0 ? (fechadosWeek / totalWeekLeads) * 100 : 0;
      
      weeks.push({
        periodo,
        taxa: parseFloat(taxa.toFixed(1)),
        total: totalWeekLeads,
        fechados: fechadosWeek
      });
    }
    
    return weeks;
  }, [leads, currentClient]);

  // Renderizar item da lista de leads
  const renderLeadItem = (lead: Lead, index: number) => (
    <div key={lead.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg border hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-semibold">
          {lead.nome.charAt(0)}
        </div>
        <div>
          <h4 className="font-semibold">{lead.nome}</h4>
          <p className="text-sm text-muted-foreground">{mapOrigemName(lead.origem)} • {lead.data}</p>
          {lead.campanha && (
            <p className="text-xs text-purple-600">📢 {lead.campanha}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline">
          {lead.etapaEtiquetas || 'Sem Etiqueta'}
        </Badge>
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => onSelectLead(lead)}
        >
          Ver detalhes
        </Button>
      </div>
    </div>
  );

  if (isLoading) {
    return <LoadingOverlay message="Carregando dashboard..." />;
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-1 gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Buscar leads..."
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
            <select 
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="px-3 py-2 border rounded-md bg-background"
            >
              <option value="all">Todas as etiquetas</option>
              {availableEtiquetas.map(etiqueta => (
                <option key={etiqueta} value={etiqueta}>
                  {etiqueta}
                </option>
              ))}
            </select>
            {selectedOrigemFilter && (
              <Badge 
                variant="secondary" 
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => onOrigemFilterChange('')}
              >
                Origem: {mapOrigemName(selectedOrigemFilter)}
                <span className="text-xs">✕</span>
              </Badge>
            )}
          </div>
          <Button 
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            className="border-green-200 hover:bg-green-50"
          >
            {isLoading ? (
              <LoadingSpinner size="sm" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Atualizar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ModernStatsCard
          title="Total de Leads"
          value={stats.totalLeads}
          subtitle={`Cliente: ${currentClient?.nome}`}
          icon={<Users className="h-4 w-4" />}
          color="blue"
        />
        <ModernStatsCard
          title="Novos Leads"
          value={stats.novosLeads}
          subtitle="Leads sem etiquetas"
          icon={<UserPlus className="h-4 w-4" />}
          color="green"
        />
        <ModernStatsCard
          title="Qualificados"
          value={stats.leadsQualificados}
          subtitle={`${stats.totalLeads > 0 ? ((stats.leadsQualificados / stats.totalLeads) * 100).toFixed(1) : 0}% do total`}
          icon={<Target className="h-4 w-4" />}
          color="purple"
        />
        <ModernStatsCard
          title="Taxa Conversão"
          value={`${stats.taxaConversao.toFixed(1)}%`}
          subtitle="Negócios Fechados"
          icon={<TrendingUp className="h-4 w-4" />}
          color="orange"
        />
      </div>

      {/* Gráficos Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ModernPieChart
          data={origemChartData}
          title="Origem dos Leads"
          subtitle="Clique nas fatias para filtrar"
          onClick={(data) => {
            const originalOrigem = getOriginalOrigemName(data.name);
            onOrigemFilterChange(originalOrigem);
          }}
          selectedItem={selectedOrigemFilter ? mapOrigemName(selectedOrigemFilter) : undefined}
        />

        <ModernLineChart
          data={weeklyConversionData}
          title="Taxa de Conversão - 4 Semanas"
          subtitle={`Baseado na etiqueta ${
            currentClient?.etiquetasConversao && currentClient.etiquetasConversao.length > 0
              ? `"${currentClient.etiquetasConversao.join('" e "')}"`
              : '"fechado" e "negocio fechado"'
          }`}
        />
      </div>

      {/* Leads Recentes */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Leads Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredLeads.length > 0 ? (
            <VirtualizedList
              items={filteredLeads.slice(0, 10)}
              height={400}
              itemHeight={80}
              renderItem={renderLeadItem}
              className="space-y-2"
            />
          ) : (
            <p className="text-center text-gray-500 py-4">
              Nenhum lead encontrado
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
