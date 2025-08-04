import React from 'react';
import { useMindMap } from './hooks/useMindMap';
import { MindMapCanvas } from './components/MindMapCanvas';
import type { RawNode, CommandId, NodeType, DataChangeCallback } from './types';
import { createInitialMindMap } from './utils/createInitialMindMap';

// The raw data is now defined in the App component, or can be passed in as a prop.
const rawInitialDataBuiltin: RawNode = {
    id: "1",
    text: "项目测试用例",
    nodeType: "rootNode",
    children: [
        {
            id: "2",
            text: "模块A",
            nodeType: "moduleNode",
            priority: 1,
            isGeneration: 'AI',
            children: [
                {
                    id: "3",
                    text: "登录功能",
                    nodeType: "testPointNode",
                    priority: 1,
                    children: [
                        {
                            id: "4",
                            text: "登录成功",
                            nodeType: "caseNode",
                            priority: 0,
                            isGeneration: 'AI',
                            children: [
                                { id: "5", text: "已注册用户", nodeType: "preconditionNode" },
                                {
                                    id: "6",
                                    text: "输入正确账号密码",
                                    priority: 0,
                                    nodeType: "stepNode",
                                    children: [
                                        {
                                            id: "7",
                                            text: "进入首页",
                                            priority: 0,
                                            nodeType: "resultNode",
                                        },
                                    ],
                                },
                                {
                                    id: "8",
                                    text: "点击登录按钮",
                                    nodeType: "stepNode",
                                    children: [
                                        { id: "9", text: "页面跳转", nodeType: "resultNode" },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "10",
            text: "模块B哈哈哈哈哈哈哈哈哈",
            nodeType: "moduleNode",
            children: [],
        },
        {
            id: "11",
            text: "模块C",
            nodeType: "moduleNode",
            children: [],
        },
        {
            id: "12",
            text: "模块D",
            children: [],
        },
    ],
};

const defaultTopCommands: CommandId[] = ['undo', 'redo', 'separator', 'addSibling', 'addChild', 'delete', 'closeTop'];
const defaultBottomCommands: CommandId[] = ['zoomOut', 'zoomDisplay', 'zoomIn', 'separator', 'toggleReadOnly', 'fitView', 'centerView', 'layout', 'fullscreen', 'search', 'closeBottom'];
const defaultPriorityEditableNodeTypes: NodeType[] = ['MODULE', 'TEST_POINT', 'USE_CASE', 'GENERAL'];


interface AppProps {
    initialData?: RawNode;
    showAITag?: boolean;
    isDraggable?: boolean;
    showNodeType?: boolean;
    showPriority?: boolean;
    showTopToolbar?: boolean;
    showBottomToolbar?: boolean;
    topToolbarCommands?: CommandId[];
    bottomToolbarCommands?: CommandId[];
    strictMode?: boolean;
    showContextMenu?: boolean;
    showCanvasContextMenu?: boolean;
    priorityEditableNodeTypes?: NodeType[];
    onDataChange?: DataChangeCallback;
}

function App({
    initialData = rawInitialDataBuiltin,
    showAITag = true,
    isDraggable = false,
    showNodeType = true,
    showPriority = true,
    showTopToolbar = true,
    showBottomToolbar = true,
    topToolbarCommands = defaultTopCommands,
    bottomToolbarCommands = defaultBottomCommands,
    strictMode = true,
    showContextMenu = true,
    showCanvasContextMenu = true,
    priorityEditableNodeTypes = defaultPriorityEditableNodeTypes,
    onDataChange = (info) => { console.log('Mind Map Data Changed:', info); }
}: AppProps) {
    const [initialMindMap] = React.useState(() => createInitialMindMap(initialData));

    const {
        mindMap,
        addChildNode,
        addSiblingNode,
        deleteNode,
        updateNodePosition,
        triggerAutoLayout,
        updateNodeSizeAndLayout,
        finishNodeEditing,
        toggleNodeCollapse,
        expandNodes,
        expandAllNodes,
        collapseAllNodes,
        updateNodeType,
        updateNodePriority,
        undo,
        redo,
        canUndo,
        canRedo,
    } = useMindMap(initialMindMap, strictMode, onDataChange);

    return (
        <main>
            <MindMapCanvas
                mindMapData={mindMap}
                onAddChildNode={addChildNode}
                onAddSiblingNode={addSiblingNode}
                onDeleteNode={deleteNode}
                onFinishEditing={finishNodeEditing}
                onUpdateNodePosition={updateNodePosition}
                onLayout={triggerAutoLayout}
                onUpdateNodeSize={updateNodeSizeAndLayout}
                onToggleCollapse={toggleNodeCollapse}
                onExpandNodes={expandNodes}
                showAITag={showAITag}
                isDraggable={isDraggable}
                showNodeType={showNodeType}
                showPriority={showPriority}
                onUndo={undo}
                onRedo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                showTopToolbar={showTopToolbar}
                showBottomToolbar={showBottomToolbar}
                topToolbarCommands={topToolbarCommands}
                bottomToolbarCommands={bottomToolbarCommands}
                strictMode={strictMode}
                showContextMenu={showContextMenu}
                showCanvasContextMenu={showCanvasContextMenu}
                onExpandAllNodes={expandAllNodes}
                onCollapseAllNodes={collapseAllNodes}
                onUpdateNodeType={updateNodeType}
                onUpdateNodePriority={updateNodePriority}
                priorityEditableNodeTypes={priorityEditableNodeTypes}
                onDataChange={onDataChange}
            />
        </main>
    );
}

export default App;