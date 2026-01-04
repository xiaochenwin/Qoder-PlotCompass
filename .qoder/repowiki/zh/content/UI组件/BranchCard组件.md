# BranchCard组件

<cite>
**本文引用的文件**
- [components/BranchCard.tsx](file://components/BranchCard.tsx)
- [types.ts](file://types.ts)
- [App.tsx](file://App.tsx)
- [services/geminiService.ts](file://services/geminiService.ts)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖分析](#依赖分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
BranchCard 是“灵感罗盘”项目中的剧情演化分支展示单元，采用卡片式布局设计，用于呈现由AI生成的多个剧情分支。每个分支包含主题色边框、图标标题区、内容区以及操作按钮栏，支持三种交互行为：采纳并替换、复制到剪贴板、以此继续推演。组件通过 Props 接口接收 PlotBranch 数据与回调函数，实现与上层应用的数据流与控制流对接。

## 项目结构
- 组件层：components/BranchCard.tsx 提供分支卡片展示与交互。
- 类型定义：types.ts 定义了 PlotBranch 接口与任务类型枚举。
- 应用入口：App.tsx 中通过 AI 任务处理后渲染多个 BranchCard 实例。
- 服务层：services/geminiService.ts 负责调用不同提供商的AI能力并返回结构化分支数据；services/apiKeyManager.ts 负责密钥管理与校验。

```mermaid
graph TB
subgraph "应用层"
APP["App.tsx"]
end
subgraph "组件层"
BC["BranchCard.tsx"]
end
subgraph "类型与服务"
T["types.ts"]
GS["services/geminiService.ts"]
KM["services/apiKeyManager.ts"]
end
APP --> BC
BC --> T
APP --> GS
APP --> KM
```

图表来源
- [App.tsx](file://App.tsx#L467-L475)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [types.ts](file://types.ts#L12-L19)
- [services/geminiService.ts](file://services/geminiService.ts#L240-L254)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L118-L127)

章节来源
- [App.tsx](file://App.tsx#L467-L475)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)
- [types.ts](file://types.ts#L12-L19)

## 核心组件
BranchCard 是一个轻量的函数式组件，负责：
- 展示分支主题色边框与图标标题
- 显示分支内容文本
- 提供三个操作按钮：复制、继续推演、采纳并替换
- 通过回调函数与父组件通信，触发内容替换、复制到剪贴板、继续推演等行为

Props 接口定义如下：
- branch: PlotBranch 类型，包含 id、type、title、content、themeColor、icon 等字段
- onAdopt: (content: string) => void，采纳并替换当前编辑内容
- onCopy: (content: string) => void，复制内容到剪贴板
- onEvolve: (branch: PlotBranch) => void，以此分支内容继续推演

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L5-L10)
- [types.ts](file://types.ts#L12-L19)

## 架构概览
BranchCard 在应用中的位置与交互流程如下：
- App.tsx 中的 AI 任务处理（如剧情推演）会返回 PlotBranch 数组
- App.tsx 将每个分支映射为一个 BranchCard 实例
- 用户点击卡片上的按钮触发回调：
  - 复制：调用 navigator.clipboard.writeText
  - 继续推演：将分支内容写入编辑区并再次发起剧情推演任务
  - 采纳并替换：直接将分支内容替换当前编辑内容

```mermaid
sequenceDiagram
participant U as "用户"
participant APP as "App.tsx"
participant SVC as "geminiService.ts"
participant CARD as "BranchCard.tsx"
U->>APP : 触发剧情推演任务
APP->>SVC : 调用 processPlotContent(...)
SVC-->>APP : 返回 PlotBranch[] 分支列表
APP->>CARD : 渲染多个 BranchCard 实例
U->>CARD : 点击“采纳并替换”
CARD->>APP : onAdopt(content)
APP->>APP : setRawText(content)
U->>CARD : 点击“复制”
CARD->>APP : onCopy(content)
APP->>APP : navigator.clipboard.writeText(content)
U->>CARD : 点击“以此继续推演”
CARD->>APP : onEvolve(branch)
APP->>APP : setRawText(branch.content)
APP->>SVC : 再次调用 processPlotContent(TaskType.BRANCH)
```

图表来源
- [App.tsx](file://App.tsx#L162-L186)
- [App.tsx](file://App.tsx#L467-L475)
- [services/geminiService.ts](file://services/geminiService.ts#L235-L254)
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L32-L52)

## 详细组件分析

### 布局与样式
- 卡片容器具备圆角、阴影、左侧主题色边框，hover 时提升与阴影变化，体现交互反馈
- 标题区包含图标与标题，使用小号字体与大写、紧凑字距
- 内容区采用等宽字体与换行保留，适合展示多行文本
- 操作区位于底部，包含复制、继续推演、采纳并替换三个按钮，采用悬停颜色过渡

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L14-L55)

### 交互行为
- 复制：点击复制按钮后，调用 onCopy 回调，内部使用浏览器剪贴板 API
- 继续推演：点击继续推演按钮后，调用 onEvolve 回调，父组件将分支内容写入编辑区并再次发起剧情推演
- 采纳并替换：点击采纳按钮后，调用 onAdopt 回调，父组件将分支内容替换当前编辑内容

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L32-L52)
- [App.tsx](file://App.tsx#L467-L475)

### Props 接口详解
- branch: PlotBranch
  - id: 分支唯一标识
  - type: 分支类型字符串
  - title: 分支标题
  - content: 分支内容文本
  - themeColor: 主题色，用于左侧边框
  - icon: 图标字符
- onAdopt: 替换当前编辑内容
- onCopy: 复制内容到剪贴板
- onEvolve: 以当前分支内容继续推演

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L5-L10)
- [types.ts](file://types.ts#L12-L19)

### 在 App.tsx 中的使用示例
- App.tsx 中通过 handleTask 发起 AI 任务，返回 PlotBranch[] 后渲染多个 BranchCard
- onCopy 使用 navigator.clipboard.writeText
- onEvolve 将分支内容写入编辑区并再次调用 handleTask(TaskType.BRANCH)
- onAdopt 直接替换编辑内容

章节来源
- [App.tsx](file://App.tsx#L162-L186)
- [App.tsx](file://App.tsx#L467-L475)

### 响应式设计与无障碍访问
- 响应式设计：卡片在 hover 时提升与阴影变化，提供视觉反馈
- 无障碍访问：标题区使用 role="img" 与 aria-label 标注图标，确保屏幕阅读器可识别

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L14-L55)

### 常见问题与调试
- 主题色未正确传递：若边框颜色异常，检查传入的 branch.themeColor 是否为有效颜色值
- 复制功能无效：确认浏览器支持 navigator.clipboard.writeText，且页面处于安全上下文（HTTPS）
- 继续推演无响应：确认 onEvolve 回调已正确绑定父组件的分支处理逻辑

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L16-L17)
- [App.tsx](file://App.tsx#L467-L475)

## 依赖分析
- 组件依赖
  - types.ts：PlotBranch 接口定义
  - 浏览器剪贴板 API：用于复制功能
- 与服务层的关系
  - App.tsx 通过 geminiService.ts 获取分支数据
  - App.tsx 通过 apiKeyManager.ts 校验与读取 API 密钥

```mermaid
graph LR
BC["BranchCard.tsx"] --> T["types.ts"]
BC --> APP["App.tsx"]
APP --> GS["services/geminiService.ts"]
APP --> KM["services/apiKeyManager.ts"]
```

图表来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L2-L3)
- [types.ts](file://types.ts#L12-L19)
- [App.tsx](file://App.tsx#L1-L11)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L10)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L16)

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L2-L3)
- [types.ts](file://types.ts#L12-L19)
- [App.tsx](file://App.tsx#L1-L11)
- [services/geminiService.ts](file://services/geminiService.ts#L1-L10)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L1-L16)

## 性能考虑
- 使用 React.memo 包装 BranchCard 可避免不必要的重渲染，尤其在大量分支同时渲染时收益显著
- 将 onAdopt、onCopy、onEvolve 等回调函数在父组件中使用 useCallback 缓存，减少子组件接收的 props 变更
- 控制分支数量与内容长度，避免过长文本导致渲染压力

章节来源
- [components/BranchCard.tsx](file://components/BranchCard.tsx#L12-L12)
- [App.tsx](file://App.tsx#L467-L475)

## 故障排查指南
- API 密钥未配置：当未配置任一提供商密钥时，App.tsx 会提示错误并打开配置弹窗
- 分支数据为空：若分支列表为空，面板显示提示文案
- 复制失败：检查浏览器权限与 HTTPS 环境
- 主题色不生效：确认传入的 themeColor 为合法颜色值

章节来源
- [App.tsx](file://App.tsx#L134-L160)
- [App.tsx](file://App.tsx#L476-L481)
- [services/apiKeyManager.ts](file://services/apiKeyManager.ts#L118-L127)

## 结论
BranchCard 以简洁的卡片布局与明确的交互语义，为“灵感罗盘”的剧情演化提供了直观的分支展示与操作入口。通过与 App.tsx 的紧密协作以及服务层的结构化数据输出，实现了从 AI 推演到用户采纳的完整闭环。遵循无障碍与性能最佳实践，可进一步提升用户体验与系统稳定性。

## 附录
- PlotBranch 字段说明
  - id: 分支唯一标识
  - type: 分支类型
  - title: 分支标题
  - content: 分支内容
  - themeColor: 主题色
  - icon: 图标字符

章节来源
- [types.ts](file://types.ts#L12-L19)