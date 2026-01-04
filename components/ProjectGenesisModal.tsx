
import React, { useState } from 'react';

interface GenesisVolume {
  title: string;
  chapters: string[];
}

interface GenesisData {
  worldview: string;
  characters: string;
  outline: string;
  volumes: GenesisVolume[];
}

interface ProjectGenesisModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (concept: string, genre: string) => Promise<GenesisData>;
  onApply: (data: GenesisData) => void;
}

const GENRES = [
  { id: 'sci-fi', label: '科幻未来', icon: 'fa-robot' },
  { id: 'fantasy', label: '史诗奇幻', icon: 'fa-dragon' },
  { id: 'mystery', label: '悬疑惊悚', icon: 'fa-user-secret' },
  { id: 'romance', label: '都市言情', icon: 'fa-heart' },
  { id: 'history', label: '正剧历史', icon: 'fa-monument' },
  { id: 'xuanhuan', label: '玄幻修仙', icon: 'fa-wand-magic' },
  { id: 'wuxia', label: '传统武侠', icon: 'fa-sword' },
  { id: 'cyberpunk', label: '赛博朋克', icon: 'fa-microchip' }
];

const ProjectGenesisModal: React.FC<ProjectGenesisModalProps> = ({ isOpen, onClose, onGenerate, onApply }) => {
  const [concept, setConcept] = useState('');
  const [selectedGenre, setSelectedGenre] = useState(GENRES[0].label);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<GenesisData | null>(null);

  if (!isOpen) return null;

  const handleStartGenerate = async () => {
    if (!concept.trim()) return;
    setIsGenerating(true);
    try {
      const data = await onGenerate(concept, selectedGenre);
      setGeneratedData(data);
    } catch (error) {
      alert("生成失败，请重试。");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-xl p-2 sm:p-6">
      <div className="bg-white w-full max-w-7xl h-[98vh] sm:h-[95vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200">
              <i className="fa-solid fa-wand-sparkles text-2xl"></i>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">AI 创作蓝图 <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full align-middle ml-2 font-bold">100 CHAPTERS</span></h2>
              <p className="text-sm text-slate-500 font-medium">构建 10 卷 100 章的宏大叙事轨道</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600">
            <i className="fa-solid fa-xmark text-2xl"></i>
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-slate-50/30">
          {/* Left Panel: Input & Genre */}
          <div className="w-full lg:w-1/4 p-4 sm:p-6 border-r border-slate-100 bg-white/50 flex flex-col shrink-0 overflow-y-auto custom-scrollbar">
            <div className="flex-1">
              <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">作品类型 / Genre</label>
              <div className="grid grid-cols-2 gap-2 mb-6">
                {GENRES.map(genre => (
                  <button
                    key={genre.id}
                    onClick={() => setSelectedGenre(genre.label)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-[10px] font-black transition-all ${selectedGenre === genre.label ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'}`}
                  >
                    <i className={`fa-solid ${genre.icon} w-4`}></i>
                    {genre.label}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">灵感种子 / Inspiration</label>
              <textarea
                className="w-full h-32 lg:h-48 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-slate-700 text-sm leading-relaxed serif shadow-inner"
                placeholder={`在此输入您的【${selectedGenre}】灵感...`}
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
              />
              <button
                onClick={handleStartGenerate}
                disabled={isGenerating || !concept.trim()}
                className="w-full mt-6 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-2xl shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-3 transform active:scale-95"
              >
                {isGenerating ? (
                  <>
                    <i className="fa-solid fa-spinner animate-spin"></i>
                    正在演化宇宙...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-meteor"></i>
                    开启创作演化
                  </>
                )}
              </button>
            </div>
            
            <div className="mt-8 space-y-4">
              <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <h4 className="text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">演化规格</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">故事卷数</span>
                    <span className="font-bold text-indigo-600">10 Volumes</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">总章节数</span>
                    <span className="font-bold text-indigo-600">100 Chapters</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Results */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar bg-white">
            {!generatedData && !isGenerating ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-200">
                <i className="fa-solid fa-dna text-8xl mb-6 opacity-20"></i>
                <p className="text-xl font-bold">准备好见证一个宇宙的诞生吗？</p>
                <p className="text-sm mt-2">在左侧播下你的灵感种子</p>
              </div>
            ) : isGenerating ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="relative mb-8">
                  <div className="w-24 h-24 border-[6px] border-slate-100 border-t-indigo-600 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <i className="fa-solid fa-galaxy text-2xl text-indigo-600 animate-pulse"></i>
                  </div>
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">正在构建创作框架</h3>
                <p className="text-slate-400 text-sm animate-pulse max-w-xs mx-auto">AI 正在为您的作品规划 100 个关键剧情节点，这可能需要一点时间...</p>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
                  {/* Text Settings Side */}
                  <div className="space-y-10">
                    <section>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center">
                          <i className="fa-solid fa-scroll"></i>
                        </div>
                        <h3 className="text-lg font-black text-slate-800">核心世界观</h3>
                      </div>
                      <textarea 
                        className="w-full p-6 bg-slate-50 rounded-2xl text-slate-600 text-sm leading-relaxed serif border-0 focus:ring-2 focus:ring-indigo-100 min-h-[250px] shadow-inner"
                        value={generatedData?.worldview}
                        onChange={(e) => setGeneratedData({...generatedData!, worldview: e.target.value})}
                      />
                    </section>
                    <section>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center">
                          <i className="fa-solid fa-id-card"></i>
                        </div>
                        <h3 className="text-lg font-black text-slate-800">传奇人物志</h3>
                      </div>
                      <textarea 
                        className="w-full p-6 bg-slate-50 rounded-2xl text-slate-600 text-sm leading-relaxed serif border-0 focus:ring-2 focus:ring-emerald-100 min-h-[250px] shadow-inner"
                        value={generatedData?.characters}
                        onChange={(e) => setGeneratedData({...generatedData!, characters: e.target.value})}
                      />
                    </section>
                  </div>

                  {/* Blueprint Side: Scrollable and Dense */}
                  <div className="flex flex-col">
                    <div className="flex items-center gap-3 mb-4 shrink-0">
                      <div className="w-8 h-8 bg-violet-100 text-violet-600 rounded-lg flex items-center justify-center">
                        <i className="fa-solid fa-sitemap"></i>
                      </div>
                      <h3 className="text-lg font-black text-slate-800">百章章节蓝图</h3>
                    </div>
                    {/* Catalog Container with precise scrolling */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pr-2 max-h-[calc(95vh-280px)] xl:max-h-none">
                      {generatedData?.volumes.map((vol, vIdx) => (
                        <div key={vIdx} className="bg-slate-50/50 rounded-3xl p-6 border border-slate-100">
                          <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 bg-slate-800 text-white rounded-xl text-xs font-black flex items-center justify-center">V{vIdx+1}</span>
                              <input 
                                className="font-black text-slate-800 bg-transparent border-none focus:ring-0 p-0 text-md"
                                value={vol.title}
                                onChange={(e) => {
                                  const newVols = [...generatedData.volumes];
                                  newVols[vIdx].title = e.target.value;
                                  setGeneratedData({...generatedData, volumes: newVols});
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-black text-slate-400 tracking-tighter uppercase">10 Chapters</span>
                          </div>
                          <div className="space-y-2">
                            {vol.chapters.map((chap, cIdx) => (
                              <div key={cIdx} className="group flex items-center gap-3 px-3 py-2 hover:bg-white hover:shadow-sm rounded-xl transition-all">
                                <span className="text-[10px] text-slate-300 font-mono font-black w-6">{(vIdx * 10 + cIdx + 1).toString().padStart(3, '0')}</span>
                                <input 
                                  className="flex-1 bg-transparent border-none text-xs text-slate-600 focus:ring-0 p-0 font-bold"
                                  value={chap}
                                  onChange={(e) => {
                                    const newVols = [...generatedData.volumes];
                                    newVols[vIdx].chapters[cIdx] = e.target.value;
                                    setGeneratedData({...generatedData, volumes: newVols});
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                      {/* Safety spacer at bottom of list */}
                      <div className="h-10"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        {generatedData && !isGenerating && (
          <div className="p-4 sm:p-6 border-t border-slate-100 bg-white flex justify-end gap-6 shrink-0 shadow-[0_-10px_30px_rgba(0,0,0,0.02)]">
            <button onClick={onClose} className="px-6 py-2 text-slate-400 font-black hover:text-slate-600 tracking-widest text-xs uppercase transition-colors">放弃构思</button>
            <button 
              onClick={() => onApply(generatedData)}
              className="px-10 py-3 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 shadow-xl shadow-indigo-100 flex items-center gap-3 transform hover:-translate-y-1 transition-all active:scale-95"
            >
              <i className="fa-solid fa-bolt"></i>
              注入工程开启创作撰写
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectGenesisModal;
