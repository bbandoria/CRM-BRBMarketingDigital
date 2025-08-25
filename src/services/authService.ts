
export type UserType = 'admin' | 'client';

export interface AuthState {
  isAuthenticated: boolean;
  userType: UserType | null;
  clientAccessKey?: string;
}

class AuthService {
  private readonly USER_TYPE_KEY = 'crm_user_type';
  private readonly CLIENT_ACCESS_KEY = 'crm_client_access_key';

  getAuthState(): AuthState {
    const userType = localStorage.getItem(this.USER_TYPE_KEY) as UserType | null;
    const clientAccessKey = localStorage.getItem(this.CLIENT_ACCESS_KEY);

    return {
      isAuthenticated: !!userType,
      userType,
      clientAccessKey: clientAccessKey || undefined
    };
  }

  isAdmin(): boolean {
    return this.getAuthState().userType === 'admin';
  }

  isClient(): boolean {
    return this.getAuthState().userType === 'client';
  }

  getClientAccessKey(): string | null {
    return localStorage.getItem(this.CLIENT_ACCESS_KEY);
  }

  async login(userType: UserType, clientAccessKey?: string): Promise<void> {
    localStorage.setItem(this.USER_TYPE_KEY, userType);
    if (clientAccessKey) {
      localStorage.setItem(this.CLIENT_ACCESS_KEY, clientAccessKey);
    }

    // Após o login, tentar sincronizar dados automaticamente
    await this.syncDataAfterLogin();
  }

  private async syncDataAfterLogin(): Promise<void> {
    try {
      const { clientDataService } = await import('./clientDataService');
      
      // Verificar se há uma planilha de configuração
      const configSheetId = clientDataService.getClientConfigSheetId();
      if (configSheetId) {
        console.log('Sincronizando dados após login...');
        await clientDataService.syncClientsFromGoogleSheets();
      }
    } catch (error) {
      console.error('Erro ao sincronizar dados após login:', error);
    }
  }

  logout(): void {
    localStorage.removeItem(this.USER_TYPE_KEY);
    localStorage.removeItem(this.CLIENT_ACCESS_KEY);
    localStorage.removeItem('crm_current_client');
  }

  // Para clientes, verificar se eles têm acesso a um cliente específico
  async canAccessClient(clientId: string): Promise<boolean> {
    if (this.isAdmin()) {
      return true; // Admin pode acessar qualquer cliente
    }

    if (this.isClient()) {
      const accessKey = this.getClientAccessKey();
      if (!accessKey) return false;

      try {
        // Importar dinamicamente para evitar dependência circular
        const { supabaseService } = await import('./supabaseService');
        
        // Buscar configuração do cliente no Supabase
        const clientConfig = await supabaseService.getClientConfig(clientId);
        if (!clientConfig) return false;

        // Validar se a senha digitada corresponde ao access_key do Supabase
        return clientConfig.access_key === accessKey;
      } catch (error) {
        console.error('Erro ao validar acesso do cliente:', error);
        return false;
      }
    }

    return false;
  }
}

export const authService = new AuthService();
