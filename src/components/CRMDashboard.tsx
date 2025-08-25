import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, ReferenceLine } from 'recharts';
import { 
  Users, 
  UserPlus, 
  TrendingUp, 
  Target, 
  Search,
  Filter,
  Calendar,
  Phone,
  Mail,
  MessageSquare,
  Bell,
  Upload,
  RefreshCw,
  Building,
  Megaphone,
  Layers,
  Eye,
  Link,
  ExternalLink,
  Clock,
  DollarSign
} from 'lucide-react';
import { Lead, DashboardStats, Interaction } from '@/types/lead';
import { LeadsList } from './LeadsList';
import { KanbanBoard } from './KanbanBoard';
import { LeadDetails } from './LeadDetails';
import { DateRangeFilter } from './DateRangeFilter';
import { ClientSelector } from './ClientSelector';
import { AdminLogin } from './AdminLogin';
import { supabaseService, checkSupabaseConnection } from '@/services/supabaseService';
import { ClientConfig, clientDataService } from '@/services/clientDataService';
import { authService } from '@/services/authService';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const conversionTagsOverride = ['FECHADO', 'GANHO', 'CONCLUIDO']; // Edite aqui as etiquetas desejadas

export default function CRMDashboard() {
  const [authState, setAuthState] = useState(authService.getAuthState());
  const [currentClient, setCurrentClient] = useState<ClientConfig | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedOrigemFilter, setSelectedOrigemFilter] = useState<string>('');

  // Verificar autenticação na inicialização
  useEffect(() => {
    const auth = authService.getAuthState();
    setAuthState(auth);
    
    // Verificar conectividade com o Supabase
    checkSupabaseConnection().then(isConnected => {
      console.log('Status da conexão Supabase:', isConnected ? 'Conectado' : 'Não conectado');
    });
    
    if (auth.isAuthenticated) {
      const client = clientDataService.getCurrentClient();
      if (client) {
        setCurrentClient(client);
      }
    }
  }, []);

  // Carregar leads do Supabase quando o cliente atual mudar
  useEffect(() => {
    if (currentClient) {
      loadSheetsData();
    }
  }, [currentClient]);

  // Auto-refresh para o Supabase
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (autoRefresh) {
      interval = setInterval(() => {
        loadSheetsData();
      }, 30000); // 30 segundos
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh]);

  // Listener para atualizações automáticas de leads
  useEffect(() => {
    const handleLeadsUpdated = (event: CustomEvent) => {
      console.log('🔄 Leads atualizados automaticamente:', event.detail);
      
      // Recarregar dados se houver mudanças
      if (event.detail.changes && event.detail.changes.length > 0) {
        loadSheetsData();
        
        // Log silencioso (sem notificação)
        const changesCount = event.detail.changes.length;
        console.log(`🔄 ${changesCount} mudança${changesCount > 1 ? 's' : ''} detectada${changesCount > 1 ? 's' : ''} - sincronizando automaticamente`);
      }
    };

    window.addEventListener('leadsUpdated', handleLeadsUpdated as EventListener);
    
    return () => {
      window.removeEventListener('leadsUpdated', handleLeadsUpdated as EventListener);
    };
  }, []);

  const loadSheetsData = async () => {
    if (!currentClient) return;
    
    setIsLoading(true);
    try {
      // Carregar leads diretamente do Supabase
      const supabaseLeads = await supabaseService.fetchLeadsByClient(currentClient.id);
      setLeads(supabaseLeads);
      console.log('Leads carregados do Supabase para o cliente:', currentClient.nome, supabaseLeads.length);
      console.log('Etiquetas de conversão do cliente:', currentClient?.etiquetasConversao);
    } catch (error) {
      console.error('Erro ao carregar dados do Supabase:', error);
      setLeads([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSuccess = (isAdmin: boolean) => {
    const newAuthState = authService.getAuthState();
    setAuthState(newAuthState);
    
    // Se é cliente, tentar encontrar automaticamente o cliente correspondente
    if (!isAdmin) {
      const availableClients = clientDataService.getClients();
      if (availableClients.length === 1) {
        // Se há apenas um cliente disponível, seleciona automaticamente
        setCurrentClient(availableClients[0]);
        clientDataService.setCurrentClient(availableClients[0].id);
      }
    }
  };

  const handleLogout = () => {
    authService.logout();
    setAuthState({ isAuthenticated: false, userType: null });
    setCurrentClient(null);
    setLeads([]);
    setSelectedLead(null);
  };

  const handleClientChange = (client: ClientConfig) => {
    setCurrentClient(client);
    // Carregar diretamente do Supabase para o cliente selecionado
    (async () => {
      try {
        setIsLoading(true);
        const supabaseLeads = await supabaseService.fetchLeadsByClient(client.id);
        setLeads(supabaseLeads);
      } catch (error) {
        console.error('Erro ao carregar leads do Supabase para o cliente selecionado:', error);
        setLeads([]);
      } finally {
        setIsLoading(false);
        setSelectedLead(null);
      }
    })();
  };

  const handleImportSuccess = async (importedLeads: Lead[]) => {
    if (!currentClient) return;
    
    try {
      // Salvar leads diretamente no Supabase
      for (const lead of importedLeads) {
        const { id, ...leadWithoutId } = lead;
        await supabaseService.createLeadForClient(currentClient.id, leadWithoutId);
      }
      
      // Recarregar dados do Supabase
      await loadSheetsData();
      
      console.log(`${importedLeads.length} leads importados com sucesso para o Supabase`);
    } catch (error) {
      console.error('Erro ao importar leads para o Supabase:', error);
    }
    
    setShowImportDialog(false);
  };

  const handleLinkClick = (link: string) => {
    if (link && link.trim()) {
      // Add protocol if missing
      const url = link.startsWith('http') ? link : `https://${link}`;
      window.open(url, '_blank');
    }
  };

  const filteredLeads = useMemo(() => {
    let filtered = leads;
    
    filtered = filtered.filter(lead => {
      const matchesSearch = lead.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           lead.telefone.includes(searchTerm) ||
                           lead.origem.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchesStatus = true;
      if (statusFilter !== 'all') {
        matchesStatus = lead.etapaEtiquetas?.trim() === statusFilter;
      }

      let matchesOrigem = true;
      if (selectedOrigemFilter) {
        if (selectedOrigemFilter === 'GOOGLE_GROUPED') {
          // Para Google agrupado, verificar se a origem é diferente de FB_Ads e não está vazia
          matchesOrigem = lead.origem && lead.origem.trim() !== '' && lead.origem.toLowerCase() !== 'fb_ads';
        } else if (selectedOrigemFilter === '') {
          // Para "Sem Origem", verificar se a origem está vazia
          matchesOrigem = !lead.origem || lead.origem.trim() === '';
        } else {
          // Para outras origens específicas (ex: FB_Ads)
          matchesOrigem = lead.origem === selectedOrigemFilter;
        }
      }
      
      let matchesDate = true;
      if (startDate || endDate) {
        const leadDate = lead.data.split(' ')[0];
        const [day, month, year] = leadDate.split('/');
        const leadDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        if (startDate) {
          const startDateObj = new Date(startDate + 'T00:00:00');
          matchesDate = matchesDate && leadDateObj >= startDateObj;
        }
        
        if (endDate) {
          const endDateObj = new Date(endDate + 'T23:59:59');
          matchesDate = matchesDate && leadDateObj <= endDateObj;
        }
      }
      
      return matchesSearch && matchesStatus && matchesDate && matchesOrigem;
    });

    return filtered.sort((a, b) => {
      const dateA = a.data.split(' ')[0].split('/').reverse().join('-');
      const dateB = b.data.split(' ')[0].split('/').reverse().join('-');
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });
  }, [leads, searchTerm, statusFilter, startDate, endDate, selectedOrigemFilter]);

  const stats = useMemo((): DashboardStats => {
    const totalLeads = filteredLeads.length;
    
    // Usar as etiquetas de conversão específicas do cliente atual
    const conversionTags = currentClient?.etiquetasConversao || [];
    console.log(`[Stats] Etiquetas de conversão do cliente ${currentClient?.nome}:`, conversionTags);

    const novosLeads = filteredLeads.filter(lead => !lead.etapaEtiquetas || lead.etapaEtiquetas.trim() === '').length;

    const leadsQualificados = filteredLeads.filter(lead => {
      const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
      return etiqueta.includes('qualificado') || etiqueta.includes('orçamento') || etiqueta.includes('orçamentos') || etiqueta.includes('negociação');
    }).length;

    const leadsPerdidos = filteredLeads.filter(lead => {
      const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
      return etiqueta.includes('perdido');
    }).length;

    const leadsPreFechamento = filteredLeads.filter(lead => {
      const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
      return etiqueta.includes('pré fechamento') || etiqueta.includes('pre fechamento');
    }).length;
    
    // Calcular taxa de conversão baseada nas etiquetas específicas do cliente
    let negociosFechados = 0;
    if (conversionTags.length > 0) {
      // Se o cliente tem etiquetas de conversão definidas, usar elas
      negociosFechados = filteredLeads.filter(lead => {
        const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
        return conversionTags.some(tag => etiqueta.includes(tag.toLowerCase()));
      }).length;
      console.log(`[Stats] Negócios fechados usando etiquetas do cliente: ${negociosFechados}`);
    } else {
      // Fallback para etiquetas padrão se o cliente não tiver configurado
      negociosFechados = filteredLeads.filter(lead => {
        const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
        return etiqueta.includes('fechado') || etiqueta.includes('negocio fechado') || etiqueta.includes('venda concluida');
      }).length;
      console.log(`[Stats] Negócios fechados usando etiquetas padrão: ${negociosFechados}`);
    }
    
    const taxaConversao = totalLeads > 0 ? (negociosFechados / totalLeads) * 100 : 0;

    const leadsPorOrigem = filteredLeads.reduce((acc, lead) => {
      acc[lead.origem] = (acc[lead.origem] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalLeads,
      novosLeads,
      leadsQualificados,
      leadsPerdidos,
      leadsPreFechamento,
      taxaConversao,
      leadsPorOrigem,
    };
  }, [filteredLeads, currentClient]);

  // Função para mapear nomes das origens
  const mapOrigemName = (origem: string): string => {
    if (!origem || origem.trim() === '') {
      return 'Sem Origem';
    }
    
    switch (origem.trim().toLowerCase()) {
      case 'fb_ads':
        return 'Facebook';
      default:
        return 'Google';
    }
  };

  // Função para obter o nome original da origem a partir do nome mapeado
  const getOriginalOrigemName = (mappedName: string): string => {
    switch (mappedName) {
      case 'Facebook':
        return 'FB_Ads';
      case 'Sem Origem':
        return ''; // Retorna string vazia para "Sem Origem"
      case 'Google':
        // Para Google, retornar uma string especial que será tratada no filtro
        return 'GOOGLE_GROUPED';
      default:
        return mappedName;
    }
  };

  // Dados para o gráfico de origem dos leads
  const origemChartData = useMemo(() => {
    // Agrupar origens do Google em uma única entrada
    const groupedOrigins: Record<string, number> = {};
    
    Object.entries(stats.leadsPorOrigem).forEach(([origem, count]) => {
      const mappedName = mapOrigemName(origem);
      
      if (mappedName === 'Google') {
        // Agrupar todas as origens do Google
        groupedOrigins['Google'] = (groupedOrigins['Google'] || 0) + count;
      } else {
        // Manter outras origens como estão
        groupedOrigins[mappedName] = (groupedOrigins[mappedName] || 0) + count;
      }
    });
    
    return Object.entries(groupedOrigins).map(([origem, count]) => ({
      origem,
      count,
      percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100).toFixed(1) : '0'
    }));
  }, [stats.leadsPorOrigem, stats.totalLeads]);

  // Dados para campanhas
  const campanhaStats = useMemo(() => {
    const campanhas = filteredLeads.reduce((acc, lead) => {
      if (lead.campanha && lead.campanha.trim()) {
        acc[lead.campanha] = (acc[lead.campanha] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(campanhas)
      .map(([campanha, count]) => ({
        campanha,
        count,
        percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 campanhas
  }, [filteredLeads, stats.totalLeads]);

  // Dados para conjuntos
  const conjuntoStats = useMemo(() => {
    const conjuntos = filteredLeads.reduce((acc, lead) => {
      if (lead.conjunto && lead.conjunto.trim()) {
        acc[lead.conjunto] = (acc[lead.conjunto] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(conjuntos)
      .map(([conjunto, count]) => ({
        conjunto,
        count,
        percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 conjuntos
  }, [filteredLeads, stats.totalLeads]);

  // Dados para anúncios
  const anuncioStats = useMemo(() => {
    const anuncios = filteredLeads.reduce((acc, lead) => {
      if (lead.anuncio && lead.anuncio.trim()) {
        acc[lead.anuncio] = (acc[lead.anuncio] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(anuncios)
      .map(([anuncio, count]) => ({
        anuncio,
        count,
        percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 anúncios
  }, [filteredLeads, stats.totalLeads]);

  // Dados para links de anúncios
  const linkAnuncioStats = useMemo(() => {
    const linksAnuncio = filteredLeads.reduce((acc, lead) => {
      if (lead.linkAnuncio && lead.linkAnuncio.trim()) {
        acc[lead.linkAnuncio] = (acc[lead.linkAnuncio] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(linksAnuncio)
      .map(([linkAnuncio, count]) => ({
        linkAnuncio,
        count,
        percentage: stats.totalLeads > 0 ? ((count / stats.totalLeads) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 links de anúncios
  }, [filteredLeads, stats.totalLeads]);

     // Calcular taxa de conversão das últimas 4 semanas
   const weeklyConversionData = useMemo(() => {
     const weeks = [];
     const today = new Date();
     
     // Usar as etiquetas de conversão específicas do cliente atual
     const conversionTags = currentClient?.etiquetasConversao || [];
     console.log(`[WeeklyStats] Etiquetas de conversão para gráfico semanal:`, conversionTags);
     
     for (let i = 3; i >= 0; i--) {
       const weekStart = new Date(today);
       weekStart.setDate(today.getDate() - (i * 7) - 6);
       const weekEnd = new Date(today);
       weekEnd.setDate(today.getDate() - (i * 7));
       
       // Formatar datas para dd/MM
       const format = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth()+1).padStart(2, '0')}`;
       const periodo = `${format(weekStart)} a ${format(weekEnd)}`;
       
       const weekLeads = leads.filter(lead => {
         const leadDate = lead.data.split(' ')[0];
         const [day, month, year] = leadDate.split('/');
         const leadDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
         return leadDateObj >= weekStart && leadDateObj <= weekEnd;
       });
       
       const totalWeekLeads = weekLeads.length;
       
       // Calcular negócios fechados baseado nas etiquetas específicas do cliente
       let fechadosWeek = 0;
       if (conversionTags.length > 0) {
         // Se o cliente tem etiquetas de conversão definidas, usar elas
         fechadosWeek = weekLeads.filter(lead => {
           const etiqueta = lead.etapaEtiquetas?.toLowerCase() || '';
           return conversionTags.some(tag => etiqueta.includes(tag.toLowerCase()));
         }).length;
       } else {
         // Fallback para etiquetas padrão se o cliente não tiver configurado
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

       // Calcular taxa de conversão dos últimos 3 meses
    const monthlyConversionData = useMemo(() => {
      const months = [];
      const today = new Date();
      
      // Usar as etiquetas de conversão específicas do cliente atual
      const conversionTags = currentClient?.etiquetasConversao || [];
      console.log(`[MonthlyStats] Etiquetas de conversão para gráfico mensal:`, conversionTags);
      
      for (let i = 2; i >= 0; i--) {
        const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);
        
        // Formatar datas para MMM/YYYY
        const format = (d) => {
          const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
          return `${months[d.getMonth()]}/${d.getFullYear()}`;
        };
        const periodo = format(monthStart);
        
        const monthLeads = leads.filter(lead => {
          const leadDate = lead.data.split(' ')[0];
          const [day, month, year] = leadDate.split('/');
          const leadDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
          return leadDateObj >= monthStart && leadDateObj <= monthEnd;
        });
        
        const totalMonthLeads = monthLeads.length;
        
        // Calcular negócios fechados baseado nas etiquetas específicas do cliente
        let fechadosMonth = 0;
        if (conversionTags.length > 0) {
          // Se o cliente tem etiquetas de conversão definidas, usar elas
          fechadosMonth = monthLeads.filter(lead => {
            const etiqueta = lead.etapaEtiquetas?.toLowerCase() || '';
            return conversionTags.some(tag => etiqueta.includes(tag.toLowerCase()));
          }).length;
        } else {
          // Fallback para etiquetas padrão se o cliente não tiver configurado
          fechadosMonth = monthLeads.filter(lead => {
            const etiqueta = lead.etapaEtiquetas?.toLowerCase() || '';
            return etiqueta.includes('fechado') || etiqueta.includes('negocio fechado') || etiqueta.includes('venda concluida');
          }).length;
        }
        
        const taxa = totalMonthLeads > 0 ? (fechadosMonth / totalMonthLeads) * 100 : 0;
        
        months.push({
          periodo,
          taxa: parseFloat(taxa.toFixed(1)),
          total: totalMonthLeads,
          fechados: fechadosMonth
        });
      }
      
      return months;
    }, [leads, currentClient]);

    // Calcular dados demográficos baseados nos leads filtrados
    const demographicData = useMemo(() => {
      const total = filteredLeads.length;
      if (total === 0) {
        return [
          { name: '18-25 anos', value: 0, color: '#3b82f6' },
          { name: '26-35 anos', value: 0, color: '#10b981' },
          { name: '36-45 anos', value: 0, color: '#f59e0b' },
          { name: '46+ anos', value: 0, color: '#ef4444' }
        ];
      }

      // Simulação de faixas etárias baseada no ID do lead (como exemplo)
      // Em um sistema real, isso viria de um campo específico da tabela de leads
      const ageGroups = { '18-25': 0, '26-35': 0, '36-45': 0, '46+': 0 };
      
      filteredLeads.forEach(lead => {
        // Simulação baseada no ID para demonstração
        // Em produção, substituir por um campo real de idade/nascimento
        const idLastDigit = parseInt(lead.id.toString().slice(-1));
        if (idLastDigit <= 2) ageGroups['18-25']++;
        else if (idLastDigit <= 5) ageGroups['26-35']++;
        else if (idLastDigit <= 7) ageGroups['36-45']++;
        else ageGroups['46+']++;
      });

      return [
        { 
          name: '18-25 anos', 
          value: Math.round((ageGroups['18-25'] / total) * 100), 
          color: '#3b82f6' 
        },
        { 
          name: '26-35 anos', 
          value: Math.round((ageGroups['26-35'] / total) * 100), 
          color: '#10b981' 
        },
        { 
          name: '36-45 anos', 
          value: Math.round((ageGroups['36-45'] / total) * 100), 
          color: '#f59e0b' 
        },
        { 
          name: '46+ anos', 
          value: Math.round((ageGroups['46+'] / total) * 100), 
          color: '#ef4444' 
        }
      ];
    }, [filteredLeads]);

  const availableEtiquetas = useMemo(() => {
    const etiquetasSet = new Set<string>();
    leads.forEach(lead => {
      if (lead.etapaEtiquetas && lead.etapaEtiquetas.trim()) {
        etiquetasSet.add(lead.etapaEtiquetas.trim());
      }
    });
    return Array.from(etiquetasSet).sort();
  }, [leads]);

  const updateLeadStatus = async (leadId: string, newStatus: Lead['status']) => {
    setLeads(prevLeads =>
      prevLeads.map(lead => 
        lead.id === leadId ? { ...lead, status: newStatus } : lead
      )
    );
    
    if (currentClient) {
      try {
        // Atualizar apenas o lead específico no Supabase
        const leadToUpdate = leads.find(lead => lead.id === leadId);
        if (leadToUpdate && leadToUpdate.id) {
          await supabaseService.updateLeadForClient(currentClient.id, leadToUpdate.id, { status: newStatus });
          console.log('Status do lead atualizado no Supabase');
        }
      } catch (error) {
        console.error('Erro ao atualizar status do lead no Supabase:', error);
      }
    }
  };

  // Função para limpar duplicidades de etiquetas
  const cleanDuplicates = async () => {
    try {
      setIsLoading(true);
      const result = await clientDataService.cleanAllDuplicates();
      
      if (result.totalDuplicates > 0) {
        // Recarregar dados após limpeza
        await loadSheetsData();
        console.log(`✅ Limpeza concluída! ${result.cleaned} leads limpos, ${result.totalDuplicates} duplicatas removidas.`);
      } else {
        console.log('✅ Nenhuma duplicata encontrada para remoção.');
      }
    } catch (error) {
      console.error('Erro ao limpar duplicidades:', error);
      console.log('❌ Erro ao limpar duplicidades. Verifique o console para mais detalhes.');
    } finally {
      setIsLoading(false);
    }
  };

  // Função para verificar duplicidades
  const checkDuplicates = () => {
    try {
      const duplicates = clientDataService.checkAllDuplicates();
      
      if (duplicates.length > 0) {
        const totalDuplicates = duplicates.reduce((sum, item) => sum + item.duplicates, 0);
              console.log(`🔍 Encontradas ${duplicates.length} leads com duplicatas (total: ${totalDuplicates} duplicatas)`);
      console.log('Duplicatas encontradas:', duplicates);
    } else {
      console.log('✅ Nenhuma duplicata encontrada!');
      }
    } catch (error) {
      console.error('Erro ao verificar duplicidades:', error);
      console.log('❌ Erro ao verificar duplicatas.');
    }
  };

  // Função para controlar sincronização automática
  const toggleAutoSync = () => {
    if (clientDataService.isAutoSyncActive()) {
      clientDataService.stopAutoSync();
      console.log('⏹️ Sincronização automática parada');
    } else {
      clientDataService.startAutoSync(10000); // 10 segundos
      console.log('🚀 Sincronização automática iniciada (a cada 10 segundos)');
    }
  };

  // Função para sincronização manual imediata
  const syncNow = async () => {
    try {
      setIsLoading(true);
      await loadSheetsData();
      console.log('✅ Sincronização manual concluída!');
    } catch (error) {
      console.error('Erro na sincronização manual:', error);
      console.log('❌ Erro na sincronização manual');
    } finally {
      setIsLoading(false);
    }
  };

  // Função para obter status da sincronização
  const getSyncStatus = () => {
    const status = clientDataService.getSyncStatus();
    const message = status.isActive 
      ? `🟢 Ativa - Última: ${new Date(status.lastSync).toLocaleTimeString('pt-BR')}`
      : '🔴 Parada';
    console.log(`📊 Status da Sincronização:\n${message}`);
  };

  const addInteraction = async (leadId: string, interaction: Omit<Interaction, 'id' | 'leadId'>) => {
    const newInteraction: Interaction = {
      ...interaction,
      id: Date.now().toString(),
      leadId
    };
    
    const updatedLeads = leads.map(lead => 
      lead.id === leadId 
        ? { ...lead, interactions: [...lead.interactions, newInteraction] }
        : lead
    );
    setLeads(updatedLeads);
    
    if (currentClient) {
      try {
        // Adicionar interação diretamente no Supabase
        await supabaseService.addInteractionForClient(currentClient.id, newInteraction);
        console.log('Interação adicionada no Supabase');
      } catch (error) {
        console.error('Erro ao adicionar interação no Supabase:', error);
      }
    }
  };

  const handleDatePreset = (preset: string) => {
    const today = new Date();
    let start = new Date();
    
    switch (preset) {
      case '7days':
        start.setDate(today.getDate() - 7);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
        break;
      case '14days':
        start.setDate(today.getDate() - 14);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
        break;
      case '28days':
        start.setDate(today.getDate() - 28);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
        break;
      case 'thismonth':
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
        break;
      case 'clear':
        setStartDate('');
        setEndDate('');
        break;
    }
  };

  const handleOrigemClick = (origem: string) => {
    // origem aqui é o nome mapeado (ex: "Facebook", "Planilha", "Google")
    // Precisamos converter para o nome original para o filtro funcionar
    const originalOrigem = getOriginalOrigemName(origem);
    
    if (selectedOrigemFilter === originalOrigem) {
      setSelectedOrigemFilter('');
    } else {
      setSelectedOrigemFilter(originalOrigem);
    }
  };

  // Se não está autenticado, mostrar tela de login
  if (!authState.isAuthenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/20 to-indigo-50/30">
      <div className="container mx-auto px-6 py-8 space-y-8">
        {/* Client Selector */}
        <ClientSelector 
          currentClient={currentClient}
          onClientChange={handleClientChange}
          onLogout={handleLogout}
        />

        {/* Mostrar conteúdo apenas se há um cliente selecionado */}
        {currentClient ? (
          <>
            {/* Header */}
            <div className="mb-10">
              <div className="flex items-center justify-between mb-8">
                <div className="space-y-4">
                  <h1 className="text-6xl font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent tracking-tight">
                    CRM BRB
                  </h1>
                  <p className="text-xl text-gray-600 font-medium">
                    Agência Digital - Gestão Inteligente de Leads
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-lg"></div>
                      Sistema Online
                    </div>
                    <span>•</span>
                    <span className="font-medium">Cliente: {currentClient?.nome}</span>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-4 bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-gray-200/50 shadow-lg">
                    <input
                      type="checkbox"
                      id="autoRefresh"
                      checked={autoRefresh}
                      onChange={(e) => setAutoRefresh(e.target.checked)}
                      className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded-lg focus:ring-blue-500 focus:ring-2 focus:ring-offset-2"
                    />
                    <label htmlFor="autoRefresh" className="text-sm font-semibold text-gray-700">
                      Atualização automática
                    </label>
                  </div>
                  <Button 
                    variant="outline"
                    onClick={loadSheetsData}
                    disabled={isLoading}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 px-8 py-3 text-lg font-semibold rounded-2xl"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-5 h-5 mr-3" />
                    )}
                    Atualizar
                  </Button>
                </div>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
              <TabsList className="grid w-full grid-cols-4 lg:w-[700px] bg-gray-100/80 backdrop-blur-sm p-2 rounded-2xl border border-gray-200/50">
                <TabsTrigger 
                  value="dashboard" 
                  className="data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-lg rounded-xl px-6 py-3 font-semibold transition-all duration-300 hover:bg-white/50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    Dashboard
                  </div>
                </TabsTrigger>
                <TabsTrigger 
                  value="leads" 
                  className="data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-lg rounded-xl px-6 py-3 font-semibold transition-all duration-300 hover:bg-white/50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    Lista de Leads
                  </div>
                </TabsTrigger>
                <TabsTrigger 
                  value="kanban" 
                  className="data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-lg rounded-xl px-6 py-3 font-semibold transition-all duration-300 hover:bg-white/50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    Kanban
                  </div>
                </TabsTrigger>
                <TabsTrigger 
                  value="analytics" 
                  className="data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-lg rounded-xl px-6 py-3 font-semibold transition-all duration-300 hover:bg-white/50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    Analytics
                  </div>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard" className="space-y-6">
                {/* Filtros */}
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                    <div className="flex flex-1 gap-4">
                      <div className="relative flex-1 max-w-md group">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors duration-200" />
                        <Input
                          placeholder="Buscar leads por nome, telefone ou origem..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-12 pr-4 py-3 bg-white/80 backdrop-blur-sm border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:bg-white hover:border-gray-300"
                        />
                      </div>
                      <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-3 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:bg-white hover:border-gray-300 font-medium"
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
                          className="flex items-center gap-2 cursor-pointer bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200 transition-colors duration-200 px-4 py-2 rounded-xl font-medium"
                          onClick={() => setSelectedOrigemFilter('')}
                        >
                          <Megaphone className="w-4 h-4" />
                          Origem: {mapOrigemName(selectedOrigemFilter)}
                          <span className="text-blue-600 hover:text-blue-800 ml-2">✕</span>
                        </Badge>
                      )}
                    </div>
                  </div>
                  <DateRangeFilter
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onPresetSelect={handleDatePreset}
                  />
                </div>

                {/* Stats Cards (layout original) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card className="group relative overflow-hidden border-0 shadow-xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                      <CardTitle className="text-sm font-semibold text-blue-100">
                        Total de Leads
                      </CardTitle>
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <Users className="h-5 w-5 text-white" />
                      </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <div className="text-3xl font-bold mb-1">{stats.totalLeads}</div>
                      <p className="text-sm text-blue-100 font-medium">Cliente: {currentClient?.nome}</p>
                      <div className="mt-3 w-full bg-white/20 rounded-full h-1">
                        <div className="bg-white h-1 rounded-full transition-all duration-500" style={{ width: '100%' }}></div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden border-0 shadow-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-green-600 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                      <CardTitle className="text-sm font-semibold text-emerald-100">
                        Novos Leads
                      </CardTitle>
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <UserPlus className="h-5 w-5 text-white" />
                      </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <div className="text-3xl font-bold mb-1">{stats.novosLeads}</div>
                      <p className="text-sm text-emerald-100 font-medium">Leads sem etiquetas</p>
                      <div className="mt-3 w-full bg-white/20 rounded-full h-1">
                        <div className="bg-white h-1 rounded-full transition-all duration-500" style={{ width: `${stats.totalLeads > 0 ? (stats.novosLeads / stats.totalLeads) * 100 : 0}%` }}></div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden border-0 shadow-xl bg-gradient-to-br from-violet-500 via-violet-600 to-purple-600 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                      <CardTitle className="text-sm font-semibold text-violet-100">
                        Qualificados
                      </CardTitle>
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <Target className="h-5 w-5 text-white" />
                      </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <div className="text-3xl font-bold mb-1">{stats.leadsQualificados}</div>
                      <p className="text-sm text-violet-100 font-medium">{stats.totalLeads > 0 ? ((stats.leadsQualificados / stats.totalLeads) * 100).toFixed(1) : 0}% do total</p>
                      <div className="mt-3 w-full bg-white/20 rounded-full h-1">
                        <div className="bg-white h-1 rounded-full transition-all duration-500" style={{ width: `${stats.totalLeads > 0 ? (stats.leadsQualificados / stats.totalLeads) * 100 : 0}%` }}></div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden border-0 shadow-xl bg-gradient-to-br from-orange-500 via-orange-600 to-red-500 text-white transform transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                      <CardTitle className="text-sm font-semibold text-orange-100">
                        Taxa Conversão
                      </CardTitle>
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <TrendingUp className="h-5 w-5 text-white" />
                      </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <div className="text-3xl font-bold mb-1">{stats.taxaConversao.toFixed(1)}%</div>
                      <p className="text-sm text-orange-100 font-medium">Negócios Fechados</p>
                      <div className="mt-3 w-full bg-white/20 rounded-full h-1">
                        <div className="bg-white h-1 rounded-full transition-all duration-500" style={{ width: `${Math.min(stats.taxaConversao, 100)}%` }}></div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Gráficos Principais (layout original) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Gráfico de Origem dos Leads */}
                  <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-blue-50/30 hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02]">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Megaphone className="w-5 h-5 text-blue-600" />
                            </div>
                            Origem dos Leads
                          </CardTitle>
                          <p className="text-sm text-gray-600 mt-2">Clique nas fatias para filtrar por origem</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            {stats.totalLeads}
                          </div>
                          <div className="text-xs text-gray-500">Total de Leads</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={origemChartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ origem, percentage }) => `${origem} (${percentage}%)`}
                            outerRadius={90}
                            fill="#8884d8"
                            dataKey="count"
                            onClick={(data) => handleOrigemClick(data.origem)}
                            style={{ cursor: 'pointer' }}
                          >
                            {origemChartData.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={selectedOrigemFilter === entry.origem ? '#ff6b6b' : COLORS[index % COLORS.length]} 
                              />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'rgba(255, 255, 255, 0.95)',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                              padding: '12px'
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Taxa de Conversão - 4 Semanas */}
                  <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-emerald-50/30 hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02]">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-3">
                            <div className="p-2 bg-emerald-100 rounded-lg">
                              <TrendingUp className="w-5 h-5 text-emerald-600" />
                            </div>
                            Taxa de Conversão - 4 Semanas
                          </CardTitle>
                          <p className="text-sm text-gray-600 mt-2">
                            Baseado na etiqueta
                            {currentClient?.etiquetasConversao && currentClient.etiquetasConversao.length > 0
                              ? ` "${currentClient.etiquetasConversao.join('" e "')}"`
                              : ' "fechado" e "negocio fechado"'}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-emerald-600">
                            {weeklyConversionData.length > 0 ? weeklyConversionData[weeklyConversionData.length - 1]?.taxa || 0 : 0}%
                          </div>
                          <div className="text-sm text-gray-600 font-medium">Taxa Atual</div>
                          <div className="text-xs text-gray-500">→ Estável</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={weeklyConversionData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.3} vertical={false} />
                          <XAxis dataKey="periodo" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280', fontWeight: 500 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280', fontWeight: 500 }} dx={10} domain={[0, 'dataMax + 5']} tickFormatter={(v) => `${v}%`} />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'rgba(255, 255, 255, 0.95)',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                              padding: '12px'
                            }}
                          />
                          <Area type="monotone" dataKey="taxa" stroke="transparent" fill="#10b981" fillOpacity={0.1} />
                          <Line type="monotone" dataKey="taxa" stroke="#10b981" strokeWidth={4} strokeLinecap="round" />
                        </LineChart>
                      </ResponsiveContainer>
                      
                      {/* Cards das semanas */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                        {weeklyConversionData.map((week, index) => (
                          <div key={index} className="group bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105">
                            <div className="text-center">
                              <div className={`text-xl font-bold ${week.taxa > 0 ? 'text-emerald-600' : 'text-gray-500'}`}>
                                {week.taxa}%
                              </div>
                              <div className="text-xs text-gray-600 mb-2 font-medium">{week.periodo}</div>
                              <div className="text-sm text-gray-700 font-medium">{week.total} leads</div>
                              {week.fechados > 0 && (
                                <div className="text-xs text-emerald-600 mt-1 font-medium">+{week.fechados} fechados</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Leads Recentes */}
                <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-slate-50/50 hover:shadow-2xl transition-all duration-300">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Bell className="w-5 h-5 text-blue-600" />
                        </div>
                        Leads Recentes
                      </CardTitle>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-600">
                          {filteredLeads.slice(0, 5).length}
                        </div>
                        <div className="text-xs text-gray-500">Últimos 5 leads</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {filteredLeads.slice(0, 5).map((lead, index) => (
                        <div key={lead.id} className="group/item relative overflow-hidden bg-gradient-to-r from-slate-50 via-blue-50/30 to-indigo-50/20 rounded-xl border border-gray-200/50 p-4 hover:shadow-md transition-all duration-300 transform hover:scale-[1.02]">
                          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-indigo-500/5 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300"></div>
                          <div className="relative z-10 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                  {lead.nome.charAt(0).toUpperCase()}
                                </div>
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                              </div>
                              <div className="space-y-1">
                                <h4 className="font-semibold text-gray-800 text-lg">{lead.nome}</h4>
                                <div className="flex items-center gap-3 text-sm text-gray-600">
                                  <span className="flex items-center gap-1">
                                    <Megaphone className="w-3 h-3" />
                                    {mapOrigemName(lead.origem)}
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {lead.data}
                                  </span>
                                </div>
                                {lead.campanha && (
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="bg-purple-100 text-purple-700 border-purple-200 text-xs font-medium">
                                      📢 {lead.campanha}
                                    </Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge 
                                variant="outline" 
                                className="bg-white/80 backdrop-blur-sm border-gray-300 text-gray-700 font-medium px-3 py-1"
                              >
                                {lead.etapaEtiquetas || 'Sem Etiqueta'}
                              </Badge>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => setSelectedLead(lead)}
                                className="bg-white/80 backdrop-blur-sm hover:bg-white text-gray-700 border border-gray-200 hover:border-blue-300 hover:text-blue-600 transition-all duration-200"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Ver detalhes
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {filteredLeads.length === 0 && (
                        <div className="text-center py-12">
                          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Users className="w-8 h-8 text-gray-400" />
                          </div>
                          <p className="text-gray-500 font-medium">Nenhum lead encontrado</p>
                          <p className="text-sm text-gray-400">Tente ajustar os filtros de busca</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="leads" className="space-y-6">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex flex-1 gap-4">
                      <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <Input
                          placeholder="Buscar por nome, telefone ou origem..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    {/* Botões de duplicatas removidos a pedido */}
                  </div>
                  
                  {/* Controles de Sincronização */}
                  {/* Controles de sincronização removidos a pedido */}
                  <div className="hidden" />
                  <DateRangeFilter
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onPresetSelect={handleDatePreset}
                  />
                </div>
                
                <LeadsList 
                  leads={filteredLeads}
                  onSelectLead={setSelectedLead}
                  onUpdateStatus={updateLeadStatus}
                  availableEtiquetas={availableEtiquetas}
                />
              </TabsContent>

              <TabsContent value="kanban">
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex flex-1 gap-4">
                      <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <Input
                          placeholder="Buscar leads..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>
                  <DateRangeFilter
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onPresetSelect={handleDatePreset}
                  />
                </div>
                
                <KanbanBoard 
                  leads={filteredLeads}
                  onUpdateStatus={updateLeadStatus}
                  onSelectLead={setSelectedLead}
                />
              </TabsContent>

              <TabsContent value="analytics" className="space-y-6">
                <div className="flex flex-col gap-4 mb-6">
                  <DateRangeFilter
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onPresetSelect={handleDatePreset}
                  />
                </div>

                

                                 {/* Funnel de Conversão Moderno */}
                 <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-slate-50/50 hover:shadow-2xl transition-all duration-300">
                   <CardHeader className="pb-6">
                     <div className="flex items-center justify-between">
                       <div>
                         <CardTitle className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                           <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white">
                             <Layers className="w-6 h-6" />
                           </div>
                           Funnel de Conversão
                         </CardTitle>
                         <p className="text-gray-600 mt-2 font-medium">Visualize onde os leads caem no processo de vendas</p>
                       </div>
                       <div className="text-right">
                         <div className="text-3xl font-bold text-blue-600">
                           {stats.totalLeads > 0 ? ((Math.floor(stats.totalLeads * (stats.taxaConversao / 100)) / stats.totalLeads) * 100).toFixed(1) : 0}%
                         </div>
                         <div className="text-sm text-gray-600 font-medium">Taxa Final</div>
                       </div>
                     </div>
                   </CardHeader>
                   <CardContent>
                     <div className="flex flex-col lg:flex-row gap-12">
                       {/* Funil */}
                       <div className="flex flex-col items-center space-y-6 flex-1">
                         {/* Etapa 1: Leads Recebidos */}
                         <div className="w-full max-w-4xl group/step">
                           <div className="relative overflow-hidden bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 rounded-2xl p-8 text-white text-center shadow-2xl transform transition-all duration-500 hover:scale-105">
                             <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/step:opacity-100 transition-opacity duration-300"></div>
                             <div className="relative z-10">
                               <div className="text-4xl font-bold mb-3">{stats.totalLeads}</div>
                               <div className="text-xl font-semibold mb-2">Leads Recebidos</div>
                               <div className="text-blue-100 font-medium">100% do total</div>
                             </div>
                             <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-0 h-0 border-l-12 border-r-12 border-t-12 border-transparent border-t-blue-600"></div>
                           </div>
                         </div>

                         {/* Etapa 2: Perdido */}
                         <div className="w-full max-w-3xl group/step">
                           <div className="relative overflow-hidden bg-gradient-to-r from-red-400 via-red-500 to-red-600 rounded-2xl p-6 text-white text-center shadow-2xl transform transition-all duration-500 hover:scale-105">
                             <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/step:opacity-100 transition-opacity duration-300"></div>
                             <div className="relative z-10">
                               <div className="text-3xl font-bold mb-2">{stats.leadsPerdidos}</div>
                               <div className="text-lg font-semibold mb-2">Perdido</div>
                               <div className="text-red-100 font-medium">{stats.totalLeads > 0 ? ((stats.leadsPerdidos / stats.totalLeads) * 100).toFixed(1) : 0}% do total</div>
                             </div>
                             <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-0 h-0 border-l-10 border-r-10 border-t-10 border-transparent border-t-red-600"></div>
                           </div>
                         </div>

                         {/* Etapa 3: Qualificados */}
                         <div className="w-full max-w-2xl group/step">
                           <div className="relative overflow-hidden bg-gradient-to-r from-violet-500 via-violet-600 to-purple-600 rounded-2xl p-6 text-white text-center shadow-2xl transform transition-all duration-500 hover:scale-105">
                             <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/step:opacity-100 transition-opacity duration-300"></div>
                             <div className="relative z-10">
                               <div className="text-3xl font-bold mb-2">{stats.leadsQualificados}</div>
                               <div className="text-lg font-semibold mb-2">Qualificados</div>
                               <div className="text-violet-100 font-medium">{stats.totalLeads > 0 ? ((stats.leadsQualificados / stats.totalLeads) * 100).toFixed(1) : 0}% do total</div>
                             </div>
                             <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-0 h-0 border-l-8 border-r-8 border-t-8 border-transparent border-t-purple-600"></div>
                           </div>
                         </div>

                         {/* Etapa 4: Pré Fechamento */}
                         <div className="w-full max-w-xl group/step">
                           <div className="relative overflow-hidden bg-gradient-to-r from-orange-500 via-orange-600 to-red-500 rounded-2xl p-6 text-white text-center shadow-2xl transform transition-all duration-500 hover:scale-105">
                             <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/step:opacity-100 transition-opacity duration-300"></div>
                             <div className="relative z-10">
                               <div className="text-3xl font-bold mb-2">{stats.leadsPreFechamento}</div>
                               <div className="text-lg font-semibold mb-2">Pré Fechamento</div>
                               <div className="text-orange-100 font-medium">{stats.totalLeads > 0 ? ((stats.leadsPreFechamento / stats.totalLeads) * 100).toFixed(1) : 0}% do total</div>
                             </div>
                             <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-0 h-0 border-l-6 border-r-6 border-t-6 border-transparent border-t-red-500"></div>
                           </div>
                         </div>

                         {/* Etapa 5: Fechados */}
                         <div className="w-full max-w-lg group/step">
                           <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 via-emerald-600 to-green-600 rounded-2xl p-6 text-white text-center shadow-2xl transform transition-all duration-500 hover:scale-105">
                             <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/step:opacity-100 transition-opacity duration-300"></div>
                             <div className="relative z-10">
                               <div className="text-3xl font-bold mb-2">{Math.floor(stats.totalLeads * (stats.taxaConversao / 100))}</div>
                               <div className="text-lg font-semibold mb-2">Fechados</div>
                               <div className="text-emerald-100 font-medium">{stats.taxaConversao.toFixed(1)}% do total</div>
                             </div>
                           </div>
                         </div>
                       </div>
                       
                       {/* Legenda */}
                       <div className="flex flex-col space-y-4 lg:w-80">
                         <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
                           <h4 className="font-bold text-gray-800 mb-4 text-lg">Significado das Cores:</h4>
                           <div className="space-y-4">
                             <div className="flex items-center gap-4 p-3 bg-blue-50 rounded-xl">
                               <div className="w-5 h-5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full shadow-md"></div>
                               <div>
                                 <span className="text-sm font-semibold text-gray-800">Todos os Leads</span>
                                 <p className="text-xs text-gray-600">Base inicial do funil</p>
                               </div>
                             </div>
                             <div className="flex items-center gap-4 p-3 bg-red-50 rounded-xl">
                               <div className="w-5 h-5 bg-gradient-to-r from-red-400 to-red-500 rounded-full shadow-md"></div>
                               <div>
                                 <span className="text-sm font-semibold text-gray-800">Perdidos</span>
                                 <p className="text-xs text-gray-600">Prazo, preço, região, etc.</p>
                               </div>
                             </div>
                             <div className="flex items-center gap-4 p-3 bg-violet-50 rounded-xl">
                               <div className="w-5 h-5 bg-gradient-to-r from-violet-500 to-purple-600 rounded-full shadow-md"></div>
                               <div>
                                 <span className="text-sm font-semibold text-gray-800">Em Negociação</span>
                                 <p className="text-xs text-gray-600">Leads qualificados</p>
                               </div>
                             </div>
                             <div className="flex items-center gap-4 p-3 bg-orange-50 rounded-xl">
                               <div className="w-5 h-5 bg-gradient-to-r from-orange-500 to-red-500 rounded-full shadow-md"></div>
                               <div>
                                 <span className="text-sm font-semibold text-gray-800">Fase Final</span>
                                 <p className="text-xs text-gray-600">Pré fechamento</p>
                               </div>
                             </div>
                             <div className="flex items-center gap-4 p-3 bg-emerald-50 rounded-xl">
                               <div className="w-5 h-5 bg-gradient-to-r from-emerald-500 to-green-600 rounded-full shadow-md"></div>
                               <div>
                                 <span className="text-sm font-semibold text-gray-800">Venda Concluída</span>
                                 <p className="text-xs text-gray-600">Negócio fechado</p>
                               </div>
                             </div>
                           </div>
                         </div>
                       </div>
                     </div>
                   </CardContent>
                 </Card>

                                 {/* Taxa de Conversão - 3 Meses */}
                 <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-emerald-50/30 hover:shadow-2xl transition-all duration-300">
                   <CardHeader className="pb-6">
                     <div className="flex items-center justify-between">
                       <div>
                         <CardTitle className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                           <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl text-white">
                             <TrendingUp className="w-6 h-6" />
                           </div>
                           Taxa de Conversão - 3 Meses
                         </CardTitle>
                         <p className="text-gray-600 mt-2 font-medium">
                           Baseado na etiqueta
                           {currentClient?.etiquetasConversao && currentClient.etiquetasConversao.length > 0
                             ? ` "${currentClient.etiquetasConversao.join('" e "')}"`
                             : ' "fechado" e "negocio fechado"'}
                         </p>
                       </div>
                       <div className="text-right">
                         <div className="text-3xl font-bold text-emerald-600">
                           {monthlyConversionData.length > 0 ? monthlyConversionData[monthlyConversionData.length - 1]?.taxa || 0 : 0}%
                         </div>
                         <div className="text-sm text-gray-600 font-medium">Taxa Atual</div>
                         <div className="text-xs text-gray-500">→ Estável</div>
                       </div>
                     </div>
                   </CardHeader>
                   <CardContent className="pt-0">
                     <ResponsiveContainer width="100%" height={300}>
                       <LineChart data={monthlyConversionData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                         <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.3} vertical={false} />
                         <XAxis dataKey="periodo" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280', fontWeight: 500 }} dy={10} />
                         <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280', fontWeight: 500 }} dx={10} domain={[0, 'dataMax + 5']} tickFormatter={(v) => `${v}%`} />
                         <Tooltip 
                           contentStyle={{
                             backgroundColor: 'rgba(255, 255, 255, 0.95)',
                             border: 'none',
                             borderRadius: '12px',
                             boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                             padding: '12px'
                           }}
                         />
                         <Area type="monotone" dataKey="taxa" stroke="transparent" fill="#10b981" fillOpacity={0.1} />
                         <Line type="monotone" dataKey="taxa" stroke="#10b981" strokeWidth={4} strokeLinecap="round" />
                       </LineChart>
                     </ResponsiveContainer>
                     
                     {/* Cards dos meses */}
                     <div className="grid grid-cols-3 gap-6 mt-8">
                       {monthlyConversionData.map((month, index) => (
                         <div key={index} className="group bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                           <div className="text-center">
                             <div className={`text-2xl font-bold ${month.taxa > 0 ? 'text-emerald-600' : 'text-gray-500'} mb-2`}>
                               {month.taxa}%
                             </div>
                             <div className="text-sm text-gray-600 mb-3 font-medium">{month.periodo}</div>
                             <div className="text-lg text-gray-700 font-semibold mb-2">{month.total} leads</div>
                             {month.fechados > 0 && (
                               <div className="text-sm text-emerald-600 font-medium">+{month.fechados} fechados</div>
                             )}
                             <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
                               <div 
                                 className="bg-gradient-to-r from-emerald-500 to-green-600 h-2 rounded-full transition-all duration-500" 
                                 style={{ width: `${month.total > 0 ? (month.fechados / month.total) * 100 : 0}%` }}
                               ></div>
                             </div>
                           </div>
                         </div>
                       ))}
                     </div>
                   </CardContent>
                 </Card>

                {/* Leads por Origem (existente) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-blue-50/30 hover:shadow-2xl transition-all duration-300">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Megaphone className="w-5 h-5 text-blue-600" />
                            </div>
                            Leads por Origem
                          </CardTitle>
                          <p className="text-sm text-gray-600 mt-1">Distribuição por canal de aquisição</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            {Object.values(stats.leadsPorOrigem).reduce((a, b) => a + b, 0)}
                          </div>
                          <div className="text-xs text-gray-500">Total</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {origemChartData.map((entry, index) => (
                          <div key={entry.origem} className="group/item relative p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 transition-all duration-300 hover:shadow-md">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded-full shadow-md ${index === 0 ? 'bg-blue-500' : index === 1 ? 'bg-emerald-500' : 'bg-purple-500'}`}></div>
                                <span className="text-sm font-semibold text-gray-800">{entry.origem}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="w-32 bg-gray-200 rounded-full h-3">
                                  <div 
                                    className="bg-gradient-to-r from-blue-500 to-indigo-500 h-3 rounded-full transition-all duration-500 shadow-sm"
                                    style={{ width: `${entry.percentage}%` }}
                                  ></div>
                                </div>
                                <span className="text-sm font-bold text-gray-700 min-w-[3rem] text-right">{entry.count}</span>
                              </div>
                            </div>
                            <div className="mt-2 text-xs text-gray-500 text-right font-medium">
                              {entry.percentage}% do total
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Segmentação por Demografia */}
                  <Card className="group border-0 shadow-xl bg-gradient-to-br from-white to-violet-50/30 hover:shadow-2xl transition-all duration-300">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-3">
                            <div className="p-2 bg-violet-100 rounded-lg">
                              <Users className="w-5 h-5 text-violet-600" />
                            </div>
                            Segmentação por Demografia
                          </CardTitle>
                          <p className="text-sm text-gray-600 mt-1">Distribuição por idade e gênero</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-violet-600">
                            {filteredLeads.length}
                          </div>
                          <div className="text-xs text-gray-500">Leads Filtrados</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={demographicData}
                            cx="50%"
                            cy="50%"
                            outerRadius={90}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, value }) => `${name}: ${value}%`}
                          >
                            {demographicData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'rgba(255, 255, 255, 0.95)',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                              padding: '12px'
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      
                      {/* Legenda das faixas etárias */}
                      <div className="mt-6 grid grid-cols-2 gap-3">
                        {demographicData.map((entry, index) => (
                          <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200">
                            <div className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: entry.color }}></div>
                            <div>
                              <div className="text-sm font-semibold text-gray-800">{entry.name}</div>
                              <div className="text-xs text-gray-600">{entry.value}%</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Building className="w-12 h-12 text-blue-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
              Selecione um Cliente
            </h2>
            <p className="text-lg text-gray-600 max-w-md mx-auto leading-relaxed">
              {authService.isAdmin() 
                ? 'Selecione ou crie um cliente para gerenciar seus leads e acompanhar o desempenho'
                : 'Selecione seu cliente para acessar o sistema e visualizar suas métricas'
              }
            </p>
            <div className="mt-8 w-16 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full mx-auto"></div>
          </div>
        )}

        {/* Importação via planilha desativada */}

        {/* Lead Details Modal */}
        {selectedLead && (
          <LeadDetails 
            lead={selectedLead}
            onClose={() => setSelectedLead(null)}
            onUpdateStatus={updateLeadStatus}
            availableEtiquetas={availableEtiquetas}
            currentClient={currentClient}
          />
        )}
      </div>
    </div>
  );
}
