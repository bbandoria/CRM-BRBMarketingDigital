import { createClient } from '@supabase/supabase-js';

// Configuração temporária para desenvolvimento
// TODO: Mover para variáveis de ambiente em produção
const supabaseUrl = 'https://edsmxovrlppggjivqbtp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkc214b3ZybHBwZ2dqaXZxYnRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzgwNzQwMzIsImV4cCI6MjA1MzY1MDAzMn0.UudMKmO8Cq26IacbBmqs1Bq2LBtpomgPtAvXpPqMluw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Configurações para o banco multi-cliente
export const SUPABASE_CONFIG = {
  TABLES: {
    CLIENTS: 'clients',
    CLIENT_CONFIGS: 'client_configs'
  },
  
  // Função para gerar nomes de tabelas por cliente
  getClientTableName: (clientId: string, tableType: 'leads' | 'historico_etiquetas' | 'interactions') => {
    return `${tableType}_${clientId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
  },
  
  // Função para verificar se uma tabela de cliente existe
  getClientTableExists: async (clientId: string, tableType: 'leads' | 'historico_etiquetas' | 'interactions') => {
    const tableName = SUPABASE_CONFIG.getClientTableName(clientId, tableType);
    const { data, error } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .eq('table_name', tableName);
    
    return !error && data && data.length > 0;
  }
};
