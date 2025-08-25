import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, Plus, RefreshCw, Database, LogOut } from 'lucide-react';
import { ClientConfig } from '@/services/clientDataService';
import { authService } from '@/services/authService';
import { supabaseService } from '@/services/supabaseService';
import { supabase } from '@/config/supabase';

interface ClientSelectorProps {
  currentClient: ClientConfig | null;
  onClientChange: (client: ClientConfig) => void;
  onLogout: () => void;
}

export const ClientSelector: React.FC<ClientSelectorProps> = ({ 
  currentClient, 
  onClientChange, 
  onLogout 
}) => {
  const [clients, setClients] = useState<ClientConfig[]>([]);
  const [showNewClientDialog, setShowNewClientDialog] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientAccessKey, setNewClientAccessKey] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [initialSyncDone, setInitialSyncDone] = useState(false);
  
  const isAdmin = authService.isAdmin();

  // Carregar clientes do Supabase
  useEffect(() => {
    const loadClientsFromSupabase = async () => {
      try {
        setSyncing(true);
        setSyncMessage('Carregando clientes do Supabase...');
        
        // Buscar todos os clientes da tabela client_configs
        const { data, error } = await supabase
          .from('client_configs')
          .select('*')
          .order('client_name');
        
        if (error) {
          console.error('Erro ao carregar clientes do Supabase:', error);
          setSyncMessage('Erro ao carregar clientes');
          return;
        }

        // Converter dados do Supabase para ClientConfig
        const supabaseClients: ClientConfig[] = data.map(row => ({
          id: row.client_id,
          nome: row.client_name,
          accessKey: row.access_key,
          ultimaAtualizacao: row.updated_at || row.created_at,
          etiquetasConversao: row.conversion_tags || undefined
        }));

        setClients(supabaseClients);
        setSyncMessage('Clientes carregados com sucesso!');
        
        // Para clientes, tentar selecionar automaticamente o cliente correto
        if (!isAdmin && supabaseClients.length > 0) {
          const clientAccessKey = authService.getClientAccessKey();
          if (clientAccessKey) {
            // Buscar cliente válido baseado na validação do Supabase
            for (const client of supabaseClients) {
              try {
                const hasAccess = await authService.canAccessClient(client.id);
                if (hasAccess && !currentClient) {
                  console.log('Selecionando cliente automaticamente:', client.nome);
                  handleSelectClient(client);
                  break;
                }
              } catch (error) {
                console.error(`Erro ao validar acesso para cliente ${client.id}:`, error);
              }
            }
          }
        }
        
        setTimeout(() => setSyncMessage(''), 3000);
      } catch (error) {
        console.error('Erro ao carregar clientes:', error);
        setSyncMessage('Erro ao carregar clientes');
      } finally {
        setSyncing(false);
        setInitialSyncDone(true);
      }
    };
    
    loadClientsFromSupabase();
  }, [isAdmin, currentClient]);

  // Filtrar clientes baseado no tipo de usuário
  const getAvailableClients = async (): Promise<ClientConfig[]> => {
    if (isAdmin) {
      return clients; // Admin vê todos os clientes
    } else {
      // Cliente vê apenas clientes que correspondem à sua chave de acesso
      const clientAccessKey = authService.getClientAccessKey();
      if (!clientAccessKey) return [];

      // Filtrar clientes baseado na validação do Supabase
      const validClients: ClientConfig[] = [];
      
      for (const client of clients) {
        try {
          const hasAccess = await authService.canAccessClient(client.id);
          if (hasAccess) {
            validClients.push(client);
          }
        } catch (error) {
          console.error(`Erro ao validar acesso para cliente ${client.id}:`, error);
        }
      }
      
      return validClients;
    }
  };

  const [availableClients, setAvailableClients] = useState<ClientConfig[]>([]);

  // Atualizar clientes disponíveis quando a lista de clientes mudar
  useEffect(() => {
    const updateAvailableClients = async () => {
      const validClients = await getAvailableClients();
      setAvailableClients(validClients);
    };
    
    updateAvailableClients();
  }, [clients, isAdmin]);

  const handleCreateClient = async () => {
    if (!newClientName.trim()) return;
    
    try {
      setSyncing(true);
      setSyncMessage('Criando cliente no Supabase...');
      
      // Criar cliente diretamente no Supabase
      const newClientId = `client_${Date.now()}`;
      const { error } = await supabase
        .from('client_configs')
        .insert([{
          client_id: newClientId,
          client_name: newClientName.trim(),
          access_key: newClientAccessKey.trim() || undefined,
          leads_table: `leads_${newClientId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          historico_table: `historico_etiquetas_${newClientId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          interactions_table: `interactions_${newClientId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          conversion_tags: ['FECHADO', 'GANHO', 'CONCLUIDO']
        }]);

      if (error) {
        console.error('Erro ao criar cliente no Supabase:', error);
        setSyncMessage('Erro ao criar cliente');
        return;
      }

      // Criar tabelas para o novo cliente
      await supabaseService.createClientTables(newClientId, newClientName.trim());
      
      setSyncMessage('Cliente criado com sucesso!');
      
      // Recarregar lista de clientes
      const { data: newData } = await supabase
        .from('client_configs')
        .select('*')
        .order('client_name');
      
      if (newData) {
        const newClients: ClientConfig[] = newData.map(row => ({
          id: row.client_id,
          nome: row.client_name,
          accessKey: row.access_key,
          ultimaAtualizacao: row.updated_at || row.created_at
        }));
        setClients(newClients);
      }
      
      setNewClientName('');
      setNewClientAccessKey('');
      setShowNewClientDialog(false);
      
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      setSyncMessage('Erro ao criar cliente');
    } finally {
      setSyncing(false);
    }
  };

  const handleSelectClient = (client: ClientConfig) => {
    onClientChange(client);
  };
  
  const handleSyncClients = async () => {
    try {
      setSyncing(true);
      setSyncMessage('Recarregando clientes do Supabase...');
      
      // Recarregar clientes do Supabase
      const { data, error } = await supabase
        .from('client_configs')
        .select('*')
        .order('client_name');
      
      if (error) {
        console.error('Erro ao recarregar clientes:', error);
        setSyncMessage('Erro ao recarregar clientes');
        return;
      }

      const supabaseClients: ClientConfig[] = data.map(row => ({
        id: row.client_id,
        nome: row.client_name,
        accessKey: row.access_key,
        ultimaAtualizacao: row.updated_at || row.created_at,
        etiquetasConversao: row.conversion_tags || undefined
      }));

      setClients(supabaseClients);
      setSyncMessage('Clientes recarregados com sucesso!');
      
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      console.error('Erro ao recarregar clientes:', error);
      setSyncMessage('Erro ao recarregar clientes');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Seleção de Cliente
          </CardTitle>
          <Button variant="outline" size="sm" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {availableClients.length > 0 ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium">Clientes Disponíveis</h4>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSyncClients}
                disabled={syncing}
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${syncing ? 'animate-spin' : ''}`} />
                Recarregar
              </Button>
            </div>
            
            <div className="space-y-2">
              {availableClients.map((client) => (
                <div 
                  key={client.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    currentClient?.id === client.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleSelectClient(client)}
                >
                  <div className="font-medium">{client.nome}</div>
                  <div className="text-sm text-muted-foreground">
                    ID: {client.id}
                  </div>
                  {client.ultimaAtualizacao && (
                    <div className="text-xs text-muted-foreground">
                      Última atualização: {new Date(client.ultimaAtualizacao).toLocaleString('pt-BR')}
                    </div>
                  )}
                  {isAdmin && client.accessKey && (
                    <div className="text-xs text-blue-600">
                      Chave: {client.accessKey}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              {syncing ? 'Carregando clientes...' : 'Nenhum cliente disponível'}
            </p>
            {!syncing && isAdmin && (
              <Button onClick={() => setShowNewClientDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Criar Novo Cliente
              </Button>
            )}
          </div>
        )}
        
        {syncMessage && (
          <Alert className={`mt-2 ${syncMessage.includes('sucesso') ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
            <Database className="h-4 w-4 mr-2" />
            <AlertDescription>{syncMessage}</AlertDescription>
          </Alert>
        )}
      </CardContent>

      <Dialog open={showNewClientDialog} onOpenChange={setShowNewClientDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Cliente</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="clientName">Nome do Cliente</Label>
              <Input
                id="clientName"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Digite o nome do cliente"
              />
            </div>
            
            <div>
              <Label htmlFor="accessKey">Chave de Acesso (Opcional)</Label>
              <Input
                id="accessKey"
                value={newClientAccessKey}
                onChange={(e) => setNewClientAccessKey(e.target.value)}
                placeholder="Senha para acesso do cliente"
              />
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={handleCreateClient}
                disabled={!newClientName.trim() || syncing}
                className="flex-1"
              >
                {syncing ? 'Criando...' : 'Criar Cliente'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowNewClientDialog(false)}
                disabled={syncing}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
