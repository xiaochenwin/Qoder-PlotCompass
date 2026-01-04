# API参考

<cite>
**本文档引用的文件**
- [services/geminiService.ts](file://services/geminiService.ts)
- [types.ts](file://types.ts)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx)
- [components/BranchCard.tsx](file://components/BranchCard.tsx)
- [components/RelationMap.tsx](file://components/RelationMap.tsx)
- [App.tsx](file://App.tsx)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖分析](#依赖分析)
7. [性能考虑](#性能考虑)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件为 geminiService.ts 中公开函数的详细 API 文档，聚焦以下四个函数：
- generateProjectGenesis：生成完整作品的创作蓝图（10卷100章）
- generateChapterDraft：根据上下文生成章节正文草稿
- analyzeRelations：从文本中抽取人物关系图谱（节点与边）
- processPlotContent：对输入文本执行多种创作任务（润色、分支推演、结构重组、冲突注入）

文档涵盖参数说明（类型、默认值、含义）、返回值类型（引用 types.ts 中的 PlotBranch[]、RelationGraph 等接口定义）、调用示例、activeProvider 参数如何影响请求路由到 Gemini、DeepSeek、Qwen 或 OpenRouter，以及错误处理机制。同时说明 responseSchema 在确保结构化 JSON 输出中的作用，并给出前端组件调用这些服务函数的实际路径。

## 项目结构
该应用采用“服务层 + 类型定义 + 前端组件”的分层设计：
- 服务层：geminiService.ts 提供统一的 AI 请求分发与结构化输出能力；apiKeyManager.ts 负责密钥的本地存储与校验。
- 类型定义：types.ts 定义了任务类型、AI 提供商枚举、PlotBranch、RelationGraph 等核心接口。
- 前端组件：App.tsx 作为主控制器，调用服务函数；ProjectGenesisModal.tsx、BranchCard.tsx、RelationMap.tsx 等负责 UI 展示与交互。

```mermaid
graph TB
subgraph "前端"
APP["App.tsx"]
GENESIS["ProjectGenesisModal.tsx"]
BRANCH["BranchCard.tsx"]
RELATION["RelationMap.tsx"]
KEYMODAL["ApiKeyConfigModal.tsx"]
end
subgraph "服务层"
GEMINI["geminiService.ts"]
KEYMGR["apiKeyManager.ts"]
end
subgraph "类型定义"
TYPES["types.ts"]
end
APP --> GEMINI
APP --> KEYMODAL
GENESIS --> GEMINI
BRANCH --> APP
RELATION --> APP
GEMINI --> KEYMGR
GEMINI --> TYPES
APP --> TYPES
KEYMODAL --> KEYMGR
```

图表来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx#L1-L262)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L1-L375)

章节来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)

## 核心组件
本节概述四个公开函数的职责、输入输出与关键行为。

- generateProjectGenesis
  - 功能：生成包含10卷、每卷10章的完整创作蓝图，返回世界观、人物志、全书大纲与章节清单。
  - 返回值：Promise<GenesisData>（由 PROJECT_GENESIS_SCHEMA 确保结构）
  - 关键点：使用 PROJECT_GENESIS_SCHEMA 进行结构化 JSON 输出约束

- generateChapterDraft
  - 功能：基于章节标题与全局背景生成正文草稿
  - 返回值：Promise<string>（纯文本）
  - 关键点：可选 previousContext 用于承接上下文

- analyzeRelations
  - 功能：从给定文本中抽取人物关系图谱（nodes、edges）
  - 返回值：Promise<RelationGraph>
  - 关键点：schema 保证 nodes 与 edges 的字段完整性

- processPlotContent
  - 功能：对输入文本执行多项创作任务（润色、分支推演、结构重组、冲突注入），统一返回 PlotBranch[]
  - 返回值：Promise<PlotBranch[]>
  - 关键点：BRANCH_SCHEMA 确保返回数组元素包含 id、title、content、type、themeColor、icon；函数内部为每个结果追加唯一 id

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L174-L254)
- [types.ts](file://types.ts#L12-L56)

## 架构总览
下面的序列图展示了 activeProvider 如何影响请求路由，以及 responseSchema 在结构化输出中的作用。

```mermaid
sequenceDiagram
participant UI as "前端组件<br/>App.tsx"
participant Service as "geminiService.ts<br/>callAI()"
participant Manager as "apiKeyManager.ts"
participant Gemini as "GoogleGenAI"
participant Others as "第三方平台<br/>DeepSeek/Qwen/OpenRouter"
UI->>Service : 调用函数(含 provider)
Service->>Manager : getApiKey(provider)
alt 本地未配置
Service->>Service : 读取环境变量(API_KEY/GEMINI_API_KEY/DEEPSEEK_API_KEY/QWEN_API_KEY/OPENROUTER_API_KEY)
end
alt API密钥缺失
Service-->>UI : 抛出错误(提示配置密钥)
else 存在密钥
alt provider === 'gemini'
Service->>Gemini : new GoogleGenAI(key)
Gemini-->>Service : 生成内容(可带responseSchema)
else provider ∈ {'deepseek','qwen','openrouter'}
Service->>Others : fetch(endpoint, {model, messages, response_format})
Others-->>Service : 返回choices[0].message.content
Service->>Service : 若有responseSchema则解析JSON
end
Service-->>UI : 返回结构化数据或纯文本
end
```

图表来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L118-L127)

## 详细组件分析

### 函数一：generateProjectGenesis
- 函数签名
  - generateProjectGenesis(concept: string, provider: AIProvider = 'gemini', genre: string = "通用"): Promise<GenesisData>
- 参数
  - concept: string
    - 含义：作品灵感种子（例如主题、背景、核心冲突等）
    - 默认值：无
  - provider: AIProvider = 'gemini'
    - 含义：AI 提供商选择（'gemini' | 'deepseek' | 'qwen' | 'openrouter'）
    - 默认值：'gemini'
  - genre: string = "通用"
    - 含义：作品题材标签，用于系统指令定制
    - 默认值："通用"
- 返回值
  - Promise<GenesisData>
  - 结构由 PROJECT_GENESIS_SCHEMA 约束，包含 worldview、characters、outline、volumes（10项，每项含 title 与包含10个章节标题的 chapters 数组）
- 调用示例（前端组件路径）
  - App.tsx 中通过 ProjectGenesisModal.tsx 的 onGenerate 回调调用
  - 示例路径：[App.tsx](file://App.tsx#L492-L497)
- 错误处理
  - 当 provider 对应密钥缺失时，抛出错误，提示用户在右上角“API 配置”中设置
  - 第三方平台请求失败时，抛出包含状态码与错误消息的错误
- responseSchema 作用
  - 使用 PROJECT_GENESIS_SCHEMA 约束返回 JSON 结构，确保 volumns 数组长度与章节数组长度满足预期

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L174-L178)
- [services/geminiService.ts](file://services/geminiService.ts#L138-L157)
- [types.ts](file://types.ts#L58-L64)
- [App.tsx](file://App.tsx#L492-L497)

### 函数二：generateChapterDraft
- 函数签名
  - generateChapterDraft(chapterTitle: string, worldview: string, characters: string, outline: string, previousContext: string = "", provider: AIProvider = 'gemini'): Promise<string>
- 参数
  - chapterTitle: string
    - 含义：待生成章节的标题
    - 默认值：无
  - worldview: string
    - 含义：作品的世界观背景
    - 默认值：无
  - characters: string
    - 含义：人物关系与角色概要
    - 默认值：无
  - outline: string
    - 含义：全书大纲
    - 默认值：无
  - previousContext: string = ""
    - 含义：前情摘要，用于承接上下文
    - 默认值：""
  - provider: AIProvider = 'gemini'
    - 含义：AI 提供商
    - 默认值：'gemini'
- 返回值
  - Promise<string>（纯文本正文）
- 调用示例（前端组件路径）
  - App.tsx 中章节撰写按钮触发，调用 generateChapterDraft
  - 示例路径：[App.tsx](file://App.tsx#L134-L160)
- 错误处理
  - 密钥缺失时抛错并弹窗提示
  - 第三方平台请求失败时抛错，包含状态码与错误消息
- responseSchema 作用
  - 本函数不使用 responseSchema，返回纯文本

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L180-L197)
- [App.tsx](file://App.tsx#L134-L160)

### 函数三：analyzeRelations
- 函数签名
  - analyzeRelations(projectContext: string, provider: AIProvider = 'gemini'): Promise<RelationGraph>
- 参数
  - projectContext: string
    - 含义：包含角色与关系的原始文本
    - 默认值：无
  - provider: AIProvider = 'gemini'
    - 含义：AI 提供商
    - 默认值：'gemini'
- 返回值
  - Promise<RelationGraph>
  - RelationGraph 接口定义：nodes（RelationNode[]）、edges（RelationEdge[]）
- 调用示例（前端组件路径）
  - App.tsx 中可结合项目数据调用，用于渲染 RelationMap.tsx
  - 示例路径：[App.tsx](file://App.tsx#L402-L403)
- 错误处理
  - 密钥缺失时抛错
  - 第三方平台请求失败时抛错
  - 若返回内容无法解析为合法 JSON，抛错提示检查 API 配置或更换模型
- responseSchema 作用
  - 使用自定义 schema 约束 nodes 与 edges 的字段结构，确保 nodes 包含 id/name/role/description，edges 包含 source/target/type/description/strength

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L199-L233)
- [types.ts](file://types.ts#L38-L56)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)

### 函数四：processPlotContent
- 函数签名
  - processPlotContent(text: string, task: TaskType, context: string = "", provider: AIProvider = 'gemini'): Promise<PlotBranch[]>
- 参数
  - text: string
    - 含义：待处理的输入文本
    - 默认值：无
  - task: TaskType
    - 含义：任务类型（POLISH、BRANCH、STRUCTURE、CONFLICT、ANALYZE_RELATIONS）
    - 默认值：无
  - context: string = ""
    - 含义：全局背景（如世界观、人物志、大纲），用于分支推演等任务
    - 默认值：""
  - provider: AIProvider = 'gemini'
    - 含义：AI 提供商
    - 默认值：'gemini'
- 返回值
  - Promise<PlotBranch[]>
  - PlotBranch 接口定义：id、title、content、type、themeColor、icon
- 调用示例（前端组件路径）
  - App.tsx 中点击“文采润色/剧情推演/逻辑重组/冲突注入”按钮触发
  - 示例路径：[App.tsx](file://App.tsx#L162-L186)
- 错误处理
  - 密钥缺失时抛错并弹窗提示
  - 第三方平台请求失败时抛错
  - 若返回内容无法解析为合法 JSON，抛错提示检查 API 配置或更换模型
- responseSchema 作用
  - 使用 BRANCH_SCHEMA 约束返回数组元素，确保每个元素包含 title、content、type、themeColor、icon；函数内部为每个结果追加唯一 id（格式为 task-index-timestamp）

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L235-L254)
- [types.ts](file://types.ts#L12-L19)
- [types.ts](file://types.ts#L2-L8)
- [App.tsx](file://App.tsx#L162-L186)

### activeProvider 参数与请求路由
- 路由规则
  - provider === 'gemini'：使用 GoogleGenAI SDK，直接调用 generateContent，支持 responseMimeType 与 responseSchema
  - provider ∈ {'deepseek','qwen','openrouter'}：通过 fetch 发送 OpenAI 兼容的 chat/completions 请求
- 特殊处理
  - OpenRouter：额外添加 HTTP-Referer 与 X-Title 请求头
  - response_format=json_object：在部分模型上启用强制 JSON 模式
- 密钥来源
  - 优先从 apiKeyManager 读取本地存储的密钥
  - 若本地未配置，则尝试从环境变量读取（向后兼容）

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L118-L127)

### responseSchema 在结构化输出中的作用
- PROJECT_GENESIS_SCHEMA
  - 约束返回对象必须包含 worldview、characters、outline、volumes，且 volumes 必须为10项，每项包含 title 与包含10个章节标题的 chapters 数组
- BRANCH_SCHEMA
  - 约束返回数组元素必须包含 title、content、type、themeColor、icon
- analyzeRelations 内部 schema
  - 约束 nodes 与 edges 的字段结构，确保数据一致性
- 解析策略
  - 当 responseSchema 存在时，若模型返回非纯 JSON（如包含 Markdown 包裹），会尝试从内容中提取最内层 JSON 并解析；解析失败则抛错

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L138-L172)
- [services/geminiService.ts](file://services/geminiService.ts#L199-L233)
- [services/geminiService.ts](file://services/geminiService.ts#L235-L254)

### 前端组件调用示例（路径）
- 生成创作蓝图
  - ProjectGenesisModal.tsx -> App.tsx -> generateProjectGenesis
  - 路径参考：[App.tsx](file://App.tsx#L492-L497)
- 章节草稿
  - App.tsx -> generateChapterDraft
  - 路径参考：[App.tsx](file://App.tsx#L134-L160)
- 创作任务（润色/推演/重组/冲突）
  - App.tsx -> processPlotContent
  - 路径参考：[App.tsx](file://App.tsx#L162-L186)
- 人物关系可视化
  - App.tsx -> analyzeRelations -> RelationMap.tsx
  - 路径参考：[App.tsx](file://App.tsx#L402-L403)，[components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)

章节来源
- [App.tsx](file://App.tsx#L134-L186)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx#L1-L262)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)

## 依赖分析
- 组件耦合
  - App.tsx 依赖 geminiService.ts 的四个函数与 types.ts 的接口定义
  - ProjectGenesisModal.tsx、BranchCard.tsx、RelationMap.tsx、ApiKeyConfigModal.tsx 分别消费服务层与类型定义
- 外部依赖
  - GoogleGenAI SDK（gemini）
  - fetch（第三方平台）
  - localStorage（apiKeyManager.ts）
- 循环依赖
  - 未发现循环依赖

```mermaid
graph LR
APP["App.tsx"] --> GEMINI["geminiService.ts"]
APP --> TYPES["types.ts"]
GENESIS["ProjectGenesisModal.tsx"] --> GEMINI
BRANCH["BranchCard.tsx"] --> APP
RELATION["RelationMap.tsx"] --> APP
KEYMODAL["ApiKeyConfigModal.tsx"] --> KEYMGR["apiKeyManager.ts"]
GEMINI --> KEYMGR
GEMINI --> TYPES
```

图表来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)

章节来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)

## 性能考虑
- 结构化输出
  - 使用 responseSchema 可提升解析成功率与稳定性，减少后处理成本
- 请求头与模式
  - 在支持的模型上启用 response_format=json_object，有助于减少解析失败
- 缓存与重试
  - 建议在前端增加请求重试与缓存策略（如按 provider+prompt 哈希缓存），避免重复请求
- 并发控制
  - 合理限制并发请求数量，避免触发第三方平台限流

## 故障排除指南
- API 密钥缺失
  - 现象：调用任一函数时抛出错误，提示“未配置 API 密钥”
  - 处理：打开右上角“API 配置”，在 ApiKeyConfigModal.tsx 中为对应提供商填写密钥
  - 参考：[services/geminiService.ts](file://services/geminiService.ts#L28-L43)，[components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L115-L138)
- 第三方平台请求失败
  - 现象：抛出包含状态码与错误消息的错误
  - 处理：检查网络、密钥有效性、模型可用性；必要时切换至其他提供商
  - 参考：[services/geminiService.ts](file://services/geminiService.ts#L117-L120)
- 返回内容格式错误
  - 现象：解析 JSON 失败，提示“返回的创作数据格式有误”
  - 处理：检查 responseSchema 是否与系统指令一致；更换模型或调整提示词
  - 参考：[services/geminiService.ts](file://services/geminiService.ts#L125-L134)
- 前端未配置密钥导致调用失败
  - 现象：App.tsx 中检测到密钥为空，弹窗提示“请先配置 PROVIDER 的 API 密钥”
  - 处理：打开 ApiKeyConfigModal.tsx 配置密钥
  - 参考：[App.tsx](file://App.tsx#L140-L145)，[App.tsx](file://App.tsx#L168-L173)

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L28-L43)
- [services/geminiService.ts](file://services/geminiService.ts#L117-L134)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L115-L138)
- [App.tsx](file://App.tsx#L140-L145)
- [App.tsx](file://App.tsx#L168-L173)

## 结论
geminiService.ts 提供了统一的结构化 AI 输出能力，通过 responseSchema 与多提供商路由，实现了稳定可靠的创作辅助功能。配合 App.tsx 与各类组件，用户可以便捷地生成创作蓝图、生成章节草稿、抽取人物关系并进行多维度的剧情推演。建议在生产环境中完善重试与缓存策略，并持续优化提示词与 schema，以进一步提升输出质量与稳定性。

## 附录
- 类型定义速览
  - AIProvider：'gemini' | 'deepseek' | 'qwen' | 'openrouter'
  - TaskType：'POLISH' | 'BRANCH' | 'STRUCTURE' | 'CONFLICT' | 'ANALYZE_RELATIONS'
  - PlotBranch：id、title、content、type、themeColor、icon
  - RelationGraph：nodes（RelationNode[]）、edges（RelationEdge[]）
- 前端组件职责
  - App.tsx：主控制器，协调服务调用与状态管理
  - ProjectGenesisModal.tsx：触发 generateProjectGenesis 并应用结果
  - BranchCard.tsx：展示 processPlotContent 的返回分支
  - RelationMap.tsx：渲染 analyzeRelations 的关系图谱
  - ApiKeyConfigModal.tsx：密钥配置与导入

章节来源
- [types.ts](file://types.ts#L10-L10)
- [types.ts](file://types.ts#L2-L8)
- [types.ts](file://types.ts#L12-L19)
- [types.ts](file://types.ts#L38-L56)
- [App.tsx](file://App.tsx#L1-L510)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx#L1-L262)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L1-L375)