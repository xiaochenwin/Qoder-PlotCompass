
import React, { useState, useCallback, useEffect } from 'react';
import JSZip from 'jszip';
import { TaskType, PlotBranch, ProcessingState, ProjectData, SelectedAsset, Volume, Chapter, RelationGraph, AIProvider } from './types';
import { processPlotContent, analyzeRelations, generateProjectGenesis, generateChapterDraft } from './services/geminiService';
import { apiKeyManager } from './services/apiKeyManager';
import BranchCard from './components/BranchCard';
import RelationMap from './components/RelationMap';
import ProjectGenesisModal from './components/ProjectGenesisModal';
import ApiKeyConfigModal from './components/ApiKeyConfigModal';

const INITIAL_PROJECT: ProjectData = {
  worldview: '',
  characters: '',
  outline: '',
  volumes: [
    {
      id: 'v1',
      title: '第一卷：史诗开篇',
      chapters: [
        { id: 'c1', title: '第一章：命运的种子', content: '' }
      ]
    }
  ],
  relations: { nodes: [], edges: [] }
};

const MAX_HISTORY = 50;

const App: React.FC = () => {
  const [activeProvider, setActiveProvider] = useState<AIProvider>('gemini');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [apiKeyStatuses, setApiKeyStatuses] = useState<Record<AIProvider, 'configured' | 'empty'>>({
    gemini: 'empty',
    deepseek: 'empty',
    qwen: 'empty',
    openrouter: 'empty'
  });
  const [project, setProject] = useState<ProjectData>(() => {
    const saved = localStorage.getItem('plot-compass-project');
    const parsed = saved ? JSON.parse(saved) : INITIAL_PROJECT;
    if (!parsed.relations) parsed.relations = { nodes: [], edges: [] };
    return parsed;
  });
  
  const [history, setHistory] = useState<ProjectData[]>([]);
  const [future, setFuture] = useState<ProjectData[]>([]);

  const [selected, setSelected] = useState<SelectedAsset>({
    type: 'chapter',
    volumeId: project.volumes[0]?.id || 'v1',
    chapterId: project.volumes[0]?.chapters[0]?.id || 'c1'
  });

  const [rawText, setRawText] = useState<string>('');
  const [branches, setBranches] = useState<PlotBranch[]>([]);
  const [processing, setProcessing] = useState<ProcessingState>({ isProcessing: false, currentTask: null });
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGenesisModalOpen, setIsGenesisModalOpen] = useState(false);

  // 加载 API 密钥状态
  const loadApiKeyStatuses = () => {
    const statuses: Record<AIProvider, 'configured' | 'empty'> = {
      gemini: apiKeyManager.getApiKey('gemini') ? 'configured' : 'empty',
      deepseek: apiKeyManager.getApiKey('deepseek') ? 'configured' : 'empty',
      qwen: apiKeyManager.getApiKey('qwen') ? 'configured' : 'empty',
      openrouter: apiKeyManager.getApiKey('openrouter') ? 'configured' : 'empty'
    };
    setApiKeyStatuses(statuses);
  };

  // 组件加载时检查 API 密钥状态
  useEffect(() => {
    loadApiKeyStatuses();
  }, []);

  useEffect(() => {
    let content = '';
    if (selected.type === 'worldview') content = project.worldview;
    else if (selected.type === 'characters') content = project.characters;
    else if (selected.type === 'outline') content = project.outline;
    else if (selected.type === 'chapter') {
      const vol = project.volumes.find(v => v.id === selected.volumeId);
      const chap = vol?.chapters.find(c => c.id === selected.chapterId);
      content = chap?.content || '';
    }
    setRawText(content);
    setBranches([]);
  }, [selected, project]);

  useEffect(() => {
    localStorage.setItem('plot-compass-project', JSON.stringify(project));
  }, [project]);

  const pushToHistory = (currentState: ProjectData) => {
    setHistory(prev => [JSON.parse(JSON.stringify(currentState)), ...prev].slice(0, MAX_HISTORY));
    setFuture([]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[0];
    setFuture(prev => [JSON.parse(JSON.stringify(project)), ...prev]);
    setProject(previous);
    setHistory(history.slice(1));
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory(prev => [JSON.parse(JSON.stringify(project)), ...prev]);
    setProject(next);
    setFuture(future.slice(1));
  };

  const handleSave = () => {
    pushToHistory(project);
    setProject(prev => {
      const next = { ...prev };
      if (selected.type === 'worldview') next.worldview = rawText;
      else if (selected.type === 'characters') next.characters = rawText;
      else if (selected.type === 'outline') next.outline = rawText;
      else if (selected.type === 'chapter') {
        next.volumes = next.volumes.map(v => v.id === selected.volumeId ? {
          ...v,
          chapters: v.chapters.map(c => c.id === selected.chapterId ? { ...c, content: rawText } : c)
        } : v);
      }
      return next;
    });
  };

  const handleAIDraft = async () => {
    if (selected.type !== 'chapter') return;
    const vol = project.volumes.find(v => v.id === selected.volumeId);
    const chap = vol?.chapters.find(c => c.id === selected.chapterId);
    if (!chap) return;

    // 检查当前提供商是否配置密钥
    if (!apiKeyManager.getApiKey(activeProvider)) {
      setError(`请先配置 ${activeProvider.toUpperCase()} 的 API 密钥`);
      setIsApiKeyModalOpen(true);
      return;
    }

    setProcessing({ isProcessing: true, currentTask: null });
    setError(null);

    try {
      const draft = await generateChapterDraft(
        chap.title, project.worldview, project.characters, project.outline, "", activeProvider
      );
      setRawText(draft);
    } catch (err: any) {
      setError(err.message || "AI 章节撰写失败。");
    } finally {
      setProcessing({ isProcessing: false, currentTask: null });
    }
  };

  const handleTask = async (task: TaskType) => {
    if (!rawText.trim()) {
      setError("请先输入一些灵感文字。");
      return;
    }
    
    // 检查当前提供商是否配置密钥
    if (!apiKeyManager.getApiKey(activeProvider)) {
      setError(`请先配置 ${activeProvider.toUpperCase()} 的 API 密钥`);
      setIsApiKeyModalOpen(true);
      return;
    }
    
    setProcessing({ isProcessing: true, currentTask: task });
    setError(null);
    try {
      const context = `世界观：${project.worldview}\n人物志：${project.characters}\n大纲：${project.outline}`;
      const result = await processPlotContent(rawText, task, context, activeProvider);
      setBranches(result);
    } catch (err: any) {
      setError(err.message || "AI 推演失败，请检查网络或重试。");
    } finally {
      setProcessing({ isProcessing: false, currentTask: null });
    }
  };

  const handleApplyGenesis = (data: any) => {
    pushToHistory(project);
    const newVolumes: Volume[] = data.volumes.map((v: any, vIdx: number) => ({
      id: `v-${vIdx + 1}-${Date.now()}`,
      title: v.title,
      chapters: v.chapters.map((title: string, cIdx: number) => ({
        id: `c-${vIdx + 1}-${cIdx + 1}-${Date.now()}`,
        title: title,
        content: ''
      }))
    }));

    setProject(prev => ({
      ...prev,
      worldview: data.worldview,
      characters: data.characters,
      outline: data.outline,
      volumes: newVolumes
    }));

    if (newVolumes.length > 0 && newVolumes[0].chapters.length > 0) {
      setSelected({
        type: 'chapter',
        volumeId: newVolumes[0].id,
        chapterId: newVolumes[0].chapters[0].id
      });
    }
    setIsGenesisModalOpen(false);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const zip = new JSZip();
      const projectName = project.outline.split('\n')[0]?.trim() || '未命名作品';
      const rootFolder = zip.folder(projectName);
      
      if (!rootFolder) return;

      // 1. 创建设定文件夹
      const settingsFolder = rootFolder.folder("00_核心设定");
      if (settingsFolder) {
        settingsFolder.file("世界观设定.md", `# 世界观设定\n\n${project.worldview || '暂无内容'}`);
        settingsFolder.file("传奇人物志.md", `# 传奇人物志\n\n${project.characters || '暂无内容'}`);
        settingsFolder.file("全书大纲.md", `# 全书大纲\n\n${project.outline || '暂无内容'}`);
      }

      // 2. 创建各卷文件夹及章节文件
      project.volumes.forEach((vol, vIdx) => {
        const volumeName = `第${(vIdx + 1).toString().padStart(2, '0')}卷_${vol.title}`;
        const volFolder = rootFolder.folder(volumeName);
        if (volFolder) {
          vol.chapters.forEach((chap, cIdx) => {
            const chapterFileName = `第${(cIdx + 1).toString().padStart(2, '0')}章_${chap.title}.md`;
            volFolder.file(chapterFileName, `# ${chap.title}\n\n${chap.content || '*[本章内容尚未撰写]*'}`);
          });
        }
      });

      // 3. 生成并下载
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName}_全书打包_${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("打包失败，请重试。");
    } finally {
      setIsExporting(false);
    }
  };

  const getSelectedTitle = () => {
    if (selected.type === 'worldview') return '世界观设定';
    if (selected.type === 'characters') return '人物志';
    if (selected.type === 'outline') return '全书大纲';
    const vol = project.volumes.find(v => v.id === selected.volumeId);
    const chap = vol?.chapters.find(c => c.id === selected.chapterId);
    return chap?.title || '未命名章节';
  };

  return (
    <div className="h-screen bg-slate-50 text-slate-900 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-20 shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <i className="fa-solid fa-compass text-xl"></i>
          </div>
          <div className="flex flex-col leading-none">
            <h1 className="text-lg font-black tracking-tight text-slate-800">
              PlotCompass
            </h1>
            <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.25em] mt-0.5">
              灵感罗盘
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* AI Provider Selector with stylized circular badges */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-inner">
            {[
              { id: 'gemini', label: 'Gemini', letter: 'G', color: 'bg-blue-600' },
              { id: 'deepseek', label: 'DeepSeek', letter: 'D', color: 'bg-indigo-900' },
              { id: 'qwen', label: 'Qwen', letter: 'Q', color: 'bg-orange-500' },
              { id: 'openrouter', label: 'OpenRouter', letter: 'O', color: 'bg-purple-600' }
            ].map(p => {
              const status = apiKeyStatuses[p.id as AIProvider];
              const statusColor = status === 'configured' ? 'bg-emerald-500' : 'bg-slate-300';
              return (
                <button
                  key={p.id}
                  onClick={() => setActiveProvider(p.id as AIProvider)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 transition-all duration-200 relative ${activeProvider === p.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
                  title={status === 'configured' ? `${p.label} 已配置` : `${p.label} 未配置`}
                >
                  <div className={`w-5 h-5 flex items-center justify-center rounded-full font-black text-[10px] text-white transition-all transform ${activeProvider === p.id ? `${p.color} scale-110 shadow-md` : 'bg-slate-300 opacity-60'}`}>
                    {p.letter}
                  </div>
                  <span className={activeProvider === p.id ? 'opacity-100' : 'opacity-60'}>{p.label}</span>
                  {/* 状态指示器 */}
                  <div className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${statusColor} border border-white shadow-sm`}></div>
                </button>
              );
            })}
          </div>

          <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>

          {/* API 配置按钮 */}
          <button 
            onClick={() => setIsApiKeyModalOpen(true)}
            className="px-4 py-2 bg-slate-50 text-slate-700 text-xs font-black rounded-xl hover:bg-slate-100 transition-all flex items-center gap-2 border border-slate-200"
            title="配置 API 密钥"
          >
            <i className="fa-solid fa-key"></i> API 配置
          </button>

          <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>

          <div className="flex items-center gap-1">
            <button onClick={handleUndo} disabled={history.length === 0} className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-all" title="回退"><i className="fa-solid fa-rotate-left"></i></button>
            <button onClick={handleRedo} disabled={future.length === 0} className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-all" title="重做"><i className="fa-solid fa-rotate-right"></i></button>
          </div>
          
          <button onClick={() => setIsGenesisModalOpen(true)} className="px-5 py-2 bg-slate-900 text-white text-xs font-black rounded-xl hover:bg-slate-800 transition-all flex items-center gap-2 shadow-xl shadow-slate-200">
            <i className="fa-solid fa-wand-sparkles"></i> AI 创作
          </button>
          <button 
            onClick={handleExport} 
            disabled={isExporting}
            className={`px-4 py-2 bg-emerald-600 text-white text-xs font-black rounded-xl hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-lg shadow-emerald-100 disabled:opacity-50`}
          >
            <i className={`fa-solid ${isExporting ? 'fa-spinner animate-spin' : 'fa-box-archive'}`}></i> 
            {isExporting ? '打包中...' : '一键打包'}
          </button>
          <button onClick={handleSave} className="px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-black rounded-xl hover:bg-indigo-100 transition-colors flex items-center gap-2">
            <i className="fa-solid fa-cloud-arrow-up"></i> 同步
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 bg-white flex flex-col shrink-0 border-r border-slate-100 shadow-[2px_0_15px_rgba(0,0,0,0.01)] h-full">
          <div className="p-5 border-b border-slate-50 shrink-0">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">核心设定</h2>
            <nav className="space-y-1">
              {['worldview', 'characters', 'outline'].map(type => (
                <button 
                  key={type}
                  onClick={() => setSelected({ type: type as any })}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${selected.type === type ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className={`fa-solid ${type === 'worldview' ? 'fa-earth-asia' : type === 'characters' ? 'fa-users' : 'fa-map'} w-5`}></i> 
                  {type === 'worldview' ? '世界观' : type === 'characters' ? '人物志' : '故事总纲'}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-slate-50/20 pb-20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">百章目录</h2>
            </div>
            <div className="space-y-5">
              {project.volumes.map(vol => (
                <div key={vol.id} className="space-y-1.5">
                  <div className="flex items-center justify-between px-2 text-xs font-black text-slate-800">
                    <span className="truncate flex-1">{vol.title}</span>
                  </div>
                  <div className="space-y-[2px] pl-3 border-l-2 border-slate-100 ml-1">
                    {vol.chapters.map(chap => (
                      <button
                        key={chap.id}
                        onClick={() => setSelected({ type: 'chapter', volumeId: vol.id, chapterId: chap.id })}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold transition-all truncate ${selected.chapterId === chap.id ? 'bg-white text-indigo-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
                      >
                        {chap.title}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Relation Preview */}
          <div className="p-5 bg-white border-t border-slate-100 shrink-0">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">人物关系预览</h2>
            <div className="h-32 bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden relative">
              <RelationMap graph={project.relations} />
            </div>
          </div>
        </aside>

        {/* Editor */}
        <section className="flex-1 flex flex-col bg-white overflow-hidden shadow-inner">
          <div className="h-12 px-8 flex items-center justify-between border-b border-slate-50 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase tracking-widest">
                {selected.type === 'chapter' ? '正文编辑' : '设定编辑'}
              </span>
              <span className="text-sm font-black text-slate-700 truncate">{getSelectedTitle()}</span>
            </div>
            <div className="flex items-center gap-6">
              <span className="text-[10px] font-black text-slate-300 uppercase">{rawText.length} 字</span>
              {selected.type === 'chapter' && (
                <button onClick={handleAIDraft} disabled={processing.isProcessing} className="px-4 py-1.5 bg-indigo-600 text-white text-[10px] font-black rounded-lg hover:shadow-lg transition-all flex items-center gap-2">
                  <i className={`fa-solid fa-wand-magic-sparkles ${processing.isProcessing ? 'animate-spin' : ''}`}></i> AI 自动撰写
                </button>
              )}
            </div>
          </div>

          <textarea
            className="flex-1 w-full p-12 lg:p-20 text-lg lg:text-xl text-slate-800 focus:outline-none resize-none serif leading-loose custom-scrollbar bg-transparent selection:bg-indigo-100"
            placeholder="展开您的宏大叙事..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />

          {/* AI Tools Bar */}
          <div className="p-6 bg-white border-t border-slate-100 shrink-0">
            <div className="max-w-4xl mx-auto flex gap-4">
              {[
                { type: TaskType.POLISH, icon: 'fa-magic-wand-sparkles', bg: 'bg-indigo-50', text: 'text-indigo-600', label: '文采润色' },
                { type: TaskType.BRANCH, icon: 'fa-code-branch', bg: 'bg-emerald-50', text: 'text-emerald-600', label: '剧情推演' },
                { type: TaskType.STRUCTURE, icon: 'fa-align-left', bg: 'bg-amber-50', text: 'text-amber-600', label: '逻辑重组' },
                { type: TaskType.CONFLICT, icon: 'fa-bolt-lightning', bg: 'bg-rose-50', text: 'text-rose-600', label: '冲突注入' }
              ].map(btn => (
                <button 
                  key={btn.type}
                  onClick={() => handleTask(btn.type as TaskType)}
                  disabled={processing.isProcessing}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 ${btn.bg} ${btn.text} rounded-2xl font-black text-xs transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-50 active:scale-95`}
                >
                  <i className={`fa-solid ${btn.icon}`}></i> {btn.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Branch Panel */}
        <section className="w-80 bg-slate-50 border-l border-slate-100 flex flex-col shrink-0 overflow-hidden">
          <div className="h-12 px-5 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">演化分支</span>
          </div>
          <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-6">
            {processing.isProcessing && (
              <div className="flex flex-col items-center justify-center py-20 opacity-50">
                <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                <p className="text-[10px] font-black">AI 思维矩阵运作中 ({activeProvider.toUpperCase()})</p>
              </div>
            )}
            {branches.map(branch => (
              <BranchCard 
                key={branch.id} 
                branch={branch} 
                onAdopt={setRawText} 
                onCopy={content => navigator.clipboard.writeText(content)} 
                onEvolve={(b) => { setRawText(b.content); handleTask(TaskType.BRANCH); }} 
              />
            ))}
            {!processing.isProcessing && branches.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 px-10">
                <i className="fa-solid fa-brain-circuit text-4xl mb-4"></i>
                <p className="text-[10px] font-black uppercase leading-relaxed">选中文中段落，点击下方工具获取灵感</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {error && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 px-6 py-3 bg-rose-600 text-white rounded-2xl font-black text-xs shadow-2xl z-[100] animate-in slide-in-from-bottom-5">
          <i className="fa-solid fa-triangle-exclamation mr-2"></i> {error}
        </div>
      )}

      <ProjectGenesisModal 
        isOpen={isGenesisModalOpen} 
        onClose={() => setIsGenesisModalOpen(false)} 
        onGenerate={(concept, genre) => generateProjectGenesis(concept, activeProvider, genre)} 
        onApply={handleApplyGenesis} 
      />
      
      <ApiKeyConfigModal 
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        highlightProvider={apiKeyStatuses[activeProvider] === 'empty' ? activeProvider : undefined}
        onKeysUpdated={loadApiKeyStatuses}
      />
    </div>
  );
};

export default App;
