# AI请求分发器

<cite>
**本文档引用的文件**
- [types.ts](file://types.ts)
- [geminiService.ts](file://services/geminiService.ts)
- [apiKeyManager.ts](file://services/apiKeyManager.ts)
- [App.tsx](file://App.tsx)
- [ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx)
- [ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx)
- [.env.example](file://.env.example)
- [README.md](file://README.md)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)

## 简介

PlotCompass灵感罗盘项目中的AI请求分发器是一个高度模块化的系统，负责统一管理多个AI服务商的API调用。该分发器通过单一接口抽象不同的AI服务提供商，包括Google Gemini原生SDK和DeepSeek、Qwen、OpenRouter等兼容OpenAI接口的RESTful服务。

该系统的核心价值在于：
- **统一API接口**：为上层业务逻辑提供一致的调用体验
- **多服务商支持**：无缝切换不同的AI服务提供商
- **结构化输出**：通过JSON Schema确保AI输出的可预测性
- **密钥管理**：安全地存储和管理多个服务商的API密钥

## 项目结构

项目采用清晰的分层架构，主要包含以下核心模块：

```mermaid
graph TB
subgraph "应用层"
App[App.tsx 主应用]
UI[UI组件<br/>ApiKeyConfigModal.tsx<br/>ProjectGenesisModal.tsx]
end
subgraph "服务层"
Gemini[geminiService.ts<br/>AI请求分发器]
APIKey[apiKeyManager.ts<br/>密钥管理器]
end
subgraph "类型定义"
Types[types.ts<br/>AIProvider枚举<br/>数据模型]
end
subgraph "外部服务"
GeminiSDK[Google GenAI SDK]
DeepSeek[DeepSeek API]
Qwen[Qwen API]
OpenRouter[OpenRouter API]
end
App --> Gemini
App --> APIKey
App --> UI
Gemini --> Types
Gemini --> APIKey
Gemini --> GeminiSDK
Gemini --> DeepSeek
Gemini --> Qwen
Gemini --> OpenRouter
UI --> APIKey
```

**图表来源**
- [App.tsx](file://App.tsx#L1-L510)
- [geminiService.ts](file://services/geminiService.ts#L1-L255)
- [apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)

**章节来源**
- [App.tsx](file://App.tsx#L1-L510)
- [types.ts](file://types.ts#L1-L71)

## 核心组件

### AIProvider枚举定义

系统通过`AIProvider`枚举定义支持的AI服务提供商：

```mermaid
classDiagram
class AIProvider {
<<enumeration>>
+gemini
+deepseek
+qwen
+openrouter
}
class TaskType {
<<enumeration>>
+POLISH
+BRANCH
+STRUCTURE
+CONFLICT
+ANALYZE_RELATIONS
}
AIProvider --> TaskType : "用于任务路由"
```

**图表来源**
- [types.ts](file://types.ts#L10-L8)

### callAI函数核心实现

`callAI`函数是整个系统的中枢，负责根据提供商类型执行不同的处理逻辑：

```mermaid
flowchart TD
Start([函数入口]) --> GetKey["获取API密钥"]
GetKey --> ValidateKey{"密钥有效?"}
ValidateKey --> |否| ThrowError["抛出配置错误"]
ValidateKey --> |是| CheckProvider{"提供商类型"}
CheckProvider --> |gemini| GeminiPath["使用Google GenAI SDK"]
CheckProvider --> |其他| RestPath["使用RESTful API"]
GeminiPath --> GeminiConfig["配置Gemini参数"]
GeminiConfig --> GeminiCall["调用generateContent"]
GeminiCall --> GeminiParse["解析响应"]
RestPath --> EndpointMap["映射API端点"]
EndpointMap --> ModelMap["映射模型名称"]
ModelMap --> EnhancePrompt["增强提示词"]
EnhancePrompt --> BuildHeaders["构建请求头"]
BuildHeaders --> BuildBody["构建请求体"]
BuildBody --> FetchCall["发送HTTP请求"]
FetchCall --> CheckResponse{"响应成功?"}
CheckResponse --> |否| ThrowFetchError["抛出HTTP错误"]
CheckResponse --> |是| ParseResponse["解析JSON响应"]
GeminiParse --> ReturnResult["返回结果"]
ParseResponse --> ReturnResult
ThrowError --> End([函数退出])
ThrowFetchError --> End
ReturnResult --> End
```

**图表来源**
- [geminiService.ts](file://services/geminiService.ts#L10-L136)

**章节来源**
- [geminiService.ts](file://services/geminiService.ts#L10-L136)

## 架构概览

系统采用分层架构设计，实现了高度的模块化和可扩展性：

```mermaid
graph TB
subgraph "用户界面层"
UI[React组件<br/>App.tsx<br/>ApiKeyConfigModal.tsx<br/>ProjectGenesisModal.tsx]
end
subgraph "业务逻辑层"
Business[业务函数<br/>generateProjectGenesis<br/>processPlotContent<br/>analyzeRelations]
end
subgraph "AI服务层"
Dispatcher[callAI分发器]
GeminiHandler[Gemini处理器]
OpenAIHandler[OpenAI兼容处理器]
end
subgraph "基础设施层"
KeyManager[密钥管理器]
Config[配置管理]
end
UI --> Business
Business --> Dispatcher
Dispatcher --> GeminiHandler
Dispatcher --> OpenAIHandler
Dispatcher --> KeyManager
KeyManager --> Config
```

**图表来源**
- [App.tsx](file://App.tsx#L1-L510)
- [geminiService.ts](file://services/geminiService.ts#L174-L254)
- [apiKeyManager.ts](file://services/apiKeyManager.ts#L21-L239)

## 详细组件分析

### callAI函数实现详解

#### 参数设计与职责

callAI函数的设计体现了清晰的职责分离：

| 参数名 | 类型 | 必填 | 描述 | 示例 |
|--------|------|------|------|------|
| `provider` | `AIProvider` | 是 | 目标AI服务商 | `'gemini' \| 'deepseek' \| 'qwen' \| 'openrouter'` |
| `prompt` | `string` | 是 | 用户输入的提示词 | `"请生成一个科幻小说的开头"` |
| `systemInstruction` | `string` | 是 | 角色设定和行为约束 | `"你是一个专业的科幻作家"` |
| `responseSchema` | `any` | 否 | JSON Schema定义，用于结构化输出 | `{type: "object", properties: {...}}` |

#### Gemini原生SDK集成

当provider为'gemini'时，系统使用Google官方GenAI SDK：

```mermaid
sequenceDiagram
participant Client as "调用方"
participant Dispatcher as "callAI分发器"
participant GeminiSDK as "Google GenAI SDK"
participant GeminiAPI as "Gemini API"
Client->>Dispatcher : callAI('gemini', prompt, systemInstruction, schema)
Dispatcher->>Dispatcher : 获取Gemini API密钥
Dispatcher->>GeminiSDK : new GoogleGenAI({apiKey})
GeminiSDK->>GeminiAPI : generateContent({
model : "gemini-3-pro-preview",
contents : prompt,
config : {
systemInstruction,
responseMimeType : schema ? "application/json" : "text/plain",
responseSchema : schema
}
})
GeminiAPI-->>GeminiSDK : 结构化响应
GeminiSDK-->>Dispatcher : 文本内容
Dispatcher->>Dispatcher : 解析JSON或返回纯文本
Dispatcher-->>Client : 处理后的结果
```

**图表来源**
- [geminiService.ts](file://services/geminiService.ts#L45-L58)

#### OpenAI兼容RESTful服务集成

对于DeepSeek、Qwen、OpenRouter等服务商，系统使用统一的RESTful接口：

```mermaid
sequenceDiagram
participant Client as "调用方"
participant Dispatcher as "callAI分发器"
participant OpenAICompat as "OpenAI兼容API"
Client->>Dispatcher : callAI('deepseek', prompt, systemInstruction, schema)
Dispatcher->>Dispatcher : 获取DeepSeek API密钥
Dispatcher->>Dispatcher : 映射端点和模型
Dispatcher->>Dispatcher : 增强提示词(添加JSON格式要求)
Dispatcher->>Dispatcher : 构建请求头(含Authorization)
Dispatcher->>Dispatcher : 构建消息数组(system + user)
Dispatcher->>OpenAICompat : POST /chat/completions
OpenAICompat-->>Dispatcher : JSON响应
Dispatcher->>Dispatcher : 提取choices[0].message.content
Dispatcher->>Dispatcher : 解析JSON(如有schema)
Dispatcher-->>Client : 结构化结果
```

**图表来源**
- [geminiService.ts](file://services/geminiService.ts#L60-L136)

#### 结构化输出处理机制

系统通过两种方式确保结构化输出：

1. **Gemini原生Schema支持**：直接使用Google GenAI SDK的responseSchema功能
2. **增强提示词策略**：对OpenAI兼容服务，通过增强提示词强制JSON输出

**章节来源**
- [geminiService.ts](file://services/geminiService.ts#L10-L136)

### 业务函数调用示例

#### generateProjectGenesis函数

该函数专门用于生成完整的项目蓝图：

```mermaid
sequenceDiagram
participant UI as "用户界面"
participant App as "App.tsx"
participant Service as "geminiService.ts"
participant Dispatcher as "callAI分发器"
UI->>App : 用户点击"AI创作"
App->>Service : generateProjectGenesis(concept, provider, genre)
Service->>Service : 构建systemInstruction
Service->>Service : 构建prompt
Service->>Dispatcher : callAI(provider, prompt, systemInstruction, PROJECT_GENESIS_SCHEMA)
Dispatcher->>Dispatcher : 根据provider选择处理路径
Dispatcher-->>Service : 返回结构化项目数据
Service-->>App : 项目蓝图数据
App->>App : 处理并应用到UI
```

**图表来源**
- [geminiService.ts](file://services/geminiService.ts#L174-L178)
- [App.tsx](file://App.tsx#L492-L497)

#### processPlotContent函数

该函数处理各种剧情相关的AI任务：

```mermaid
flowchart TD
Start([开始处理]) --> CheckTask{"任务类型"}
CheckTask --> |POLISH| PolishPrompt["构建润色提示词"]
CheckTask --> |BRANCH| BranchPrompt["构建分支推演提示词"]
CheckTask --> |STRUCTURE| StructurePrompt["构建结构重组提示词"]
CheckTask --> |CONFLICT| ConflictPrompt["构建冲突注入提示词"]
PolishPrompt --> BuildSystem["构建系统指令"]
BranchPrompt --> BuildSystem
StructurePrompt --> BuildSystem
ConflictPrompt --> BuildSystem
BuildSystem --> CallAI["调用callAI函数"]
CallAI --> ParseResult["解析结果并添加唯一ID"]
ParseResult --> ReturnResult["返回PlotBranch数组"]
```

**图表来源**
- [geminiService.ts](file://services/geminiService.ts#L235-L254)

**章节来源**
- [geminiService.ts](file://services/geminiService.ts#L174-L254)

### 密钥管理系统

系统提供了完整的API密钥管理解决方案：

```mermaid
classDiagram
class ApiKeyManager {
-string SALT
-string STORAGE_KEY
+encrypt(apiKey) string
+decrypt(encrypted) string
+maskApiKey(apiKey) string
+validateApiKey(provider, apiKey) boolean
+saveApiKey(provider, apiKey) void
+getApiKey(provider) string
+getAllKeys() ApiKeyStorage
+getKeyConfig(provider) ApiKeyConfig
+deleteApiKey(provider) void
+clearAllKeys() void
+updateKeyStatus(provider, status) void
+hasAnyKey() boolean
+importKeys(keys) void
+importFromEnv() void
}
class ApiKeyConfig {
+string apiKey
+boolean isActive
+number lastUpdated
+string status
}
class ApiKeyStorage {
+gemini? : ApiKeyConfig
+deepseek? : ApiKeyConfig
+qwen? : ApiKeyConfig
+openrouter? : ApiKeyConfig
}
ApiKeyManager --> ApiKeyConfig : "管理"
ApiKeyManager --> ApiKeyStorage : "存储"
```

**图表来源**
- [apiKeyManager.ts](file://services/apiKeyManager.ts#L21-L239)

**章节来源**
- [apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L239)

## 依赖关系分析

系统的关键依赖关系如下：

```mermaid
graph LR
subgraph "核心依赖"
React[React 18+]
TypeScript[TypeScript]
Vite[Vite构建工具]
end
subgraph "AI服务依赖"
GoogleGenAI["@google/genai SDK"]
JSZip["JSZip压缩库"]
end
subgraph "开发依赖"
@types/react["@types/react"]
@types/node["@types/node"]
vite["@vitejs/plugin-react"]
end
App --> React
App --> GoogleGenAI
App --> JSZip
App --> TypeScript
App --> Vite
```

**图表来源**
- [package.json](file://package.json#L1-L50)

**章节来源**
- [package.json](file://package.json#L1-L50)

## 性能考虑

### 并发处理优化

系统在并发场景下的表现：

1. **异步调用**：所有AI请求都是异步的，不会阻塞UI线程
2. **请求缓存**：对于重复的相同请求，可以考虑添加本地缓存机制
3. **超时控制**：建议为网络请求添加超时机制

### 错误处理策略

系统实现了多层次的错误处理：

1. **密钥验证**：在调用前验证API密钥的有效性
2. **网络异常**：捕获HTTP请求失败并提供友好的错误信息
3. **JSON解析**：对OpenAI兼容服务的响应进行严格的JSON解析

## 故障排除指南

### 常见问题及解决方案

#### API密钥配置问题

**问题**：出现"未配置API密钥"错误
**解决方案**：
1. 点击右上角"API配置"按钮
2. 在弹出的模态框中输入正确的API密钥
3. 确认密钥格式正确（不同服务商有不同的格式要求）

#### 网络连接问题

**问题**：AI请求超时或失败
**解决方案**：
1. 检查网络连接状态
2. 确认所选的AI服务商可用
3. 尝试切换到其他服务商

#### 输出格式问题

**问题**：AI返回的内容不是预期的JSON格式
**解决方案**：
1. 检查responseSchema定义是否正确
2. 确保提示词中包含了JSON格式要求
3. 对于某些服务商，可能需要调整temperature参数

**章节来源**
- [geminiService.ts](file://services/geminiService.ts#L28-L43)
- [apiKeyManager.ts](file://services/apiKeyManager.ts#L69-L96)

## 结论

PlotCompass项目的AI请求分发器展现了优秀的软件架构设计：

### 核心优势

1. **统一抽象**：通过callAI函数实现了对异构AI服务的统一抽象
2. **可扩展性**：新增AI服务商只需实现相应的处理逻辑
3. **安全性**：内置密钥管理和加密存储机制
4. **用户体验**：提供直观的多服务商切换界面

### 技术亮点

- **双模式支持**：同时支持原生SDK和RESTful API两种调用模式
- **结构化输出**：通过JSON Schema确保AI输出的可预测性和一致性
- **智能降级**：当首选服务商不可用时，可以自动切换到备用服务商
- **开发友好**：提供详细的错误信息和调试支持

### 未来发展方向

1. **更多服务商支持**：可以轻松集成新的AI服务提供商
2. **缓存机制**：添加智能缓存以提高响应速度
3. **监控告警**：增加API使用情况监控和异常告警
4. **批量处理**：支持批量AI请求的队列管理

该分发器为上层业务逻辑提供了稳定可靠的AI服务抽象层，大大降低了集成和维护成本，为未来的功能扩展奠定了坚实的基础。