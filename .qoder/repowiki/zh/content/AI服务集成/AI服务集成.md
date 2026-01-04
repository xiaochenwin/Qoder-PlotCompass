# AI服务集成

<cite>
**本文引用的文件列表**
- [services/geminiService.ts](file://services/geminiService.ts)
- [types.ts](file://types.ts)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts)
- [App.tsx](file://App.tsx)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx)
- [components/BranchCard.tsx](file://components/BranchCard.tsx)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx)
- [components/RelationMap.tsx](file://components/RelationMap.tsx)
- [package.json](file://package.json)
- [README.md](file://README.md)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖分析](#依赖分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本项目围绕“灵感罗盘”这一创意写作辅助工具，通过统一的服务层封装，将不同AI提供商（Gemini、DeepSeek、Qwen、OpenRouter）的通信抽象化，形成可插拔的AI服务层。核心服务层位于 geminiService.ts，负责：
- 根据 activeProvider 参数路由到对应AI提供商
- 与 @google/genai SDK 集成（Gemini）
- 通过兼容接口对接 OpenAI 兼容的第三方平台（DeepSeek、Qwen、OpenRouter）
- 提供结构化数据生成能力（JSON Schema）
- 管理密钥来源（本地加密存储与环境变量回退）

同时，App.tsx 作为前端入口，协调 UI 交互、任务调度与服务调用；types.ts 定义了输入/输出数据模型；components 下的多个组件负责展示与交互。

## 项目结构
项目采用按功能域划分的组织方式：
- services：服务层（geminiService.ts、apiKeyManager.ts）
- components：UI 组件（ApiKeyConfigModal、BranchCard、ProjectGenesisModal、RelationMap）
- 类型定义：types.ts
- 应用入口：App.tsx
- 依赖声明：package.json
- 说明文档：README.md

```mermaid
graph TB
subgraph "前端"
UI_App["App.tsx"]
UI_BranchCard["BranchCard.tsx"]
UI_ApiKeyModal["ApiKeyConfigModal.tsx"]
UI_GenesisModal["ProjectGenesisModal.tsx"]
UI_RelationMap["RelationMap.tsx"]
end
subgraph "服务层"
Svc_Gemini["geminiService.ts"]
Svc_KeyMgr["apiKeyManager.ts"]
end
subgraph "类型与配置"
Types["types.ts"]
Pkg["package.json"]
Readme["README.md"]
end
subgraph "外部AI提供商"
GEMINI["@google/genai"]
DEEPSEEK["DeepSeek"]
QWEN["Qwen"]
OPENROUTER["OpenRouter"]
end
UI_App --> Svc_Gemini
UI_App --> Svc_KeyMgr
UI_BranchCard --> UI_App
UI_ApiKeyModal --> Svc_KeyMgr
UI_GenesisModal --> Svc_Gemini
UI_RelationMap --> UI_App
Svc_Gemini --> GEMINI
Svc_Gemini --> DEEPSEEK
Svc_Gemini --> QWEN
Svc_Gemini --> OPENROUTER
UI_App --- Types
Svc_Gemini --- Types
Svc_KeyMgr --- Types
Pkg --> GEMINI
Pkg --> DEEPSEEK
Pkg --> QWEN
Pkg --> OPENROUTER
```

图表来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)
- [package.json](file://package.json#L1-L24)

章节来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)
- [package.json](file://package.json#L1-L24)

## 核心组件
- 服务层（geminiService.ts）
  - callAI：通用请求分发器，依据 provider 决策调用路径（@google/genai 或 OpenAI 兼容接口），支持结构化 JSON 输出与错误处理
  - generateProjectGenesis：生成包含10卷100章的创作蓝图（结构化输出）
  - generateChapterDraft：基于上下文生成章节正文草稿
  - analyzeRelations：将文本解析为人物关系图（节点与边）
  - processPlotContent：根据任务类型（润色、分支、结构、冲突）生成 PlotBranch[]
- 数据模型（types.ts）
  - TaskType：任务枚举
  - AIProvider：提供商枚举
  - PlotBranch：分支输出模型
  - RelationGraph/RelationNode/RelationEdge：人物关系图模型
  - ProjectData：项目数据聚合模型
- 密钥管理（apiKeyManager.ts）
  - 加密存储、格式校验、导入导出、状态维护
- 前端入口（App.tsx）
  - 状态管理、任务调度、错误提示、历史记录、导出打包
- UI 组件
  - ApiKeyConfigModal：密钥配置与导入
  - BranchCard：分支卡片展示与操作
  - ProjectGenesisModal：蓝图生成与应用
  - RelationMap：人物关系可视化

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)
- [services/geminiService.ts](file://services/geminiService.ts#L174-L254)
- [types.ts](file://types.ts#L2-L71)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L21-L239)
- [App.tsx](file://App.tsx#L30-L510)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L1-L375)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx#L1-L262)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)

## 架构总览
服务层通过 callAI 实现多提供商统一接入：
- Gemini：直接使用 @google/genai SDK，支持结构化输出（responseSchema）
- DeepSeek/Qwen/OpenRouter：通过 OpenAI 兼容接口，统一消息格式与响应解析
- 密钥来源：优先从本地加密存储读取，若为空则回退至环境变量
- 错误处理：统一抛出可读错误信息，便于前端展示

```mermaid
sequenceDiagram
participant UI as "App.tsx"
participant Svc as "geminiService.ts"
participant Key as "apiKeyManager.ts"
participant SDK as "@google/genai"
participant API as "第三方AI API"
UI->>Svc : 调用 generateChapterDraft/processPlotContent
Svc->>Key : getApiKey(provider)
Key-->>Svc : 返回密钥或空
alt 本地无密钥
Svc->>Svc : 回退到环境变量
end
alt provider === 'gemini'
Svc->>SDK : new GoogleGenAI(key)
SDK-->>Svc : generateContent(...)
Svc-->>UI : 文本或JSON
else provider ∈ {'deepseek','qwen','openrouter'}
Svc->>API : POST /chat/completions
API-->>Svc : choices[0].message.content
Svc-->>UI : 文本或JSON
end
```

图表来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L118-L127)
- [App.tsx](file://App.tsx#L134-L186)

## 详细组件分析

### 服务层：geminiService.ts
- 通用请求分发器 callAI
  - 密钥获取顺序：本地加密存储 → 环境变量回退
  - Gemini 路径：使用 @google/genai SDK，支持 systemInstruction 与 responseSchema
  - OpenAI 兼容路径：统一 endpoint/model/message 格式，OpenRouter 特有请求头
  - 结构化输出：当提供 responseSchema 时，强制 JSON 输出并进行正则提取与解析
  - 错误处理：统一抛出带提供商与状态码的错误信息
- generateProjectGenesis
  - 输入：概念、提供商、题材
  - 输出：包含世界观、人物、大纲与10卷100章蓝图的结构化对象
  - 使用 PROJECT_GENESIS_SCHEMA 进行约束
- generateChapterDraft
  - 输入：章节标题、世界观、人物、大纲、前情摘要、提供商
  - 输出：章节正文草稿
- analyzeRelations
  - 输入：项目上下文
  - 输出：RelationGraph（nodes/edges）
- processPlotContent
  - 输入：文本、任务类型、上下文、提供商
  - 输出：PlotBranch[]（带唯一 id）
  - 任务类型映射：润色、分支、结构、冲突
  - 使用 BRANCH_SCHEMA 约束输出结构

```mermaid
flowchart TD
Start(["进入 callAI"]) --> GetKey["获取密钥<br/>优先本地存储，否则回退环境变量"]
GetKey --> KeyOK{"密钥有效？"}
KeyOK --> |否| ThrowErr["抛出未配置密钥错误"]
KeyOK --> |是| Provider{"provider 是 'gemini' ?"}
Provider --> |是| GenaiCall["调用 @google/genai SDK<br/>generateContent(...)"]
Provider --> |否| CompatCall["构造 OpenAI 兼容请求<br/>POST /chat/completions"]
GenaiCall --> ParseGenai["解析响应文本或JSON"]
CompatCall --> ParseCompat["解析 choices[0].message.content<br/>必要时正则提取JSON"]
ParseGenai --> Return["返回结果"]
ParseCompat --> Return
ThrowErr --> End(["结束"])
Return --> End
```

图表来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L10-L136)
- [services/geminiService.ts](file://services/geminiService.ts#L138-L178)
- [services/geminiService.ts](file://services/geminiService.ts#L180-L197)
- [services/geminiService.ts](file://services/geminiService.ts#L199-L233)
- [services/geminiService.ts](file://services/geminiService.ts#L235-L254)

### 数据模型：types.ts
- 任务类型：POLISH、BRANCH、STRUCTURE、CONFLICT、ANALYZE_RELATIONS
- 提供商：'gemini' | 'deepseek' | 'qwen' | 'openrouter'
- 输出模型：
  - PlotBranch：id、type、title、content、themeColor、icon
  - RelationNode：id、name、role、description
  - RelationEdge：source、target、type、description、strength
  - RelationGraph：nodes[]、edges[]
  - ProjectData：worldview、characters、outline、volumes[]、relations
- 辅助类型：ProcessingState、Chapter、Volume、SelectedAsset

```mermaid
erDiagram
PLOT_BRANCH {
string id PK
string type
string title
string content
string themeColor
string icon
}
RELATION_NODE {
string id PK
string name
string role
string description
}
RELATION_EDGE {
string source
string target
string type
string description
number strength
}
RELATION_GRAPH {
array nodes
array edges
}
PROJECT_DATA {
string worldview
string characters
string outline
array volumes
object relations
}
RELATION_GRAPH ||--o{ RELATION_NODE : "包含"
RELATION_GRAPH ||--o{ RELATION_EDGE : "包含"
PROJECT_DATA ||--o{ RELATION_GRAPH : "包含"
```

图表来源
- [types.ts](file://types.ts#L12-L71)

章节来源
- [types.ts](file://types.ts#L2-L71)

### 密钥管理：apiKeyManager.ts
- 加密存储：Base64 + 盐值混淆，避免明文存储
- 格式校验：针对不同提供商的简单规则
- 状态维护：valid/invalid/untested/empty
- 导入导出：支持从环境变量批量导入
- UI 集成：提供遮罩显示、查询、删除、清空等能力

```mermaid
classDiagram
class ApiKeyManager {
+encrypt(apiKey) string
+decrypt(encrypted) string
+maskApiKey(apiKey) string
+validateApiKey(provider, apiKey) bool
+saveApiKey(provider, apiKey) void
+getApiKey(provider) string
+getAllKeys() ApiKeyStorage
+getKeyConfig(provider) ApiKeyConfig
+deleteApiKey(provider) void
+clearAllKeys() void
+updateKeyStatus(provider, status) void
+hasAnyKey() bool
+importKeys(keys) void
+importFromEnv() void
}
```

图表来源
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L21-L239)

章节来源
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L21-L239)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L105-L166)

### 前端入口：App.tsx
- 状态与历史：project、history、future、selected
- 任务调度：handleTask 调用 processPlotContent，handleAIDraft 调用 generateChapterDraft
- 错误处理：统一设置 error 并弹窗提示
- 导出打包：使用 JSZip 生成压缩包
- Provider 切换：activeProvider 影响服务层调用目标

```mermaid
sequenceDiagram
participant User as "用户"
participant UI as "App.tsx"
participant Svc as "geminiService.ts"
User->>UI : 点击“剧情推演/润色/冲突注入”
UI->>UI : 校验输入与密钥
UI->>Svc : processPlotContent(text, task, context, activeProvider)
Svc-->>UI : 返回 PlotBranch[]
UI->>UI : 更新 branches 显示
UI-->>User : 展示分支卡片
```

图表来源
- [App.tsx](file://App.tsx#L162-L186)
- [services/geminiService.ts](file://services/geminiService.ts#L235-L254)

章节来源
- [App.tsx](file://App.tsx#L30-L510)

### UI 组件
- ApiKeyConfigModal：密钥配置、导入、状态展示
- BranchCard：分支采纳、复制、继续推演
- ProjectGenesisModal：概念输入、题材选择、蓝图生成与应用
- RelationMap：人物关系可视化（节点布局与连线样式）

章节来源
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L1-L375)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [components/ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx#L1-L262)
- [components/RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)

## 依赖分析
- 依赖关系
  - App.tsx 依赖 geminiService.ts 与 apiKeyManager.ts
  - geminiService.ts 依赖 @google/genai 与 types.ts
  - apiKeyManager.ts 依赖 types.ts
  - UI 组件依赖 types.ts 与服务层
- 外部依赖
  - @google/genai：Gemini SDK
  - jszip：导出打包
  - react/react-dom：UI 框架
- 环境变量
  - 支持 GEMINI_API_KEY、DEEPSEEK_API_KEY、QWEN_API_KEY、OPENROUTER_API_KEY、API_KEY（通用回退）

```mermaid
graph LR
App["App.tsx"] --> Svc["geminiService.ts"]
App --> Key["apiKeyManager.ts"]
Svc --> Types["types.ts"]
Key --> Types
Svc --> SDK["@google/genai"]
App --> UI1["BranchCard.tsx"]
App --> UI2["ApiKeyConfigModal.tsx"]
App --> UI3["ProjectGenesisModal.tsx"]
App --> UI4["RelationMap.tsx"]
App --> Zip["jszip"]
```

图表来源
- [App.tsx](file://App.tsx#L1-L510)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L255)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)
- [types.ts](file://types.ts#L1-L71)
- [package.json](file://package.json#L11-L16)

章节来源
- [package.json](file://package.json#L11-L16)
- [README.md](file://README.md#L16-L21)

## 性能考虑
- 结构化输出优化
  - Gemini 直接使用 responseSchema，减少后处理成本
  - 其他提供商通过 response_format 与提示词约束，提升稳定性
- 响应解析
  - 对非 Gemini 提供商，采用正则提取 JSON，避免二次解析失败
- 并发与超时
  - 当前实现未显式设置超时，建议在 fetch 调用处增加 AbortController 与超时控制，防止长时间阻塞 UI
- 缓存与重试
  - 可在服务层引入轻量缓存与指数退避重试，提升弱网环境下的可用性
- 密钥读取
  - 本地存储一次性读取，避免频繁 IO；可在 UI 层缓存密钥状态

[本节为通用性能建议，不直接分析具体文件]

## 故障排查指南
- 未配置 API 密钥
  - 现象：调用前检查失败，弹出错误提示
  - 处理：打开 ApiKeyConfigModal 配置对应提供商密钥，或在环境变量中设置
- 第三方 API 返回错误
  - 现象：统一抛出包含提供商与状态码的错误信息
  - 处理：检查密钥有效性、网络连通性、模型可用性
- 结构化输出解析失败
  - 现象：返回的 JSON 不合规，触发解析异常
  - 处理：调整提示词、切换模型、确保 responseSchema 与实际输出一致
- 关系分析无数据
  - 现象：RelationMap 显示“暂无人物关系数据”
  - 处理：先生成或导入项目数据，再执行关系分析

章节来源
- [services/geminiService.ts](file://services/geminiService.ts#L28-L43)
- [services/geminiService.ts](file://services/geminiService.ts#L117-L134)
- [App.tsx](file://App.tsx#L134-L186)
- [components/ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx#L115-L138)

## 结论
本项目通过服务层抽象，实现了对多家 AI 提供商的统一接入与结构化输出能力。geminiService.ts 以 callAI 为核心，结合 @google/genai SDK 与 OpenAI 兼容接口，满足不同场景需求。配合本地加密密钥管理与完善的 UI 交互，为创意写作提供了高效、稳定的智能辅助能力。建议后续补充超时控制与重试机制，进一步提升用户体验与鲁棒性。

[本节为总结性内容，不直接分析具体文件]

## 附录
- 快速开始
  - 安装依赖：npm install
  - 设置密钥：在 .env.local 中配置 GEMINI_API_KEY
  - 启动应用：npm run dev
- 数据流概览
  - 前端组件通过 App.tsx 调用服务层
  - 服务层根据 activeProvider 决定调用路径
  - 外部 API 返回文本或 JSON，服务层统一解析并返回给前端

章节来源
- [README.md](file://README.md#L16-L21)