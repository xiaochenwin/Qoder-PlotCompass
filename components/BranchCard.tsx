
import React from 'react';
import { PlotBranch } from '../types';

interface BranchCardProps {
  branch: PlotBranch;
  onAdopt: (content: string) => void;
  onCopy: (content: string) => void;
  onEvolve: (branch: PlotBranch) => void;
}

const BranchCard: React.FC<BranchCardProps> = ({ branch, onAdopt, onCopy, onEvolve }) => {
  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border-l-4 overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-1 flex flex-col h-full`}
      style={{ borderLeftColor: branch.themeColor }}
    >
      <div className="p-4 flex-1">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl" role="img" aria-label="icon">{branch.icon}</span>
          <h3 className="font-bold text-gray-800 text-sm tracking-tight uppercase">
            {branch.title}
          </h3>
        </div>
        <p className="text-gray-600 text-sm leading-relaxed serif whitespace-pre-wrap">
          {branch.content}
        </p>
      </div>
      
      <div className="bg-gray-50 p-3 flex items-center justify-between border-t border-gray-100">
        <div className="flex gap-2">
          <button 
            onClick={() => onCopy(branch.content)}
            className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"
            title="复制"
          >
            <i className="fa-regular fa-copy"></i>
          </button>
          <button 
            onClick={() => onEvolve(branch)}
            className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"
            title="以此继续推演"
          >
            <i className="fa-solid fa-arrows-spin"></i>
          </button>
        </div>
        <button 
          onClick={() => onAdopt(branch.content)}
          className="px-3 py-1.5 bg-white border border-indigo-100 text-indigo-600 rounded-lg text-xs font-semibold hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
        >
          采纳并替换
        </button>
      </div>
    </div>
  );
};

export default BranchCard;
