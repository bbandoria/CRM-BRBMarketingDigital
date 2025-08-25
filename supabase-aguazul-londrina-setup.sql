-- =====================================================
-- CONFIGURAÇÃO DO CLIENTE AGUAZUL LONDRINA NO SUPABASE
-- =====================================================

-- 1. CRIAR TABELAS ESPECÍFICAS PARA AGUAZUL LONDRINA
-- =====================================================

-- Tabela de leads
CREATE TABLE leads_aguazullondrina_id (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  data TEXT NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT,
  origem TEXT,
  etapa_etiquetas TEXT,
  etapa_altas TEXT,
  cliente_local TEXT,
  campanha TEXT,
  conjunto TEXT,
  anuncio TEXT,
  media TEXT,
  ref TEXT,
  link_anuncio TEXT,
  dispositivo TEXT DEFAULT 'desktop',
  observacoes TEXT,
  status TEXT DEFAULT 'novo',
  ultima_interacao TEXT,
  proximo_followup TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de histórico de etiquetas
CREATE TABLE historico_etiquetas_aguazullondrina_id (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  history_id TEXT,
  lead_id UUID REFERENCES leads_aguazullondrina_id(id) ON DELETE CASCADE,
  nome_lead TEXT,
  etiqueta_anterior TEXT NOT NULL,
  etiqueta_nova TEXT NOT NULL,
  data TEXT NOT NULL,
  usuario TEXT NOT NULL,
  motivo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de interações
CREATE TABLE interactions_aguazullondrina_id (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads_aguazullondrina_id(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('call', 'email', 'meeting', 'note')),
  descricao TEXT NOT NULL,
  data TEXT NOT NULL,
  usuario TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. CRIAR ÍNDICES PARA PERFORMANCE
-- =====================================================

-- Índices para leads
CREATE INDEX idx_leads_aguazullondrina_id_data ON leads_aguazullondrina_id(data);
CREATE INDEX idx_leads_aguazullondrina_id_etapa_etiquetas ON leads_aguazullondrina_id(etapa_etiquetas);
CREATE INDEX idx_leads_aguazullondrina_id_status ON leads_aguazullondrina_id(status);
CREATE INDEX idx_leads_aguazullondrina_id_nome ON leads_aguazullondrina_id(nome);

-- Índices para histórico
CREATE INDEX idx_historico_aguazullondrina_id_lead_id ON historico_etiquetas_aguazullondrina_id(lead_id);
CREATE INDEX idx_historico_aguazullondrina_id_data ON historico_etiquetas_aguazullondrina_id(data);

-- Índices para interações
CREATE INDEX idx_interactions_aguazullondrina_id_lead_id ON interactions_aguazullondrina_id(lead_id);
CREATE INDEX idx_interactions_aguazullondrina_id_data ON interactions_aguazullondrina_id(data);

-- 3. CONFIGURAR POLÍTICAS DE SEGURANÇA (RLS)
-- =====================================================

-- Ativar RLS nas tabelas
ALTER TABLE leads_aguazullondrina_id ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_etiquetas_aguazullondrina_id ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions_aguazullondrina_id ENABLE ROW LEVEL SECURITY;

-- Políticas para leads
CREATE POLICY "Leads AGUAZUL LONDRINA - Select" ON leads_aguazullondrina_id
FOR SELECT USING (true);

CREATE POLICY "Leads AGUAZUL LONDRINA - Insert" ON leads_aguazullondrina_id
FOR INSERT WITH CHECK (true);

CREATE POLICY "Leads AGUAZUL LONDRINA - Update" ON leads_aguazullondrina_id
FOR UPDATE USING (true);

CREATE POLICY "Leads AGUAZUL LONDRINA - Delete" ON leads_aguazullondrina_id
FOR DELETE USING (true);

-- Políticas para histórico
CREATE POLICY "Historico AGUAZUL LONDRINA - Select" ON historico_etiquetas_aguazullondrina_id
FOR SELECT USING (true);

CREATE POLICY "Historico AGUAZUL LONDRINA - Insert" ON historico_etiquetas_aguazullondrina_id
FOR INSERT WITH CHECK (true);

CREATE POLICY "Historico AGUAZUL LONDRINA - Update" ON historico_etiquetas_aguazullondrina_id
FOR UPDATE USING (true);

-- Políticas para interações
CREATE POLICY "Interactions AGUAZUL LONDRINA - Select" ON interactions_aguazullondrina_id
FOR SELECT USING (true);

CREATE POLICY "Interactions AGUAZUL LONDRINA - Insert" ON interactions_aguazullondrina_id
FOR INSERT WITH CHECK (true);

CREATE POLICY "Interactions AGUAZUL LONDRINA - Update" ON interactions_aguazullondrina_id
FOR UPDATE USING (true);

-- 4. INSERIR CONFIGURAÇÃO DO CLIENTE
-- =====================================================

-- Inserir configuração do cliente AGUAZUL LONDRINA
INSERT INTO client_configs (
  client_id, 
  client_name, 
  access_key, 
  leads_table, 
  historico_table, 
  interactions_table, 
  conversion_tags
) VALUES (
  'aguazullondrina-id',                                    -- Novo ID do cliente
  'AGUAZUL LONDRINA',                                      -- Nome do cliente
  'LONDRINA',                                              -- Senha de acesso
  'leads_aguazullondrina_id',                             -- Tabela de leads
  'historico_etiquetas_aguazullondrina_id',               -- Tabela de histórico
  'interactions_aguazullondrina_id',                      -- Tabela de interações
  ARRAY['FECHADO', 'GANHO', 'CONCLUIDO', 'fechado', 'ganho', 'concluido'] -- Etiquetas de conversão
)
ON CONFLICT (client_id) DO UPDATE
SET
  client_name = EXCLUDED.client_name,
  access_key = EXCLUDED.access_key,
  leads_table = EXCLUDED.leads_table,
  historico_table = EXCLUDED.historico_table,
  interactions_table = EXCLUDED.interactions_table,
  conversion_tags = EXCLUDED.conversion_tags,
  updated_at = NOW();

-- 5. VERIFICAR CONFIGURAÇÃO
-- =====================================================

-- Verificar se tudo foi criado corretamente
SELECT 
  client_id,
  client_name,
  access_key,
  leads_table,
  historico_table,
  interactions_table,
  conversion_tags
FROM client_configs 
WHERE client_id = 'aguazullondrina-id';

-- Verificar se as tabelas existem
SELECT table_name 
FROM information_schema.tables 
WHERE table_name IN (
  'leads_aguazullondrina_id',
  'historico_etiquetas_aguazullondrina_id',
  'interactions_aguazullondrina_id'
);

-- Verificar estrutura das tabelas
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'leads_aguazullondrina_id'
ORDER BY ordinal_position;

-- 6. MIGRAR DADOS EXISTENTES (OPCIONAL)
-- =====================================================

-- Se você quiser migrar dados da planilha antiga, execute:
-- (Substitua 'dados_da_planilha' pelos dados reais)

-- INSERT INTO leads_aguazullondrina_id (data, nome, telefone, origem, etapa_etiquetas, ...)
-- SELECT data, nome, telefone, origem, etapa_etiquetas, ... FROM 'dados_da_planilha';

-- 7. TESTAR ACESSO
-- =====================================================

-- Testar se o cliente pode ser acessado
SELECT COUNT(*) as total_leads FROM leads_aguazullondrina_id;
SELECT COUNT(*) as total_historico FROM historico_etiquetas_aguazullondrina_id;
SELECT COUNT(*) as total_interactions FROM interactions_aguazullondrina_id;

-- Verificar políticas RLS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename LIKE '%aguazullondrina_id%';

-- 8. CRIAR TRIGGER PARA REGISTRAR MUDANÇAS DE ETIQUETAS AUTOMATICAMENTE
-- =====================================================

-- Função para registrar mudanças de etiquetas
CREATE OR REPLACE FUNCTION log_etiqueta_change_aguazul()
RETURNS TRIGGER AS $$
BEGIN
  -- Se a etiqueta foi alterada
  IF OLD.etapa_etiquetas IS DISTINCT FROM NEW.etapa_etiquetas THEN
    -- Inserir no histórico
    INSERT INTO historico_etiquetas_aguazullondrina_id (
      history_id,
      lead_id,
      nome_lead,
      etiqueta_anterior,
      etiqueta_nova,
      data,
      usuario,
      motivo
    ) VALUES (
      CONCAT(NEW.id, '-', EXTRACT(EPOCH FROM NOW())),
      NEW.id,
      COALESCE(NEW.nome, 'Lead sem nome'),
      COALESCE(OLD.etapa_etiquetas, 'Sem etiqueta'),
      COALESCE(NEW.etapa_etiquetas, 'Sem etiqueta'),
      NOW()::TEXT,
      'Sistema',
      'Alteração automática via trigger'
    );
    
    RAISE NOTICE 'Mudança de etiqueta registrada: % -> %', 
      COALESCE(OLD.etapa_etiquetas, 'Sem etiqueta'),
      COALESCE(NEW.etapa_etiquetas, 'Sem etiqueta');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger na tabela de leads
CREATE TRIGGER trg_log_etiqueta_change_aguazul
  AFTER UPDATE ON leads_aguazullondrina_id
  FOR EACH ROW
  EXECUTE FUNCTION log_etiqueta_change_aguazul();

-- 9. TESTAR O TRIGGER
-- =====================================================

-- Inserir um lead de teste
INSERT INTO leads_aguazullondrina_id (
  data, 
  nome, 
  telefone, 
  origem, 
  etapa_etiquetas
) VALUES (
  NOW()::TEXT,
  'Lead Teste AGUAZUL',
  '(11) 99999-9999',
  'Teste',
  'NOVO'
);

-- Atualizar a etiqueta para testar o trigger
UPDATE leads_aguazullondrina_id 
SET etapa_etiquetas = 'QUALIFICADO' 
WHERE nome = 'Lead Teste AGUAZUL';

-- Verificar se o histórico foi criado
SELECT * FROM historico_etiquetas_aguazullondrina_id;

-- Verificar se o lead foi atualizado
SELECT * FROM leads_aguazullondrina_id WHERE nome = 'Lead Teste AGUAZUL';
