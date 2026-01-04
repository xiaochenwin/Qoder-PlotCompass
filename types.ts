
export enum TaskType {
  POLISH = 'POLISH',
  BRANCH = 'BRANCH',
  STRUCTURE = 'STRUCTURE',
  CONFLICT = 'CONFLICT',
  ANALYZE_RELATIONS = 'ANALYZE_RELATIONS'
}

export type AIProvider = 'gemini' | 'deepseek' | 'qwen' | 'openrouter';

export interface PlotBranch {
  id: string;
  type: string;
  title: string;
  content: string;
  themeColor: string;
  icon: string;
}

export interface ProcessingState {
  isProcessing: boolean;
  currentTask: TaskType | null;
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
}

export interface Volume {
  id: string;
  title: string;
  chapters: Chapter[];
}

export interface RelationNode {
  id: string;
  name: string;
  role: 'protagonist' | 'major' | 'minor';
  description: string;
}

export interface RelationEdge {
  source: string;
  target: string;
  type: 'ally' | 'enemy' | 'neutral' | 'hidden';
  description: string;
  strength: number; // 1-10
}

export interface RelationGraph {
  nodes: RelationNode[];
  edges: RelationEdge[];
}

export interface ProjectData {
  worldview: string;
  characters: string;
  outline: string;
  volumes: Volume[];
  relations: RelationGraph;
}

export type SelectedAsset = {
  type: 'worldview' | 'characters' | 'outline' | 'chapter';
  volumeId?: string;
  chapterId?: string;
};
