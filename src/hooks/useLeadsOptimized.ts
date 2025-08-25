import { useMemo, useCallback } from 'react';
import { Lead } from '@/types/lead';
import { ClientConfig } from '@/services/clientDataService';

interface UseLeadsOptimizedProps {
  leads: Lead[];
  searchTerm: string;
  statusFilter: string;
  startDate: string;
  endDate: string;
  selectedOrigemFilter: string;
  currentClient: ClientConfig | null;
}

export const useLeadsOptimized = ({
  leads,
  searchTerm,
  statusFilter,
  startDate,
  endDate,
  selectedOrigemFilter,
  currentClient
}: UseLeadsOptimizedProps) => {
  
  // Cache para filtros aplicados
  const filteredLeads = useMemo(() => {
    let filtered = leads;
    
    // Aplicar filtros em ordem otimizada
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(lead => 
        lead.nome.toLowerCase().includes(searchLower) ||
        lead.telefone.includes(searchTerm) ||
        lead.origem.toLowerCase().includes(searchLower)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(lead => lead.etapaEtiquetas?.trim() === statusFilter);
    }

    if (selectedOrigemFilter) {
      if (selectedOrigemFilter === 'GOOGLE_GROUPED') {
        filtered = filtered.filter(lead => 
          lead.origem && lead.origem.trim() !== '' && lead.origem.toLowerCase() !== 'fb_ads'
        );
      } else if (selectedOrigemFilter === '') {
        filtered = filtered.filter(lead => !lead.origem || lead.origem.trim() === '');
      } else {
        filtered = filtered.filter(lead => lead.origem === selectedOrigemFilter);
      }
    }

    if (startDate || endDate) {
      filtered = filtered.filter(lead => {
        const leadDate = lead.data.split(' ')[0];
        const [day, month, year] = leadDate.split('/');
        const leadDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        if (startDate) {
          const startDateObj = new Date(startDate + 'T00:00:00');
          if (leadDateObj < startDateObj) return false;
        }
        
        if (endDate) {
          const endDateObj = new Date(endDate + 'T23:59:59');
          if (leadDateObj > endDateObj) return false;
        }
        
        return true;
      });
    }

    return filtered.sort((a, b) => {
      const dateA = a.data.split(' ')[0].split('/').reverse().join('-');
      const dateB = b.data.split(' ')[0].split('/').reverse().join('-');
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });
  }, [leads, searchTerm, statusFilter, startDate, endDate, selectedOrigemFilter]);

  // Cache para estatísticas
  const stats = useMemo(() => {
    const totalLeads = filteredLeads.length;
    const conversionTags = currentClient?.etiquetasConversao || [];

    // Otimizar cálculos com reduce
    const statsData = filteredLeads.reduce((acc, lead) => {
      const etiqueta = lead.etapaEtiquetas?.trim().toLowerCase() || '';
      
      // Novos leads
      if (!etiqueta) acc.novosLeads++;
      
      // Qualificados
      if (etiqueta.includes('qualificado') || etiqueta.includes('orçamento') || 
          etiqueta.includes('orçamentos') || etiqueta.includes('negociação')) {
        acc.leadsQualificados++;
      }
      
      // Perdidos
      if (etiqueta.includes('perdido')) {
        acc.leadsPerdidos++;
      }
      
      // Pré fechamento
      if (etiqueta.includes('pré fechamento') || etiqueta.includes('pre fechamento')) {
        acc.leadsPreFechamento++;
      }
      
      // Negócios fechados
      if (conversionTags.length > 0) {
        if (conversionTags.some(tag => etiqueta.includes(tag.toLowerCase()))) {
          acc.negociosFechados++;
        }
      } else {
        if (etiqueta.includes('fechado') || etiqueta.includes('negocio fechado') || 
            etiqueta.includes('venda concluida')) {
          acc.negociosFechados++;
        }
      }
      
      // Leads por origem
      acc.leadsPorOrigem[lead.origem] = (acc.leadsPorOrigem[lead.origem] || 0) + 1;
      
      return acc;
    }, {
      novosLeads: 0,
      leadsQualificados: 0,
      leadsPerdidos: 0,
      leadsPreFechamento: 0,
      negociosFechados: 0,
      leadsPorOrigem: {} as Record<string, number>
    });

    return {
      totalLeads,
      novosLeads: statsData.novosLeads,
      leadsQualificados: statsData.leadsQualificados,
      leadsPerdidos: statsData.leadsPerdidos,
      leadsPreFechamento: statsData.leadsPreFechamento,
      taxaConversao: totalLeads > 0 ? (statsData.negociosFechados / totalLeads) * 100 : 0,
      leadsPorOrigem: statsData.leadsPorOrigem,
    };
  }, [filteredLeads, currentClient]);

  // Funções memoizadas
  const mapOrigemName = useCallback((origem: string): string => {
    if (!origem || origem.trim() === '') return 'Sem Origem';
    return origem.trim().toLowerCase() === 'fb_ads' ? 'Facebook' : 'Google';
  }, []);

  const getOriginalOrigemName = useCallback((mappedName: string): string => {
    switch (mappedName) {
      case 'Facebook': return 'FB_Ads';
      case 'Sem Origem': return '';
      case 'Google': return 'GOOGLE_GROUPED';
      default: return mappedName;
    }
  }, []);

  return {
    filteredLeads,
    stats,
    mapOrigemName,
    getOriginalOrigemName
  };
};
