import React, { useState, useEffect } from 'react';
import { AIProvider } from '../types';
import { apiKeyManager, ApiKeyConfig } from '../services/apiKeyManager';

interface ApiKeyConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  highlightProvider?: AIProvider; // 高亮显示某个提供商(用于引导配置)
  onKeysUpdated?: () => void; // 密钥更新后的回调
}

interface ProviderInfo {
  id: AIProvider;
  label: string;
  letter: string;
  color: string;
  helpText: string;
  helpLink: string;
  placeholder: string;
}

const PROVIDERS: ProviderInfo[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    letter: 'G',
    color: 'bg-blue-600',
    helpText: '前往 Google AI Studio 获取密钥,格式: AI...',
    helpLink: 'https://aistudio.google.com/apikey',
    placeholder: 'AIza...'
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    letter: 'D',
    color: 'bg-indigo-900',
    helpText: '在 DeepSeek 控制台创建 API Key,格式: sk-...',
    helpLink: 'https://platform.deepseek.com/api_keys',
    placeholder: 'sk-...'
  },
  {
    id: 'qwen',
    label: 'Qwen',
    letter: 'Q',
    color: 'bg-orange-500',
    helpText: '访问阿里云百炼控制台获取密钥',
    helpLink: 'https://bailian.console.aliyun.com/',
    placeholder: 'sk-...'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    letter: 'O',
    color: 'bg-purple-600',
    helpText: '注册 OpenRouter 并获取 API Key',
    helpLink: 'https://openrouter.ai/keys',
    placeholder: 'sk-...'
  }
];

const ApiKeyConfigModal: React.FC<ApiKeyConfigModalProps> = ({ 
  isOpen, 
  onClose, 
  highlightProvider,
  onKeysUpdated 
}) => {
  const [configs, setConfigs] = useState<Record<AIProvider, ApiKeyConfig | null>>({
    gemini: null,
    deepseek: null,
    qwen: null,
    openrouter: null
  });

  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);
  const [tempKeys, setTempKeys] = useState<Record<AIProvider, string>>({
    gemini: '',
    deepseek: '',
    qwen: '',
    openrouter: ''
  });

  const [showPassword, setShowPassword] = useState<Record<AIProvider, boolean>>({
    gemini: false,
    deepseek: false,
    qwen: false,
    openrouter: false
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 加载现有配置
  useEffect(() => {
    if (isOpen) {
      loadConfigs();
    }
  }, [isOpen]);

  // 高亮提供商时自动展开编辑
  useEffect(() => {
    if (highlightProvider && isOpen) {
      setEditingProvider(highlightProvider);
    }
  }, [highlightProvider, isOpen]);

  const loadConfigs = () => {
    const newConfigs: Record<AIProvider, ApiKeyConfig | null> = {
      gemini: apiKeyManager.getKeyConfig('gemini'),
      deepseek: apiKeyManager.getKeyConfig('deepseek'),
      qwen: apiKeyManager.getKeyConfig('qwen'),
      openrouter: apiKeyManager.getKeyConfig('openrouter')
    };
    setConfigs(newConfigs);
  };

  const handleSaveKey = (provider: AIProvider) => {
    const key = tempKeys[provider].trim();
    
    if (!key) {
      showMessage('error', '密钥不能为空');
      return;
    }

    if (!apiKeyManager.validateApiKey(provider, key)) {
      showMessage('error', `密钥格式不正确,请检查后重试`);
      return;
    }

    try {
      apiKeyManager.saveApiKey(provider, key);
      loadConfigs();
      setEditingProvider(null);
      setTempKeys(prev => ({ ...prev, [provider]: '' }));
      showMessage('success', `${PROVIDERS.find(p => p.id === provider)?.label} 密钥保存成功!`);
      onKeysUpdated?.();
    } catch (error) {
      showMessage('error', '保存失败,请重试');
    }
  };

  const handleDeleteKey = (provider: AIProvider) => {
    if (confirm(`确认删除 ${PROVIDERS.find(p => p.id === provider)?.label} 的密钥吗?`)) {
      apiKeyManager.deleteApiKey(provider);
      loadConfigs();
      showMessage('success', '密钥已删除');
      onKeysUpdated?.();
    }
  };

  const handleStartEdit = (provider: AIProvider) => {
    setEditingProvider(provider);
    const existingKey = apiKeyManager.getApiKey(provider);
    if (existingKey) {
      setTempKeys(prev => ({ ...prev, [provider]: existingKey }));
    }
  };

  const handleCancelEdit = (provider: AIProvider) => {
    setEditingProvider(null);
    setTempKeys(prev => ({ ...prev, [provider]: '' }));
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const getStatusBadge = (config: ApiKeyConfig | null) => {
    if (!config || !config.apiKey) {
      return <span className="flex items-center gap-1.5 text-xs text-slate-400"><i className="fa-solid fa-circle text-[6px]"></i> 未配置</span>;
    }

    const statusMap = {
      valid: { icon: 'fa-check-circle', color: 'text-emerald-600', text: '已验证' },
      untested: { icon: 'fa-circle', color: 'text-amber-500', text: '已配置' },
      invalid: { icon: 'fa-exclamation-circle', color: 'text-rose-600', text: '配置错误' },
      empty: { icon: 'fa-circle', color: 'text-slate-400', text: '未配置' }
    };

    const status = statusMap[config.status];
    return (
      <span className={`flex items-center gap-1.5 text-xs font-bold ${status.color}`}>
        <i className={`fa-solid ${status.icon} text-[10px]`}></i> {status.text}
      </span>
    );
  };

  const handleImportFromEnv = () => {
    try {
      apiKeyManager.importFromEnv();
      loadConfigs();
      showMessage('success', '已从环境变量导入密钥');
      onKeysUpdated?.();
    } catch (error) {
      showMessage('error', '导入失败');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
              <i className="fa-solid fa-key"></i>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800">API 密钥配置</h2>
              <p className="text-xs text-slate-500 mt-0.5">管理所有 AI 服务的 API 密钥</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
          >
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        {/* Notice */}
        <div className="px-8 py-4 bg-amber-50 border-b border-amber-100 shrink-0">
          <div className="flex gap-3">
            <i className="fa-solid fa-shield-halved text-amber-600 text-sm mt-0.5"></i>
            <div className="flex-1 text-xs text-amber-800 leading-relaxed">
              <strong className="font-black">安全提示:</strong> 密钥将加密存储在本地浏览器中,仅您可以访问。请妥善保管密钥,清除浏览器数据会导致密钥丢失。
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar">
          <div className="space-y-4">
            {PROVIDERS.map(provider => {
              const config = configs[provider.id];
              const isEditing = editingProvider === provider.id;
              const isHighlighted = highlightProvider === provider.id;

              return (
                <div 
                  key={provider.id}
                  className={`border-2 rounded-2xl p-5 transition-all ${
                    isHighlighted 
                      ? 'border-indigo-500 bg-indigo-50/50 shadow-lg' 
                      : 'border-slate-100 bg-white hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Provider Icon */}
                    <div className={`w-12 h-12 flex items-center justify-center rounded-xl ${provider.color} text-white font-black text-lg shrink-0 shadow-md`}>
                      {provider.letter}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Provider Name & Status */}
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-base font-black text-slate-800">{provider.label}</h3>
                          <div className="mt-1">{getStatusBadge(config)}</div>
                        </div>
                        {!isEditing && (
                          <div className="flex items-center gap-2">
                            {config?.apiKey && (
                              <button
                                onClick={() => handleDeleteKey(provider.id)}
                                className="px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                              >
                                <i className="fa-solid fa-trash-can mr-1"></i> 清除
                              </button>
                            )}
                            <button
                              onClick={() => handleStartEdit(provider.id)}
                              className="px-4 py-1.5 text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg transition-all shadow-sm"
                            >
                              <i className="fa-solid fa-pen mr-1"></i> {config?.apiKey ? '修改' : '配置'}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Edit Form */}
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="relative">
                            <input
                              type={showPassword[provider.id] ? 'text' : 'password'}
                              value={tempKeys[provider.id]}
                              onChange={(e) => setTempKeys(prev => ({ ...prev, [provider.id]: e.target.value }))}
                              placeholder={provider.placeholder}
                              className="w-full px-4 py-2.5 text-sm border-2 border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-all font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(prev => ({ ...prev, [provider.id]: !prev[provider.id] }))}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                              <i className={`fa-solid ${showPassword[provider.id] ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                            </button>
                          </div>
                          <div className="flex items-center justify-between">
                            <a 
                              href={provider.helpLink} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-xs text-indigo-600 hover:text-indigo-700 font-bold"
                            >
                              <i className="fa-solid fa-arrow-up-right-from-square mr-1"></i> {provider.helpText}
                            </a>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleCancelEdit(provider.id)}
                                className="px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                              >
                                取消
                              </button>
                              <button
                                onClick={() => handleSaveKey(provider.id)}
                                className="px-4 py-1.5 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-all shadow-sm"
                              >
                                <i className="fa-solid fa-check mr-1"></i> 保存
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : config?.apiKey ? (
                        <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-lg">
                          <i className="fa-solid fa-key text-slate-400 text-xs"></i>
                          <code className="text-xs font-mono text-slate-600">
                            {apiKeyManager.maskApiKey(apiKeyManager.getApiKey(provider.id) || '')}
                          </code>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-5 border-t border-slate-100 flex items-center justify-between shrink-0 bg-slate-50">
          <button
            onClick={handleImportFromEnv}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-white rounded-xl transition-all border border-slate-200"
          >
            <i className="fa-solid fa-download mr-1.5"></i> 从环境变量导入
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl transition-all shadow-md"
          >
            完成
          </button>
        </div>

        {/* Message Toast */}
        {message && (
          <div className={`absolute top-6 right-6 px-5 py-3 rounded-xl shadow-2xl font-bold text-xs flex items-center gap-2 animate-in slide-in-from-top-2 ${
            message.type === 'success' 
              ? 'bg-emerald-600 text-white' 
              : 'bg-rose-600 text-white'
          }`}>
            <i className={`fa-solid ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
};

export default ApiKeyConfigModal;
