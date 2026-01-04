
import { GoogleGenAI, Type } from "@google/genai";
import { TaskType, PlotBranch, RelationGraph, AIProvider } from "../types";
import { apiKeyManager } from "./apiKeyManager";

/**
 * 通用 AI 请求分发器
 * 适配不同厂商的 API Key 环境变量，并增强结构化数据提取的成功率。
 */
async function callAI(provider: AIProvider, prompt: string, systemInstruction: string, responseSchema?: any) {
  // 优先从密钥管理器读取密钥
  let currentKey = apiKeyManager.getApiKey(provider);
  
  // 如果本地没有配置,尝试从环境变量读取(向后兼容)
  if (!currentKey) {
    const env = (process.env as any);
    const apiKey = env.API_KEY;
    const dsKey = env.DEEPSEEK_API_KEY;
    const qwenKey = env.QWEN_API_KEY;
    const orKey = env.OPENROUTER_API_KEY;

    if (provider === 'gemini') currentKey = env.GEMINI_API_KEY || apiKey;
    if (provider === 'deepseek') currentKey = dsKey || apiKey;
    if (provider === 'qwen') currentKey = qwenKey || apiKey;
    if (provider === 'openrouter') currentKey = orKey || apiKey;
  }

 // 严谨的 Key 检查
  if (!currentKey || currentKey === 'undefined' || currentKey === '') {
    const keyNameMap: Record<string, string> = {
      gemini: 'GEMINI_API_KEY 或在 API 配置中设置',
      deepseek: 'DEEPSEEK_API_KEY 或在 API 配置中设置',
      qwen: 'QWEN_API_KEY 或在 API 配置中设置',
      openrouter: 'OPENROUTER_API_KEY 或在 API 配置中设置'
    };
    const providerNames: Record<string, string> = {
      gemini: 'Gemini',
      deepseek: 'DeepSeek',
      qwen: 'Qwen',
      openrouter: 'OpenRouter'
    };
    throw new Error(`未配置 ${providerNames[provider]} 的 API 密钥。请点击右上角的"API 配置"按钮进行设置，或在环境变量中配置 ${keyNameMap[provider]}。`);
  }

  if (provider === 'gemini') {
    const ai = new GoogleGenAI({ apiKey: currentKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: responseSchema ? "application/json" : "text/plain",
        responseSchema: responseSchema,
      },
    });
    const text = response.text || '';
    return responseSchema ? JSON.parse(text) : text;
  }

  // OpenAI 兼容接口配置
  const endpoints: Record<string, string> = {
    deepseek: "https://api.deepseek.com/v1/chat/completions",
    qwen: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions"
  };
  
  const models: Record<string, string> = {
    deepseek: "deepseek-chat",
    qwen: "qwen-max",
    openrouter: "google/gemini-2.0-pro-exp-02-05:free" // 默认使用 OpenRouter 上的高性能免费模型，也可改为其它
  };

  // 强化 Prompt：明确要求输出纯净 JSON
  let enhancedPrompt = prompt;
  if (responseSchema) {
    enhancedPrompt += `

### 响应格式规范 ###
必须返回一个合法的 JSON 对象。禁止包含 Markdown 代码块标记（如 \`\`\`json）。JSON 结构必须严格匹配：
${JSON.stringify(responseSchema, null, 2)}`;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${currentKey}`
  };

  // OpenRouter 特有请求头
  if (provider === 'openrouter') {
    headers["HTTP-Referer"] = window.location.origin;
    headers["X-Title"] = "PlotCompass灵感罗盘";
  }

  const body: any = {
    model: models[provider],
    messages: [
      { 
        role: "system", 
        content: `${systemInstruction}\n你是一个纯粹的结构化数据生成引擎，仅输出符合要求的 JSON，不要包含任何对话、解释或 Markdown 格式包裹。` 
      },
      { role: "user", content: enhancedPrompt }
    ],
    temperature: 0.8
  };

  // 部分模型支持强制 JSON 模式
  if (responseSchema && (provider === 'deepseek' || provider === 'openrouter')) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(endpoints[provider], {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`AI 服务请求失败 (${provider} - ${response.status}): ${errorData.error?.message || response.statusText}`);
  }
  
  const data = await response.json();
  const content = data.choices[0].message.content;
  
  if (responseSchema) {
    try {
      const jsonMatch = content.match(/[\{\[].*[\}\]]/s);
      const jsonStr = jsonMatch ? jsonMatch[0] : content.trim();
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error(`${provider} 原始响应：`, content);
      throw new Error(`${provider} 返回的创作数据格式有误。请检查 API 配置或更换模型。`);
    }
  }
  return content;
}

const PROJECT_GENESIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    worldview: { type: Type.STRING },
    characters: { type: Type.STRING },
    outline: { type: Type.STRING },
    volumes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          chapters: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["title", "chapters"]
      }
    }
  },
  required: ["worldview", "characters", "outline", "volumes"]
};

const BRANCH_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      content: { type: Type.STRING },
      type: { type: Type.STRING },
      themeColor: { type: Type.STRING },
      icon: { type: Type.STRING }
    },
    required: ["title", "content", "type", "themeColor", "icon"]
  }
};

export async function generateProjectGenesis(concept: string, provider: AIProvider = 'gemini', genre: string = "通用") {
  const systemInstruction = `你是一位卓越的小说架构师。请为题材为【${genre}】的作品生成包含10卷100章的完整蓝图。`;
  const prompt = `灵感源泉：《${concept}》\n任务：生成世界观、人物关系、全书大纲。'volumes' 数组必须包含 10 项，每项包含 'title' 和包含 10 个章节标题的 'chapters' 数组。`;
  return callAI(provider, prompt, systemInstruction, PROJECT_GENESIS_SCHEMA);
}

export async function generateChapterDraft(
  chapterTitle: string,
  worldview: string,
  characters: string,
  outline: string,
  previousContext: string = "",
  provider: AIProvider = 'gemini'
) {
  const systemInstruction = "你是一位极具文学底蕴的小说家，擅长细腻的心理描写和宏大的战争场面。";
  const prompt = `请创作章节《${chapterTitle}》的正文。要求约 2500 字，风格需与题材契合。

【创作指南】
世界观背景：${worldview}
人物关系：${characters}
全书脉络：${outline}
前情摘要：${previousContext}`;
  return callAI(provider, prompt, systemInstruction);
}

export async function analyzeRelations(projectContext: string, provider: AIProvider = 'gemini'): Promise<RelationGraph> {
  const systemInstruction = "你是一位专业的文学评论家，擅长透析复杂的人物网络。";
  const prompt = `请将以下文本中的角色及其复杂关联转化为 JSON 格式 (nodes, edges)：\n\n${projectContext}`;
  const schema = {
    type: Type.OBJECT,
    properties: {
      nodes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            role: { type: Type.STRING },
            description: { type: Type.STRING }
          }
        }
      },
      edges: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            source: { type: Type.STRING },
            target: { type: Type.STRING },
            type: { type: Type.STRING },
            description: { type: Type.STRING },
            strength: { type: Type.NUMBER }
          }
        }
      }
    }
  };
  return callAI(provider, prompt, systemInstruction, schema);
}

export async function processPlotContent(
  text: string, 
  task: TaskType,
  context: string = "",
  provider: AIProvider = 'gemini'
): Promise<PlotBranch[]> {
  const prompts = {
    [TaskType.POLISH]: `润色以下段落，输出4个版本（JSON数组）：\n内容：${text}`,
    [TaskType.BRANCH]: `基于当前情节推演三个后续分支（JSON数组）：\n内容：${text}\n全局背景：${context}`,
    [TaskType.STRUCTURE]: `重构叙事逻辑，提取伏笔和关键线索（JSON数组）：\n内容：${text}`,
    [TaskType.CONFLICT]: `在此注入激烈的冲突点或反转方案（JSON数组）：\n内容：${text}`,
    [TaskType.ANALYZE_RELATIONS]: ``
  };

  const result = await callAI(provider, prompts[task], "你是一位深谙戏剧张力的文学编辑。请返回包含 title, content, type, themeColor, icon 的 JSON 数组。", BRANCH_SCHEMA);
  return result.map((item: any, index: number) => ({
    ...item,
    id: `${task}-${index}-${Date.now()}`
  }));
}
