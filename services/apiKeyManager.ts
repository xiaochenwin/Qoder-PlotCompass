import { AIProvider } from '../types';

export interface ApiKeyConfig {
  apiKey: string;
  isActive: boolean;
  lastUpdated: number;
  status: 'valid' | 'invalid' | 'untested' | 'empty';
}

export type ApiKeyStorage = {
  [key in AIProvider]?: ApiKeyConfig;
};

const STORAGE_KEY = 'plot-compass-api-keys';
const SALT = 'plotcompass-2026'; // 简单盐值用于混淆

/**
 * API 密钥管理器
 * 负责密钥的存储、读取、加密和验证
 */
class ApiKeyManager {
  /**
   * 加密密钥 (使用 Base64 + 盐值进行基础混淆)
   */
  private encrypt(apiKey: string): string {
    if (!apiKey) return '';
    try {
      const combined = `${SALT}:${apiKey}`;
      return btoa(combined);
    } catch (e) {
      console.error('密钥加密失败', e);
      return apiKey;
    }
  }

  /**
   * 解密密钥
   */
  private decrypt(encrypted: string): string {
    if (!encrypted) return '';
    try {
      const combined = atob(encrypted);
      const parts = combined.split(':');
      if (parts.length === 2 && parts[0] === SALT) {
        return parts[1];
      }
      return encrypted; // 如果解密失败，返回原值
    } catch (e) {
      console.error('密钥解密失败', e);
      return encrypted;
    }
  }

  /**
   * 脱敏显示密钥 (仅显示前4位和后4位)
   */
  maskApiKey(apiKey: string): string {
    if (!apiKey || apiKey.length <= 8) {
      return '****';
    }
    const prefix = apiKey.substring(0, 4);
    const suffix = apiKey.substring(apiKey.length - 4);
    return `${prefix}****${suffix}`;
  }

  /**
   * 验证密钥格式
   */
  validateApiKey(provider: AIProvider, apiKey: string): boolean {
    if (!apiKey || apiKey.trim().length === 0) {
      return false;
    }

    // 基础长度检查
    if (apiKey.length < 10) {
      return false;
    }

    // 针对不同提供商的简单格式验证
    switch (provider) {
      case 'gemini':
        // Gemini 密钥通常以 AI 开头
        return apiKey.startsWith('AI') || apiKey.length > 20;
      case 'deepseek':
        // DeepSeek 使用标准的 sk- 前缀
        return apiKey.startsWith('sk-');
      case 'qwen':
        // Qwen 密钥格式较为灵活
        return apiKey.length > 20;
      case 'openrouter':
        // OpenRouter 使用 sk- 前缀
        return apiKey.startsWith('sk-');
      default:
        return true;
    }
  }

  /**
   * 保存单个密钥
   */
  saveApiKey(provider: AIProvider, apiKey: string): void {
    const storage = this.getAllKeys();
    const encrypted = this.encrypt(apiKey);
    
    storage[provider] = {
      apiKey: encrypted,
      isActive: true,
      lastUpdated: Date.now(),
      status: this.validateApiKey(provider, apiKey) ? 'untested' : 'invalid'
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
  }

  /**
   * 获取单个密钥
   */
  getApiKey(provider: AIProvider): string | null {
    const storage = this.getAllKeys();
    const config = storage[provider];
    
    if (!config || !config.apiKey) {
      return null;
    }

    return this.decrypt(config.apiKey);
  }

  /**
   * 获取所有密钥配置
   */
  getAllKeys(): ApiKeyStorage {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return {};
      }
      return JSON.parse(stored);
    } catch (e) {
      console.error('读取密钥存储失败', e);
      return {};
    }
  }

  /**
   * 获取密钥配置信息 (用于UI展示)
   */
  getKeyConfig(provider: AIProvider): ApiKeyConfig | null {
    const storage = this.getAllKeys();
    return storage[provider] || null;
  }

  /**
   * 删除密钥
   */
  deleteApiKey(provider: AIProvider): void {
    const storage = this.getAllKeys();
    delete storage[provider];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
  }

  /**
   * 清空所有密钥
   */
  clearAllKeys(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  /**
   * 更新密钥状态
   */
  updateKeyStatus(provider: AIProvider, status: ApiKeyConfig['status']): void {
    const storage = this.getAllKeys();
    if (storage[provider]) {
      storage[provider]!.status = status;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
    }
  }

  /**
   * 检查是否有任何密钥配置
   */
  hasAnyKey(): boolean {
    const storage = this.getAllKeys();
    return Object.keys(storage).length > 0;
  }

  /**
   * 批量导入密钥
   */
  importKeys(keys: Partial<Record<AIProvider, string>>): void {
    const storage = this.getAllKeys();
    
    Object.entries(keys).forEach(([provider, apiKey]) => {
      if (apiKey && apiKey.trim()) {
        const encrypted = this.encrypt(apiKey);
        storage[provider as AIProvider] = {
          apiKey: encrypted,
          isActive: true,
          lastUpdated: Date.now(),
          status: this.validateApiKey(provider as AIProvider, apiKey) ? 'untested' : 'invalid'
        };
      }
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
  }

  /**
   * 从环境变量导入密钥
   */
  importFromEnv(): void {
    // @ts-ignore - Vite 将在构建时注入 process.env
    const env = (process.env as any);
    const keys: Partial<Record<AIProvider, string>> = {};

    // 尝试读取各个环境变量
    if (env.GEMINI_API_KEY || env.API_KEY) {
      keys.gemini = env.GEMINI_API_KEY || env.API_KEY;
    }
    if (env.DEEPSEEK_API_KEY) {
      keys.deepseek = env.DEEPSEEK_API_KEY;
    }
    if (env.QWEN_API_KEY) {
      keys.qwen = env.QWEN_API_KEY;
    }
    if (env.OPENROUTER_API_KEY) {
      keys.openrouter = env.OPENROUTER_API_KEY;
    }

    if (Object.keys(keys).length > 0) {
      this.importKeys(keys);
    }
  }
}

// 导出单例
export const apiKeyManager = new ApiKeyManager();
