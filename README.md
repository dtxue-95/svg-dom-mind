
# React SVG 思维导图组件

一个使用 React, TypeScript 和 SVG 构建的交互式思维导图组件。它允许用户以可视化方式创建、组织和编辑层级化的思想节点。

## 核心功能

- **节点操作**:
    - **添加节点**: 添加子节点和同级节点。
    - **删除节点**: 删除指定节点及其所有后代节点。
    - **编辑文本**: 双击节点即可编辑其文本内容。
    - **移动节点**: 在非只读模式下，通过拖拽自由移动节点（需开启 `isDraggable`）。
- **视图控制**:
    - **缩放**: 通过鼠标滚轮或工具栏按钮进行画布的放大和缩小。
    - **平移**: 按住画布空白处拖动即可平移。
    - **适应视图**: 自动调整缩放和平移，使所有可见节点完整显示在画布内。
    - **视图居中**: 将视图聚焦到选定节点或根节点。
    - **全屏模式**: 切换全屏/退出全屏。
- **历史记录**:
    - **撤销/重做**: 支持无限次撤销和重做操作。
- **布局与结构**:
    - **自动布局**: 一键整理所有节点，使其排列整齐。
    - **折叠/展开**:
        - 单个节点：点击节点右侧的 +/- 按钮可以折叠或展开其子节点。
        - 所有节点：通过画布上下文菜单可以一键展开或收起所有节点。
- **节点属性**:
    - **修改类型**: 对于 “新分支主题” (GENERAL) 类型的节点，可以通过上下文菜单修改其类型。
    - **修改优先级**: 对特定类型的节点，可以通过上下文菜单添加或修改其优先级（P0-P3）。
- **交互模式**:
    - **只读模式**: 在此模式下，禁止所有编辑操作，仅可进行视图控制。
    - **编辑模式**: 开放所有编辑功能。
- **搜索功能**:
    - **文本搜索**: 实时搜索包含特定文本的节点。
    - **结果导航**: 在多个搜索结果之间快速跳转。
- **高级功能**:
    - **严格模式 (`strictMode`)**: 强制执行特定的节点层级规则，例如“步骤”节点下只能有一个“预期结果”子节点。
    - **上下文菜单**: 右键单击节点或画布空白处，可打开功能丰富的上下文菜单。
    - **AI 标签**: 可为特定节点显示 "AI" 标识。
    - **高度可定制**: 工具栏按钮、上下文菜单可见性等均可通过 Props 进行配置。

---

## 快速上手

首先，确保你的项目中已安装 React 和 ReactDOM。然后，你可以像下面这样使用 `MindMap` 组件。

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App'; // 假设 App.tsx 是思维导图的主组件
import './styles.css';

// 初始数据结构
const myInitialData = {
    id: "root-1",
    text: "我的项目",
    nodeType: "rootNode",
    children: [
        {
            id: "child-1",
            text: "核心模块",
            nodeType: "moduleNode",
            priority: 1
        }
    ]
};

const handleDataChange = (changeInfo) => {
    console.log("Mind Map Data Changed:", changeInfo.operationType, changeInfo);
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App
      initialData={myInitialData}
      onDataChange={handleDataChange}
      isDraggable={true}
    />
  </React.StrictMode>
);
```

---

## API 参考

思维导图组件通过 `App` 组件的 props 进行配置。

### Props

| Prop 名称                  | 类型                               | 描述                                                                                                                                                             | 默认值                                                   |
| -------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `initialData`              | `RawNode`                          | 用于初始化思维导图的层级化数据结构。                                                                                                                               | 内置的示例数据                                           |
| `onDataChange`             | `(info: DataChangeInfo) => void`   | 当思维导图数据发生任何变更（如增、删、改、布局等）时触发的回调函数。这是与外部状态同步的关键。                                                                   | `(info) => console.log(...)`                             |
| `isDraggable`              | `boolean`                          | 是否允许用户通过拖拽移动节点位置。**注意**：此功能在只读模式下无效。                                                                                             | `false`                                                  |
| `strictMode`               | `boolean`                          | 是否启用严格模式。该模式会根据节点类型强制执行特定的父子关系和同级关系规则。                                                                                       | `true`                                                   |
| `showAITag`                | `boolean`                          | 是否显示 `isGeneration: 'AI'` 节点的 AI 标识。                                                                                                                   | `true`                                                   |
| `showNodeType`             | `boolean`                          | 是否在节点上显示其类型标签（如“模块”、“测试点”等）。                                                                                                            | `true`                                                   |
| `showPriority`             | `boolean`                          | 是否在节点上显示其优先级标签。                                                                                                                                   | `true`                                                   |
| `showTopToolbar`           | `boolean`                          | 是否显示顶部的操作工具栏。                                                                                                                                       | `true`                                                   |
| `showBottomToolbar`        | `boolean`                          | 是否显示底部的视图控制工具栏。                                                                                                                                   | `true`                                                   |
| `topToolbarCommands`       | `CommandId[]`                      | 自定义顶部工具栏中显示的按钮及其顺序。                                                                                                                           | `['undo', 'redo', 'separator', 'addSibling', 'addChild', 'delete', 'closeTop']` |
| `bottomToolbarCommands`    | `CommandId[]`                      | 自定义底部工具栏中显示的按钮及其顺序。                                                                                                                           | `['zoomOut', 'zoomDisplay', 'zoomIn', 'separator', 'toggleReadOnly', 'fitView', 'centerView', 'layout', 'fullscreen', 'search', 'closeBottom']` |
| `showContextMenu`          | `boolean`                          | 右键单击节点时是否显示上下文菜单。                                                                                                                               | `true`                                                   |
| `showCanvasContextMenu`    | `boolean`                          | 右键单击画布空白区域时是否显示上下文菜单。                                                                                                                       | `true`                                                   |
| `priorityEditableNodeTypes`| `NodeType[]`                       | 定义了哪些节点类型可以通过上下文菜单编辑其优先级。                                                                                                               | `['MODULE', 'TEST_POINT', 'USE_CASE', 'GENERAL']`        |

### 数据结构

#### `RawNode` (输入数据)

用于初始化思维导图的层级数据对象。

```typescript
interface RawNode {
    id: string;
    text: string;
    nodeType?: 'rootNode' | 'moduleNode' | 'testPointNode' | 'caseNode' | 'preconditionNode' | 'stepNode' | 'resultNode' | string;
    priority?: 0 | 1 | 2 | 3;
    children?: RawNode[];
    isGeneration?: 'AI' | '人工';
}
```

#### `DataChangeInfo` (通过 `onDataChange` 输出)

当数据发生变化时，`onDataChange` 回调会收到一个包含详细变更信息的对象。

```typescript
interface DataChangeInfo {
  // 操作类型
  operationType: OperationType;
  // 操作发生的时间戳
  timestamp: number;
  // 对本次操作的文字描述
  description: string;

  // --- 数据表示 ---
  // 变更前的扁平化数据结构
  previousData: RawCallbackMindMapData;
  // 变更后的扁平化数据结构
  currentData: RawCallbackMindMapData;
  // 变更前的层级化数据结构
  previousRawData: RawNode;
  // 变更后的层级化数据结构
  currentRawData: RawNode;
  
  // --- 上下文信息 ---
  // 受影响的节点ID列表
  affectedNodeIds?: string[];
  // 新增的节点子树列表（层级化）
  addedNodes?: RawNode[];
  // 删除的节点子树列表（层级化）
  deletedNodes?: RawNode[];
  // 更新的节点子树列表（层级化）
  updatedNodes?: RawNode[];
  
  // 当前操作的核心节点（层级化子树）
  currentNode?: RawNode;
  // 当前节点的父节点（仅单个节点，非递归）
  parentNode?: RawNode;
  
  // 从根节点到当前节点的ID路径
  idChain?: string[];
  // 从根节点到当前节点的节点路径（每个节点都是单个节点）
  idChainNodes?: RawNode[];
  
  // 从根节点到父节点的ID路径
  parentIdChain?: string[];
  // 从根节点到父节点的节点路径
  parentIdChainNodes?: RawNode[];
}
```

#### `OperationType`

`operationType` 字段用于标识发生了何种类型的变更。

| 值                        | 描述                     |
| ------------------------- | ------------------------ |
| `ADD_NODE`                | 添加了一个新节点         |
| `DELETE_NODE`             | 删除了一个或多个节点     |
| `UPDATE_NODE_TEXT`        | 更新了节点的文本和尺寸   |
| `UPDATE_NODE_TYPE`        | 更新了节点的类型         |
| `UPDATE_NODE_PRIORITY`    | 更新了节点的优先级       |
| `MOVE_NODE`               | 移动了节点位置（拖拽）   |
| `TOGGLE_NODE_COLLAPSE`    | 展开或折叠了节点         |
| `LAYOUT`                  | 应用了自动布局           |
| `UNDO`                    | 执行了撤销操作           |
| `REDO`                    | 执行了重做操作           |
| `LOAD_DATA`               | 初始数据加载完成         |
| `SELECT_NODE`             | 选中或取消选中了一个节点 |

### 可定制命令 (`CommandId`)

你可以通过 `topToolbarCommands` 和 `bottomToolbarCommands` props 来自定义工具栏中显示的按钮。

**顶部工具栏可用命令:**

- `undo`: 撤销
- `redo`: 重做
- `separator`: 分隔线
- `addSibling`: 添加同级节点
- `addChild`: 添加子节点
- `delete`: 删除节点
- `closeTop`: 关闭顶部工具栏的按钮

**底部工具栏可用命令:**

- `zoomOut`: 缩小
- `zoomIn`: 放大
- `zoomDisplay`: 显示当前缩放百分比
- `separator`: 分隔线
- `toggleReadOnly`: 切换只读/编辑模式
- `fitView`: 适应视图
- `centerView`: 视图居中
- `layout`: 自动布局
- `fullscreen`: 全屏
- `search`: 搜索
- `closeBottom`: 关闭底部工具栏的按钮
