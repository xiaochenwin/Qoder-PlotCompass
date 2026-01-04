# UI组件

<cite>
**本文引用的文件**
- [App.tsx](file://App.tsx)
- [BranchCard.tsx](file://components/BranchCard.tsx)
- [RelationMap.tsx](file://components/RelationMap.tsx)
- [types.ts](file://types.ts)
- [ProjectGenesisModal.tsx](file://components/ProjectGenesisModal.tsx)
- [ApiKeyConfigModal.tsx](file://components/ApiKeyConfigModal.tsx)
- [index.tsx](file://index.tsx)
- [README.md](file://README.md)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能与可扩展性](#性能与可扩展性)
8. [可访问性与响应式设计](#可访问性与响应式设计)
9. [故障排查指南](#故障排查指南)
10. [结论](#结论)

## 简介
本文件聚焦于PlotCompass项目中的关键UI组件，系统化梳理BranchCard与RelationMap两个核心组件的视觉外观、交互行为与数据契约；阐述App.tsx作为主应用如何协调全局状态（项目数据、选择态、处理态）并集成所有子组件；同时给出组件间组合模式与使用示例路径，以及响应式设计与可访问性建议。

## 项目结构
- 根入口负责挂载根组件App。
- App集中管理全局状态与业务流程，渲染三栏布局：侧边栏（核心设定/目录/关系预览）、主编辑区（文本编辑与AI工具条）、右侧分支面板（AI推演结果卡片）。
- 子组件包括BranchCard（分支卡片）、RelationMap（关系图谱）、ProjectGenesisModal（项目蓝图生成）、ApiKeyConfigModal（密钥配置）等。

```mermaid
graph TB
Root["index.tsx<br/>挂载App"] --> App["App.tsx<br/>主应用"]
App --> Sidebar["侧边栏<br/>核心设定/目录/关系预览"]
App --> Editor["主编辑区<br/>文本编辑/AI工具条"]
App --> BranchPanel["右侧分支面板<br/>演化分支"]
Sidebar --> RelationMap["RelationMap.tsx<br/>关系图谱"]
BranchPanel --> BranchCard["BranchCard.tsx<br/>分支卡片"]
App --> Modals["模态框<br/>ProjectGenesisModal / ApiKeyConfigModal"]
```

图表来源
- [index.tsx](file://index.tsx#L1-L17)
- [App.tsx](file://App.tsx#L271-L507)
- [RelationMap.tsx](file://components/RelationMap.tsx#L1-L104)
- [BranchCard.tsx](file://components/BranchCard.tsx#L1-L59)

章节来源
- [index.tsx](file://index.tsx#L1-L17)
- [App.tsx](file://App.tsx#L271-L507)

## 核心组件
- BranchCard：以卡片式布局展示单个剧情分支，支持“采纳并替换”“复制”“以此继续推演”三种交互。
- RelationMap：以SVG绘制人物关系图谱，支持不同类型的关系边与节点角色高亮。
- App：协调全局状态（project、selected、processing），组织三栏布局，承载模态框与错误提示。

章节来源
- [BranchCard.tsx](file://components/BranchCard.tsx#L5-L59)
- [RelationMap.tsx](file://components/RelationMap.tsx#L5-L104)
- [App.tsx](file://App.tsx#L30-L507)

## 架构总览
App通过状态驱动UI，将全局数据与交互事件传递给子组件。BranchCard消费分支数据并触发上层回调；RelationMap消费关系图数据进行可视化；模态框提供外部能力（生成蓝图、配置密钥）。

```mermaid
sequenceDiagram
participant U as "用户"
participant App as "App.tsx"
participant BranchPanel as "右侧分支面板"
participant Card as "BranchCard"
participant S as "AI服务(geminiService)"
U->>App : 选择任务/输入文本
App->>S : 调用AI任务(如BRANCH)
S-->>App : 返回分支列表
App->>BranchPanel : 设置分支列表
BranchPanel->>Card : 渲染多个BranchCard
U->>Card : 点击“采纳并替换”
Card-->>App : onAdopt(内容)
App->>App : 更新编辑区文本
U->>Card : 点击“复制”
Card-->>App : onCopy(内容)
App->>App : 复制到剪贴板
U->>Card : 点击“以此继续推演”
Card-->>App : onEvolve(分支)
App->>App : 设置编辑区内容并再次调用AI任务
```

图表来源
- [App.tsx](file://App.tsx#L162-L186)
- [BranchCard.tsx](file://components/BranchCard.tsx#L12-L56)

## 详细组件分析

### BranchCard 组件
- 视觉外观
  - 卡片式布局，带主题色左边界、圆角、阴影与悬停动画。
  - 顶部包含图标、标题与内容摘要区域。
  - 底部操作区包含“复制”“以此继续推演”“采纳并替换”三个按钮。
- 行为与交互
  - onAdopt：将分支内容直接替换到编辑区。
  - onCopy：将分支内容复制到剪贴板。
  - onEvolve：将分支内容设置到编辑区并再次触发AI任务（如BRANCH）。
- Props
  - branch: PlotBranch（包含id、type、title、content、themeColor、icon）
  - onAdopt: (content: string) => void
  - onCopy: (content: string) => void
  - onEvolve: (branch: PlotBranch) => void
- 使用示例（代码片段路径）
  - 在右侧分支面板中渲染与交互：[App.tsx](file://App.tsx#L467-L475)

```mermaid
classDiagram
class BranchCard {
+props : branch, onAdopt, onCopy, onEvolve
+render() : JSX.Element
}
class PlotBranch {
+string id
+string type
+string title
+string content
+string themeColor
+string icon
}
BranchCard --> PlotBranch : "消费"
```

图表来源
- [BranchCard.tsx](file://components/BranchCard.tsx#L5-L10)
- [types.ts](file://types.ts#L12-L19)

章节来源
- [BranchCard.tsx](file://components/BranchCard.tsx#L5-L59)
- [types.ts](file://types.ts#L12-L19)
- [App.tsx](file://App.tsx#L467-L475)

### RelationMap 组件
- 视觉外观
  - 固定尺寸画布（宽220，高180），居中绘制主角节点，其他节点按均匀角度分布在圆形区域内。
  - 关系边根据类型采用不同颜色：盟友（蓝色）、敌人（红色）、中立（灰色）、隐藏（虚线）。
  - 节点大小与动画：主角脉冲动画、普通角色较小；节点名称与描述通过title提示。
- 数据结构（graph）
  - nodes: RelationNode[]
  - edges: RelationEdge[]
- RelationNode 字段
  - id: string
  - name: string
  - role: 'protagonist' | 'major' | 'minor'
  - description: string
- RelationEdge 字段
  - source: string
  - target: string
  - type: 'ally' | 'enemy' | 'neutral' | 'hidden'
  - description: string
  - strength: number (1-10)
- 使用示例（代码片段路径）
  - 在侧边栏关系预览区域渲染：[App.tsx](file://App.tsx#L399-L404)

```mermaid
flowchart TD
Start(["接收graph"]) --> CheckNodes{"nodes为空?"}
CheckNodes --> |是| Empty["显示空提示"]
CheckNodes --> |否| Compute["计算节点位置<br/>主角居中, 其余均布"]
Compute --> RenderEdges["遍历edges绘制连线<br/>按类型着色/虚线/粗细"]
RenderEdges --> RenderNodes["遍历nodes绘制节点<br/>主角大且脉冲, 普通小"]
RenderNodes --> End(["完成"])
```

图表来源
- [RelationMap.tsx](file://components/RelationMap.tsx#L9-L101)
- [types.ts](file://types.ts#L38-L56)

章节来源
- [RelationMap.tsx](file://components/RelationMap.tsx#L5-L104)
- [types.ts](file://types.ts#L38-L56)
- [App.tsx](file://App.tsx#L399-L404)

### App.tsx 主应用组件
- 全局状态
  - project: ProjectData（世界观、人物志、大纲、卷与章节、关系图）
  - selected: SelectedAsset（当前选中资源：核心设定或章节）
  - processing: ProcessingState（是否处理中、当前任务）
  - branches: PlotBranch[]（AI推演结果）
  - 历史栈：history/future（撤销/重做）
- 布局与组合
  - 三栏布局：侧边栏（核心设定/目录/关系预览）、主编辑区（文本编辑/AI工具条）、右侧分支面板（演化分支）。
  - 侧边栏内嵌RelationMap作为关系预览。
  - 右侧分支面板内嵌多个BranchCard。
  - 顶部工具栏集成AI提供商切换、API配置、撤销/重做、导出、保存等。
- 关键交互
  - 文本编辑与保存：同步到project对应字段。
  - AI任务：根据任务类型调用AI服务，返回分支列表供右侧面板展示。
  - 分支交互：采纳、复制、以此继续推演。
  - 错误提示：统一在底部固定提示条显示。
- 使用示例（代码片段路径）
  - 三栏布局与组合：[App.tsx](file://App.tsx#L353-L484)
  - 侧边栏RelationMap嵌入：[App.tsx](file://App.tsx#L399-L404)
  - 右侧分支面板BranchCard循环渲染：[App.tsx](file://App.tsx#L467-L475)
  - AI任务与分支处理：[App.tsx](file://App.tsx#L162-L186)

```mermaid
graph TB
App["App.tsx"] --> Header["顶部工具栏"]
App --> Sidebar["侧边栏"]
App --> Editor["主编辑区"]
App --> BranchPanel["右侧分支面板"]
Sidebar --> RelationMap["RelationMap(graph)"]
BranchPanel --> BranchCards["BranchCard*"]
Editor --> Textarea["文本编辑区"]
Editor --> Tools["AI工具条"]
```

图表来源
- [App.tsx](file://App.tsx#L271-L507)
- [RelationMap.tsx](file://components/RelationMap.tsx#L9-L101)
- [BranchCard.tsx](file://components/BranchCard.tsx#L12-L56)

章节来源
- [App.tsx](file://App.tsx#L30-L507)

## 依赖关系分析
- 类型定义
  - types.ts 提供PlotBranch、RelationNode、RelationEdge、RelationGraph、ProjectData、SelectedAsset等核心类型，被BranchCard与RelationMap消费。
- 组件依赖
  - App依赖BranchCard与RelationMap进行渲染与交互。
  - BranchCard依赖PlotBranch类型。
  - RelationMap依赖RelationGraph类型。
- 模态框
  - ProjectGenesisModal与ApiKeyConfigModal由App控制开关，前者用于生成蓝图，后者用于配置API密钥。

```mermaid
graph LR
Types["types.ts"] --> BranchCard["BranchCard.tsx"]
Types --> RelationMap["RelationMap.tsx"]
App["App.tsx"] --> BranchCard
App --> RelationMap
App --> ProjectGenesisModal["ProjectGenesisModal.tsx"]
App --> ApiKeyConfigModal["ApiKeyConfigModal.tsx"]
```

图表来源
- [types.ts](file://types.ts#L12-L71)
- [BranchCard.tsx](file://components/BranchCard.tsx#L3)
- [RelationMap.tsx](file://components/RelationMap.tsx#L3)
- [App.tsx](file://App.tsx#L7-L10)

章节来源
- [types.ts](file://types.ts#L12-L71)
- [BranchCard.tsx](file://components/BranchCard.tsx#L3)
- [RelationMap.tsx](file://components/RelationMap.tsx#L3)
- [App.tsx](file://App.tsx#L7-L10)

## 性能与可扩展性
- BranchCard
  - 单个卡片渲染轻量，适合大量分支并行展示；可通过虚拟滚动优化超长列表场景。
- RelationMap
  - 节点数量增长时，计算角度与SVG绘制成本线性增长；可考虑缓存节点位置、减少重绘。
- App
  - 历史栈长度限制（MAX_HISTORY）避免内存膨胀；分支列表清空策略降低重复渲染负担。
- 扩展建议
  - 将BranchCard与RelationMap抽离为可复用组件库，增加主题与尺寸参数。
  - 对RelationMap增加缩放/平移交互与节点拖拽功能。

[本节为通用性能讨论，无需具体文件分析]

## 可访问性与响应式设计
- 可访问性
  - 图标按钮提供title与aria-label，确保屏幕阅读器可读。
  - SVG元素包含title标签，鼠标悬停可查看节点/边描述。
  - 文本区域使用serif字体与合适的行高，提升阅读体验。
- 响应式设计
  - 侧边栏宽度固定（w-72），主编辑区与分支面板自适应剩余空间。
  - 模态框在移动端适配最大高度与滚动容器，保证内容可浏览。
  - 字体与间距采用相对单位，配合Tailwind类名在不同屏幕尺寸下保持一致比例。

[本节为通用设计讨论，无需具体文件分析]

## 故障排查指南
- API密钥问题
  - 若未配置密钥，调用AI任务会弹出API配置模态框并显示错误提示。请在ApiKeyConfigModal中配置对应提供商密钥。
- 分支面板无内容
  - 需要先在主编辑区选中文本并执行AI任务（如BRANCH），再在右侧分支面板查看结果。
- 关系图谱为空
  - 当关系图graph.nodes为空时，RelationMap会显示“暂无人物关系数据”的提示。
- 导出失败
  - 导出过程异常会显示错误提示，检查网络连接后重试。

章节来源
- [App.tsx](file://App.tsx#L140-L160)
- [App.tsx](file://App.tsx#L486-L490)
- [RelationMap.tsx](file://components/RelationMap.tsx#L36-L42)
- [README.md](file://README.md#L16-L20)

## 结论
BranchCard与RelationMap分别承担“分支卡片展示”与“人物关系可视化”的核心职责，二者均由App集中状态驱动并在三栏布局中协同工作。通过清晰的props契约与事件回调，组件间形成高内聚、低耦合的组合模式。建议后续引入虚拟滚动、交互式关系图与主题化样式，进一步提升性能与可定制性。