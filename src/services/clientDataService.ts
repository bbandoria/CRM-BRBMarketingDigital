// Google Sheets integration disabled

export interface ClientConfig {
  id: string;
  nome: string;
  accessKey?: string; // Senha para clientes acessarem apenas seus dados
  sheetId?: string; // ID da planilha do Google Sheets para sync automático
  ultimaAtualizacao?: string;
  etiquetasConversao?: string[]; 
  historicoEtiquetasSheetId?: string; // ID da planilha de histórico de etiquetas
}

class ClientDataService {
  private readonly CLIENTS_KEY = 'crm_clients';
  private readonly CURRENT_CLIENT_KEY = 'crm_current_client';
  private readonly CLIENT_LEADS_PREFIX = 'crm_client_leads_';
  private readonly CLIENT_CONFIG_SHEET_ID_KEY = 'crm_client_config_sheet_id';
  private readonly DEFAULT_CONFIG_SHEET_ID = '1o0ugH_lzj3FKFqE4Pc3zHOnrcyshFXCVKzoBpSot0uo'; // ID da sua planilha de configuração
  
  constructor() {}

  getClients(): ClientConfig[] {
    try {
      const clients = localStorage.getItem(this.CLIENTS_KEY);
      return clients ? JSON.parse(clients) : [];
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      return [];
    }
  }

  async createNewClient(nome: string, accessKey?: string): Promise<ClientConfig> {
    const clients = this.getClients();
    
    // Verificar se já existe um cliente com o mesmo nome
    const existingClient = clients.find(client => client.nome.toLowerCase() === nome.toLowerCase());
    if (existingClient) {
      throw new Error('Já existe um cliente com este nome');
    }

    const newClient: ClientConfig = {
      id: `client_${Date.now()}`,
      nome,
      accessKey,
      ultimaAtualizacao: new Date().toISOString()
    };

    clients.push(newClient);
    localStorage.setItem(this.CLIENTS_KEY, JSON.stringify(clients));
    
    // Definir como cliente atual
    this.setCurrentClient(newClient.id);
    
    console.log('Novo cliente criado com sucesso:', newClient.nome);
    
    return newClient;
  }

  deleteClient(clientId: string): void {
    try {
      const clients = this.getClients();
      const updatedClients = clients.filter(client => client.id !== clientId);
      localStorage.setItem(this.CLIENTS_KEY, JSON.stringify(updatedClients));
      
      // Limpar dados do cliente
      localStorage.removeItem(`${this.CLIENT_LEADS_PREFIX}${clientId}`);
      
      // Se o cliente atual foi removido, limpar
      const currentClient = this.getCurrentClient();
      if (currentClient?.id === clientId) {
        localStorage.removeItem(this.CURRENT_CLIENT_KEY);
      }
      
      // Google Sheets sync disabled
    } catch (error) {
      console.error('Erro ao excluir cliente:', error);
    }
  }

  getCurrentClient(): ClientConfig | null {
    try {
      const clients = this.getClients();
      const currentClientId = localStorage.getItem(this.CURRENT_CLIENT_KEY);
      
      if (!currentClientId) return null;
      
      return clients.find(client => client.id === currentClientId) || null;
    } catch (error) {
      console.error('Erro ao carregar cliente atual:', error);
      return null;
    }
  }

  setCurrentClient(clientId: string): void {
    localStorage.setItem(this.CURRENT_CLIENT_KEY, clientId);
  }

  updateClientSheetId(clientId: string, sheetId: string): void {
    const clients = this.getClients();
    const clientIndex = clients.findIndex(client => client.id === clientId);
    
    if (clientIndex !== -1) {
      clients[clientIndex].sheetId = sheetId;
      clients[clientIndex].ultimaAtualizacao = new Date().toISOString();
      localStorage.setItem(this.CLIENTS_KEY, JSON.stringify(clients));
      
      // Google Sheets sync disabled
    }
  }

  // Gerenciamento de leads por cliente
  saveClientLeads(clientId: string, leads: any[]): void {
    try {
      localStorage.setItem(`${this.CLIENT_LEADS_PREFIX}${clientId}`, JSON.stringify(leads));
      
      // Atualizar timestamp do cliente
      const clients = this.getClients();
      const clientIndex = clients.findIndex(client => client.id === clientId);
      if (clientIndex !== -1) {
        clients[clientIndex].ultimaAtualizacao = new Date().toISOString();
        localStorage.setItem(this.CLIENTS_KEY, JSON.stringify(clients));
      }
    } catch (error) {
      console.error('Erro ao salvar leads do cliente:', error);
    }
  }

  getClientLeads(clientId: string): any[] {
    try {
      const leads = localStorage.getItem(`${this.CLIENT_LEADS_PREFIX}${clientId}`);
      return leads ? JSON.parse(leads) : [];
    } catch (error) {
      console.error('Erro ao carregar leads do cliente:', error);
      return [];
    }
  }

  // Métodos para sincronização com Google Sheets (desativados)
  setClientConfigSheetId(_sheetId: string): void {}

  getClientConfigSheetId(): string | null {
    return null;
  }

  // Exportar clientes locais para Google Sheets usando Web App
  async exportClientsToGoogleSheets(_sheetId: string): Promise<boolean> { return false; }

  // Sincronizar clientes para o Google Sheets
  async syncClientsToGoogleSheets(): Promise<boolean> { return false; }

  // Recuperar clientes do Google Sheets
  async syncClientsFromGoogleSheets(): Promise<boolean> { return false; }

  // Converter CSV da planilha para objetos ClientConfig
  private parseClientConfigCSV(csvText: string): ClientConfig[] {
    try {
      const lines = csvText.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        console.log('Planilha vazia ou sem dados válidos');
        return [];
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      console.log('Cabeçalhos encontrados na planilha:', headers);
      
      const clients: ClientConfig[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = this.parseCSVLine(lines[i]);
        console.log(`Linha ${i} da planilha:`, values);
        
        if (values.length === 0 || !values[0]) continue;

        // Usar método que trata etiquetasConversao corretamente
        const client = this.importClientFromSheet(values, headers, i);
        clients.push(client);
      }

      return clients;
    } catch (error) {
      console.error('Erro ao analisar CSV de configuração de clientes:', error);
      return [];
    }
  }

  // Parse de linha CSV
  private parseCSVLine(line: string): string[] {
    const values: string[] = [];
    let inQuotes = false;
    let value = '';
    for (const char of line) {
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            values.push(value.trim());
            value = '';
        } else {
            value += char;
        }
    }
    values.push(value.trim());
    return values;
  }

  // Método para configurar planilha de configuração a partir de URL
  setClientConfigSheetFromUrl(url: string): string | null {
    const sheetId = this.extractSheetIdFromUrl(url);
    if (sheetId) {
      this.setClientConfigSheetId(sheetId);
      console.log('ID da planilha de configuração definido a partir da URL:', sheetId);
    }
    return sheetId;
  }

  // Extrair ID da planilha de diferentes formatos de URL
  private extractSheetIdFromUrl(url: string): string | null {
    console.log('Extraindo ID da URL:', url);
    
    // Padrão 1: /spreadsheets/d/{ID}/
    let match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match) {
      console.log('ID extraído (padrão 1):', match[1]);
      return match[1];
    }
    
    // Padrão 2: id={ID}
    match = url.match(/[?&]id=([a-zA-Z0-9-_]+)/);
    if (match) {
      console.log('ID extraído (padrão 2):', match[1]);
      return match[1];
    }
    
    // Se já é apenas o ID
    if (/^[a-zA-Z0-9-_]+$/.test(url.trim())) {
      console.log('URL já é um ID:', url.trim());
      return url.trim();
    }
    
    console.log('Não foi possível extrair ID da URL');
    return null;
  }

  // Método para inicializar e sincronizar clientes quando uma planilha é configurada
  async initializeWithConfigSheet(url: string): Promise<{ success: boolean; message: string }> {
    try {
      console.log('Inicializando com a planilha de configuração:', url);
      const sheetId = this.setClientConfigSheetFromUrl(url);
      
      if (!sheetId) {
        return { success: false, message: 'URL da planilha de configuração inválida.' };
      }

      const syncSuccess = await this.syncClientsFromGoogleSheets();
      if (!syncSuccess) {
        return { success: false, message: 'Falha ao sincronizar dados da planilha de configuração.' };
      }

      return { success: true, message: 'Clientes sincronizados com sucesso!' };
    } catch (error: any) {
      console.error('Erro ao inicializar com planilha de configuração:', error);
      return { success: false, message: error.message || 'Erro desconhecido' };
    }
  }

  private importClientFromSheet(values: string[], headers: string[], index: number): ClientConfig {
    const etiquetasIndex = headers.indexOf('etiquetasconversao');
    const etiquetasValue = etiquetasIndex > -1 ? values[etiquetasIndex] : undefined;
    
    const historicoIndex = headers.indexOf('historicoetiquetassheetid');
    const historicoValue = historicoIndex > -1 ? values[historicoIndex] : undefined;
    
    console.log(`[importClientFromSheet] Linha ${index}: Valor de 'etiquetasconversao' extraído:`, etiquetasValue);
    console.log(`[importClientFromSheet] Linha ${index}: Valor de 'historicoetiquetassheetid' extraído:`, historicoValue);

    const client: ClientConfig = {
      id: values[headers.indexOf('id')] || `client_${Date.now()}_${index}`,
      nome: values[headers.indexOf('nome')] || `Cliente ${index}`,
      accessKey: values[headers.indexOf('accesskey')] || undefined,
      sheetId: values[headers.indexOf('sheetid')] || undefined,
      etiquetasConversao: etiquetasValue ? etiquetasValue.split(',').map(t => t.trim()) : undefined,
      historicoEtiquetasSheetId: historicoValue || undefined,
      ultimaAtualizacao: values[headers.indexOf('ultimaatualizacao')] || new Date().toISOString()
    };
    console.log('[importClientFromSheet] Objeto cliente importado:', client);
    return client;
  }

  // Função para rastrear mudanças de etiquetas (otimizada)
  trackEtiquetaChange(leadId: string, etiquetaAnterior: string, etiquetaNova: string, motivo?: string, usuario: string = 'Sistema'): void {
    try {
      // Usar debounce para evitar múltiplas operações simultâneas
      if (this.trackEtiquetaTimeout) {
        clearTimeout(this.trackEtiquetaTimeout);
      }
      
      this.trackEtiquetaTimeout = setTimeout(() => {
        this._performEtiquetaChange(leadId, etiquetaAnterior, etiquetaNova, motivo, usuario);
      }, 100); // Reduzido para 100ms para resposta mais rápida
    } catch (error) {
      console.error('Erro ao rastrear mudança de etiqueta:', error);
    }
  }

  private trackEtiquetaTimeout: NodeJS.Timeout | null = null;

  private async _performEtiquetaChange(leadId: string, etiquetaAnterior: string, etiquetaNova: string, motivo?: string, usuario: string = 'Sistema'): Promise<void> {
    try {
      const leads = this.getAllLeads();
      const lead = leads.find(l => l.id === leadId);
      
      if (lead) {
        // Inicializar histórico se não existir
        if (!lead.etiquetaHistory) {
          lead.etiquetaHistory = [];
        }

        // Determinar a etiqueta anterior real
        let etiquetaAnteriorReal = etiquetaAnterior;
        
        // Se é a primeira entrada no histórico e o lead já tem etiqueta, usar a etiqueta atual
        if (lead.etiquetaHistory.length === 0 && lead.etapaEtiquetas && lead.etapaEtiquetas.trim() !== '') {
          etiquetaAnteriorReal = lead.etapaEtiquetas;
          console.log(`[Etiqueta] Primeira etiqueta detectada: ${etiquetaAnteriorReal} → ${etiquetaNova}`);
        }
        
        // Normalizar valores para evitar variações
        const etiquetaAnteriorNorm = (etiquetaAnterior || '').trim();
        const etiquetaNovaNorm = (etiquetaNova || '').trim();

        // Ignorar se não há mudança real
        if (etiquetaAnteriorNorm.toLowerCase() === etiquetaNovaNorm.toLowerCase()) {
          console.log(`[Etiqueta] Nenhuma mudança real detectada para ${leadId} ("${etiquetaAnteriorNorm}")`);
          return;
        }

        // Adicionar nova entrada no histórico
        const historyEntry = {
          id: `etiqueta_${Date.now()}`,
          historyId: `${leadId}-${Date.now()}`,
          leadId,
          nomeLead: lead.nome || `Lead ${leadId}`, // Nome do lead para identificação
          etiquetaAnterior: etiquetaAnteriorReal,
          etiquetaNova: etiquetaNovaNorm,
          data: new Date().toISOString(),
          usuario,
          motivo
        };

        lead.etiquetaHistory.push(historyEntry);

        // Atualizar a etiqueta atual do lead para refletir a mudança
        lead.etapaEtiquetas = etiquetaNovaNorm;
        
        // Verificar e remover duplicidades automaticamente
        this.removeDuplicateEtiquetas(leadId);
        
        // Salvar leads atualizados de forma assíncrona
        setTimeout(() => {
          this.saveAllLeads(leads);
        }, 100);
        
        // Sincronizar automaticamente com Google Sheets se configurado
        const currentClient = this.getCurrentClient();
        if (currentClient?.historicoEtiquetasSheetId) {
          try {
            await this.autoSyncEtiquetaHistory(leadId);
            console.log(`[Sync] Histórico sincronizado automaticamente para lead ${leadId}`);
          } catch (syncError) {
            console.error('Erro na sincronização automática:', syncError);
          }
        }
        
        console.log(`[Etiqueta] Histórico atualizado para lead ${leadId}: ${etiquetaAnteriorNorm} → ${etiquetaNovaNorm}`);
        
        // Disparar evento customizado para notificar mudanças
        window.dispatchEvent(new CustomEvent('etiquetaChanged', {
          detail: { leadId, etiquetaAnterior: etiquetaAnteriorReal, etiquetaNova, usuario }
        }));
      }
    } catch (error) {
      console.error('Erro ao rastrear mudança de etiqueta:', error);
    }
  }

  // Função para obter histórico de etiquetas de um lead
  getEtiquetaHistory(leadId: string): any[] {
    try {
      const leads = this.getAllLeads();
      const lead = leads.find(l => l.id === leadId);
      return lead?.etiquetaHistory || [];
    } catch (error) {
      console.error('Erro ao obter histórico de etiquetas:', error);
      return [];
    }
  }

  // Função para sincronizar histórico de etiquetas com Google Sheets
  async syncEtiquetaHistoryToSheets(_leadId: string): Promise<void> { return; }

  // Função para carregar histórico de etiquetas do Google Sheets
  async loadEtiquetaHistoryFromSheets(_leadId: string): Promise<any[]> { return []; }

  // Função para sincronizar automaticamente o histórico de etiquetas
  async autoSyncEtiquetaHistory(leadId: string): Promise<void> { console.log(`[AutoSync] Sheets desativado para lead ${leadId}`); }

  // Função para usar IndexedDB (mais rápido que localStorage)
  async initIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('CRM_EtiquetaHistory', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('etiquetaHistory')) {
          const store = db.createObjectStore('etiquetaHistory', { keyPath: 'id' });
          store.createIndex('leadId', 'leadId', { unique: false });
          store.createIndex('data', 'data', { unique: false });
        }
      };
    });
  }

  // Salvar histórico no IndexedDB
  async saveEtiquetaHistoryToIndexedDB(history: any[]): Promise<void> {
    try {
      const db = await this.initIndexedDB();
      const transaction = db.transaction(['etiquetaHistory'], 'readwrite');
      const store = transaction.objectStore('etiquetaHistory');
      
      for (const entry of history) {
        await store.put(entry);
      }
      
      console.log(`[IndexedDB] ${history.length} registros salvos`);
    } catch (error) {
      console.error('Erro ao salvar no IndexedDB:', error);
    }
  }

  // Carregar histórico do IndexedDB
  async loadEtiquetaHistoryFromIndexedDB(leadId: string): Promise<any[]> {
    try {
      const db = await this.initIndexedDB();
      const transaction = db.transaction(['etiquetaHistory'], 'readonly');
      const store = transaction.objectStore('etiquetaHistory');
      const index = store.index('leadId');
      
      const request = index.getAll(leadId);
      
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Erro ao carregar do IndexedDB:', error);
      return [];
    }
  }

  // Função auxiliar para obter todos os leads
  private getAllLeads(): any[] {
    const allLeads: any[] = [];
    const clients = this.getClients();
    
    clients.forEach(client => {
      const clientLeads = this.getClientLeads(client.id);
      allLeads.push(...clientLeads);
    });
    
    return allLeads;
  }

  // Função auxiliar para salvar todos os leads
  private saveAllLeads(leads: any[]): void {
    const clients = this.getClients();
    
    clients.forEach(client => {
      const clientLeads = leads.filter(lead => 
        this.getClientLeads(client.id).some(cl => cl.id === lead.id)
      );
      this.saveClientLeads(client.id, clientLeads);
    });
  }

  // Adicionar uma entrada de histórico ao lead e salvar localmente
  private addEtiquetaHistory(entry: any): void {
    try {
      const leads = this.getAllLeads();
      const lead = leads.find(l => l.id === entry.leadId);
      if (!lead) return;
      if (!Array.isArray(lead.etiquetaHistory)) {
        lead.etiquetaHistory = [];
      }
      // Evitar duplicação por etiqueta e timestamp (~1s)
      const exists = lead.etiquetaHistory.some((e: any) =>
        e.leadId === entry.leadId &&
        e.etiquetaNova === entry.etiquetaNova &&
        Math.abs(new Date(e.data).getTime() - new Date(entry.data).getTime()) < 1000
      );
      if (!exists) {
        lead.etiquetaHistory.push(entry);
        this.saveAllLeads(leads);
      }
    } catch (error) {
      console.error('Erro ao adicionar histórico local:', error);
    }
  }

  // Função para verificar e remover duplicidades de etiquetas
  removeDuplicateEtiquetas(leadId: string): void {
    try {
      const leads = this.getAllLeads();
      const lead = leads.find(l => l.id === leadId);
      
      if (lead && lead.etiquetaHistory && lead.etiquetaHistory.length > 0) {
        // Remover duplicidades baseado em timestamp, leadId e etiquetaNova
        const uniqueHistory = lead.etiquetaHistory.filter((entry, index, self) => {
          const duplicateIndex = self.findIndex(e => 
            e.leadId === entry.leadId && 
            e.etiquetaNova === entry.etiquetaNova &&
            Math.abs(new Date(e.data).getTime() - new Date(entry.data).getTime()) < 1000 // 1 segundo de tolerância
          );
          return duplicateIndex === index;
        });
        
        if (uniqueHistory.length !== lead.etiquetaHistory.length) {
          console.log(`[Duplicidades] Removidas ${lead.etiquetaHistory.length - uniqueHistory.length} entradas duplicadas para lead ${leadId}`);
          lead.etiquetaHistory = uniqueHistory;
          
          // Salvar leads atualizados
          setTimeout(() => {
            this.saveAllLeads(leads);
          }, 100);
        }
      }
    } catch (error) {
      console.error('Erro ao remover duplicidades de etiquetas:', error);
    }
  }

  // Função para verificar duplicidades em toda a base de dados
  checkAllDuplicates(): { leadId: string; duplicates: number; total: number }[] {
    try {
      const leads = this.getAllLeads();
      const duplicatesReport: { leadId: string; duplicates: number; total: number }[] = [];
      
      leads.forEach(lead => {
        if (lead.etiquetaHistory && lead.etiquetaHistory.length > 0) {
          const uniqueHistory = lead.etiquetaHistory.filter((entry, index, self) => {
            const duplicateIndex = self.findIndex(e => 
              e.leadId === entry.leadId && 
              e.etiquetaNova === entry.etiquetaNova &&
              Math.abs(new Date(e.data).getTime() - new Date(entry.data).getTime()) < 1000
            );
            return duplicateIndex === index;
          });
          
          const duplicates = lead.etiquetaHistory.length - uniqueHistory.length;
          if (duplicates > 0) {
            duplicatesReport.push({
              leadId: lead.id,
              duplicates,
              total: lead.etiquetaHistory.length
            });
          }
        }
      });
      
      return duplicatesReport;
    } catch (error) {
      console.error('Erro ao verificar duplicidades:', error);
      return [];
    }
  }

  // Função para limpar todas as duplicidades automaticamente
  async cleanAllDuplicates(): Promise<{ cleaned: number; totalDuplicates: number }> {
    try {
      const leads = this.getAllLeads();
      let totalDuplicates = 0;
      let cleaned = 0;
      
      leads.forEach(lead => {
        if (lead.etiquetaHistory && lead.etiquetaHistory.length > 0) {
          const originalLength = lead.etiquetaHistory.length;
          this.removeDuplicateEtiquetas(lead.id);
          const newLength = lead.etiquetaHistory.length;
          const duplicates = originalLength - newLength;
          
          if (duplicates > 0) {
            totalDuplicates += duplicates;
            cleaned++;
          }
        }
      });
      
      // Salvar todas as alterações
      this.saveAllLeads(leads);
      
      console.log(`[Limpeza] ${cleaned} leads limpos, ${totalDuplicates} duplicatas removidas`);
      return { cleaned, totalDuplicates };
    } catch (error) {
      console.error('Erro ao limpar duplicidades:', error);
      return { cleaned: 0, totalDuplicates: 0 };
    }
  }

  // Função para sincronização automática contínua
  private autoSyncInterval: NodeJS.Timeout | null = null;
  private lastSyncTimestamp: string = '';
  private isAutoSyncRunning: boolean = false;
  private readonly LAST_SYNCED_INDEX_KEY = 'crm_last_synced_index_by_lead';

  private loadLastSyncedIndexMap(): Record<string, number> {
    try {
      const raw = localStorage.getItem(this.LAST_SYNCED_INDEX_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }
  private saveLastSyncedIndexMap(map: Record<string, number>): void {
    try {
      localStorage.setItem(this.LAST_SYNCED_INDEX_KEY, JSON.stringify(map));
    } catch {}
  }
  private getLastSyncedIndex(leadId: string): number {
    const map = this.loadLastSyncedIndexMap();
    return map[leadId] ?? 0;
  }
  private setLastSyncedIndex(leadId: string, index: number): void {
    const map = this.loadLastSyncedIndexMap();
    map[leadId] = index;
    this.saveLastSyncedIndexMap(map);
  }

  // Iniciar sincronização automática
  startAutoSync(intervalMs: number = 10000): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
    }

    console.log(`[AutoSync] 🚀 Iniciando sincronização automática a cada ${intervalMs}ms`);
    
    this.autoSyncInterval = setInterval(async () => {
      try {
        if (this.isAutoSyncRunning) return;
        this.isAutoSyncRunning = true;
        await this.performAutoSync();
      } catch (error) {
        console.error('[AutoSync] ❌ Erro na sincronização automática:', error);
      } finally {
        this.isAutoSyncRunning = false;
      }
    }, intervalMs);
  }

  // Garante que a etiqueta atual da planilha principal esteja registrada no histórico
  private async ensureSheetEtiquetaRecorded(_leadId: string): Promise<void> { return; }

  // Parar sincronização automática
  stopAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
      console.log('[AutoSync] ⏹️ Sincronização automática parada');
    }
  }

  // Executar sincronização automática
  private async performAutoSync(): Promise<void> { return; }

  // Detectar mudanças de etiquetas entre leads locais e da planilha
  private detectEtiquetaChanges(localLeads: any[], sheetLeads: any[]): Array<{
    leadId: string;
    etiquetaAnterior: string;
    etiquetaNova: string;
    nomeLead: string;
  }> {
    const changes: Array<{
      leadId: string;
      etiquetaAnterior: string;
      etiquetaNova: string;
      nomeLead: string;
    }> = [];

    console.log(`[DetectChanges] 🔍 Comparando ${localLeads.length} leads locais com ${sheetLeads.length} leads da planilha`);

    sheetLeads.forEach(sheetLead => {
      // Tentar encontrar por ID primeiro, depois por nome
      let localLead = localLeads.find(l => l.id === sheetLead.id);
      
      if (!localLead) {
        localLead = localLeads.find(l => l.nome === sheetLead.nome);
      }
      
      if (localLead) {
        const localEtiqueta = (localLead.etapaEtiquetas || 'Sem Etiqueta').trim();
        const sheetEtiqueta = (sheetLead.etapaEtiquetas || 'Sem Etiqueta').trim();
        
        console.log(`[DetectChanges] 📊 Lead: ${localLead.nome} | Local: "${localEtiqueta}" | Planilha: "${sheetEtiqueta}"`);
        
        if (localEtiqueta.toLowerCase() !== sheetEtiqueta.toLowerCase()) {
          console.log(`[DetectChanges] 🔄 Mudança detectada: "${localEtiqueta}" → "${sheetEtiqueta}"`);
          changes.push({
            leadId: localLead.id,
            etiquetaAnterior: localEtiqueta,
            etiquetaNova: sheetEtiqueta,
            nomeLead: localLead.nome
          });
        }
      } else {
        console.log(`[DetectChanges] ⚠️ Lead não encontrado localmente: ${sheetLead.nome} (ID: ${sheetLead.id})`);
      }
    });

    console.log(`[DetectChanges] 📈 Total de mudanças detectadas: ${changes.length}`);
    return changes;
  }

  // Verificar se a sincronização automática está ativa
  isAutoSyncActive(): boolean {
    return this.autoSyncInterval !== null;
  }

  // Obter status da sincronização
  getSyncStatus(): {
    isActive: boolean;
    lastSync: string;
    nextSync: string;
  } {
    return {
      isActive: this.isAutoSyncActive(),
      lastSync: this.lastSyncTimestamp,
      nextSync: this.lastSyncTimestamp ? new Date(new Date(this.lastSyncTimestamp).getTime() + 10000).toISOString() : 'N/A'
    };
  }
}

export const clientDataService = new ClientDataService();
