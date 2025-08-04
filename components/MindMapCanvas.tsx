import React, { useCallback, useRef, useEffect, useReducer, useMemo } from 'react';
import type { MindMapData, CommandId, MindMapNodeData, NodeType, NodePriority, DataChangeCallback } from '../types';
import { MindMapNode } from './MindMapNode';
import { Toolbar } from './Toolbar';
import { BottomToolbar } from './BottomToolbar';
import { Searchbar } from './Searchbar';
import { ToolbarHandle } from './ToolbarHandle';
import { ContextMenu } from './ContextMenu';
import { CanvasContextMenu } from './CanvasContextMenu';
import { generateElbowPath } from '../utils/generateElbowPath';
import { canvasReducer } from '../state/canvasReducer';
import { getInitialCanvasState } from '../state/canvasState';
import { countAllDescendants, findAllAncestorIds } from '../utils/findAllDescendantIds';
import * as viewCommands from './commands/viewCommands';
import { OperationType } from '../types';
import { getNodeChain } from '../utils/dataChangeUtils';
import { convertDataChangeInfo } from '../utils/callbackDataConverter';


interface MindMapCanvasProps {
    mindMapData: MindMapData;
    onAddChildNode: (parentId: string) => void;
    onAddSiblingNode: (nodeId: string) => void;
    onDeleteNode: (nodeId: string) => void;
    onFinishEditing: (nodeId: string, text: string, size: { width: number; height: number; }, initialSize: { width: number; height: number; }) => void;
    onUpdateNodePosition: (nodeId: string, position: {x: number, y: number}) => void;
    onLayout: () => void;
    onUpdateNodeSize: (nodeId: string, size: { width: number; height: number; }, options?: { layout: boolean; }) => void;
    onToggleCollapse: (nodeId: string) => void;
    onExpandNodes: (nodeIds: string[]) => void;
    onExpandAllNodes: () => void;
    onCollapseAllNodes: () => void;
    onUpdateNodeType: (nodeId: string, nodeType: NodeType) => void;
    onUpdateNodePriority: (nodeId: string, priority: NodePriority) => void;
    showAITag: boolean;
    isDraggable?: boolean;
    showNodeType?: boolean;
    showPriority?: boolean;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    showTopToolbar: boolean;
    showBottomToolbar: boolean;
    topToolbarCommands: CommandId[];
    bottomToolbarCommands: CommandId[];
    strictMode?: boolean;
    showContextMenu?: boolean;
    showCanvasContextMenu?: boolean;
    priorityEditableNodeTypes: NodeType[];
    onDataChange?: DataChangeCallback;
}

const SvgPath = React.memo(({ d, className }: { d: string, className: string }) => {
    return (
        <path
            d={d}
            fill="none"
            className={className}
        />
    );
});


export const MindMapCanvas: React.FC<MindMapCanvasProps> = ({
    mindMapData, onAddChildNode, onAddSiblingNode, onDeleteNode, onFinishEditing, onUpdateNodePosition, onLayout, onUpdateNodeSize, showAITag, isDraggable = false, showNodeType, showPriority, onToggleCollapse, onExpandNodes, onExpandAllNodes, onCollapseAllNodes, onUpdateNodeType, onUpdateNodePriority,
    onUndo, onRedo, canUndo, canRedo, showTopToolbar, showBottomToolbar, topToolbarCommands, bottomToolbarCommands, strictMode = false, showContextMenu = true, showCanvasContextMenu = true, priorityEditableNodeTypes, onDataChange
}) => {
    const [canvasState, dispatch] = useReducer(canvasReducer, {
        rootId: mindMapData.rootId,
        showTopToolbar,
        showBottomToolbar
    }, (args) => getInitialCanvasState(args.rootId, {
        showTopToolbar: args.showTopToolbar,
        showBottomToolbar: args.showBottomToolbar
    }));
    const { transform, selectedNodeId, draggingNodeId, isReadOnly, isBottomToolbarVisible, isTopToolbarVisible, isSearchActive, searchQuery, searchMatches, currentMatchIndex, contextMenu, canvasContextMenu } = canvasState;
    
    const canvasRef = useRef<HTMLDivElement>(null);
    const panStartPos = useRef({ x: 0, y: 0 });

    const visibleNodeIds = useMemo(() => {
        const visible = new Set<string>();
        const queue: string[] = [mindMapData.rootId];
        visible.add(mindMapData.rootId);
        
        const nodes = mindMapData.nodes;

        while (queue.length > 0) {
            const nodeId = queue.shift()!;
            const node = nodes[nodeId];

            if (node && !node.isCollapsed && node.children) {
                for (const childId of node.children) {
                    if (nodes[childId]) {
                        visible.add(childId);
                        queue.push(childId);
                    }
                }
            }
        }
        return visible;
    }, [mindMapData]);

    const searchbarContainerStyle = useMemo(() => {
        // Toolbar is at top: 20px and is approx 54px high. Its bottom edge is at ~74px.
        const toolbarVisibleTop = 20 + 54 + 10; // toolbar top + height + spacing

        // Toolbar handle is at top: 0 and is 24px high. Its bottom edge is at 24px.
        const toolbarHiddenTop = 24 + 10; // handle height + spacing

        const top = isTopToolbarVisible ? `${toolbarVisibleTop}px` : `${toolbarHiddenTop}px`;
        
        return { top };
    }, [isTopToolbarVisible]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        // Center the initial view
        const { width, height } = canvas.getBoundingClientRect();
        dispatch({ type: 'SET_TRANSFORM', payload: { translateX: width / 8, translateY: height / 2 }});
    }, []);

    const prevSelectedNodeIdRef = useRef<string | null>(null);
    const prevIsReadOnlyRef = useRef<boolean>(isReadOnly);

    useEffect(() => {
        if (!onDataChange) return;

        const selectionChanged = prevSelectedNodeIdRef.current !== selectedNodeId;
        const switchedToEditMode = prevIsReadOnlyRef.current && !isReadOnly;

        const hasJustBeenSelected = !isReadOnly && selectedNodeId && (selectionChanged || switchedToEditMode);
        const hasJustBeenDeselected = !isReadOnly && !selectedNodeId && selectionChanged;

        if (hasJustBeenSelected) {
            const selectedNode = mindMapData.nodes[selectedNodeId!];
            if (selectedNode) {
                const parentNode = selectedNode.parentId ? mindMapData.nodes[selectedNode.parentId] : undefined;
                const chain = getNodeChain(mindMapData, selectedNodeId!);
                const info = {
                    operationType: OperationType.SELECT_NODE,
                    timestamp: Date.now(),
                    description: `Selected node '${selectedNode.text}'`,
                    previousData: mindMapData,
                    currentData: mindMapData,
                    affectedNodeIds: [selectedNodeId!],
                    currentNode: selectedNode,
                    parentNode: parentNode,
                    idChain: chain.ids,
                    idChainNodes: chain.nodes,
                    parentIdChain: chain.ids.slice(0, -1),
                    parentIdChainNodes: chain.nodes.slice(0, -1),
                };
                onDataChange(convertDataChangeInfo(info));
            }
        } else if (hasJustBeenDeselected) {
            const deselectedNode = mindMapData.nodes[prevSelectedNodeIdRef.current!];
            const info = {
                operationType: OperationType.SELECT_NODE,
                timestamp: Date.now(),
                description: `Deselected node '${deselectedNode?.text}'`,
                previousData: mindMapData,
                currentData: mindMapData,
                affectedNodeIds: [],
                currentNode: undefined,
                parentNode: undefined,
                idChain: [],
                idChainNodes: [],
                parentIdChain: [],
                parentIdChainNodes: [],
            };
            onDataChange(convertDataChangeInfo(info));
        }

        prevSelectedNodeIdRef.current = selectedNodeId;
        prevIsReadOnlyRef.current = isReadOnly;
    }, [selectedNodeId, isReadOnly, onDataChange, mindMapData]);


    // Effect to center view on the current search match
    useEffect(() => {
        if (isSearchActive && currentMatchIndex !== null && canvasRef.current) {
            const currentNodeId = searchMatches[currentMatchIndex];
            if (currentNodeId) {
                const newTransform = viewCommands.centerView(
                    mindMapData.nodes,
                    currentNodeId,
                    canvasRef.current.getBoundingClientRect(),
                    transform.scale
                );
                dispatch({ type: 'SET_TRANSFORM', payload: newTransform });
            }
        }
    }, [currentMatchIndex, isSearchActive, searchMatches, mindMapData.nodes, transform.scale]);

    // Effect to expand ancestors when search results change
    useEffect(() => {
        if (isSearchActive && searchMatches.length > 0) {
            const ancestorsToExpand = new Set<string>();
            searchMatches.forEach(matchId => {
                const ancestors = findAllAncestorIds(mindMapData, matchId);
                ancestors.forEach(ancestorId => {
                    const node = mindMapData.nodes[ancestorId];
                    if (node && node.isCollapsed) {
                        ancestorsToExpand.add(ancestorId);
                    }
                });
            });

            if (ancestorsToExpand.size > 0) {
                onExpandNodes(Array.from(ancestorsToExpand));
            }
        }
    }, [isSearchActive, searchMatches, mindMapData, onExpandNodes]);

    // Effect for keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (isReadOnly) return;

            // Add child node on Tab press
            if (e.key === 'Tab' && selectedNodeId) {
                e.preventDefault();
                onAddChildNode(selectedNodeId);
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [selectedNodeId, isReadOnly, onAddChildNode]);

     const handleCloseContextMenu = useCallback(() => {
        dispatch({ type: 'HIDE_CONTEXT_MENU' });
    }, [dispatch]);
    
     const handleCloseCanvasContextMenu = useCallback(() => {
        dispatch({ type: 'HIDE_CANVAS_CONTEXT_MENU' });
    }, [dispatch]);

    // Effect to close context menu on outside click
    useEffect(() => {
        if (!contextMenu.isVisible && !canvasContextMenu.isVisible) return;

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.context-menu')) {
                handleCloseContextMenu();
                handleCloseCanvasContextMenu();
            }
        };

        window.addEventListener('mousedown', handleClickOutside);
        return () => {
            window.removeEventListener('mousedown', handleClickOutside);
        };
    }, [contextMenu.isVisible, canvasContextMenu.isVisible, handleCloseContextMenu, handleCloseCanvasContextMenu]);


    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        handleCloseContextMenu();
        handleCloseCanvasContextMenu();
        if (!canvasRef.current) return;
        const scaleAmount = -e.deltaY > 0 ? 1.1 : 1 / 1.1;
        const rect = canvasRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        dispatch({ type: 'ZOOM', payload: { scaleAmount, centerX: mouseX, centerY: mouseY } });
    };

    const startPanning = useCallback((e: React.MouseEvent) => {
        dispatch({ type: 'SET_PANNING', payload: { isPanning: true } });
        panStartPos.current = { x: e.clientX, y: e.clientY };

        const handleMouseMove = (moveEvent: MouseEvent) => {
            const dx = moveEvent.clientX - panStartPos.current.x;
            const dy = moveEvent.clientY - panStartPos.current.y;
            panStartPos.current = { x: moveEvent.clientX, y: moveEvent.clientY };
            dispatch({ type: 'PAN', payload: { dx, dy }});
        };

        const handleMouseUp = () => {
            dispatch({ type: 'SET_PANNING', payload: { isPanning: false } });
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }, [dispatch]);

    const handleCanvasContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;

        e.preventDefault();
        e.stopPropagation();

        if (showCanvasContextMenu) {
            dispatch({ type: 'SHOW_CANVAS_CONTEXT_MENU', payload: { x: e.clientX, y: e.clientY } });
        }
    };
    
    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;

        // Pan only on left click. Right click is handled by onContextMenu.
        if (e.button !== 0) return;

        handleCloseContextMenu();
        handleCloseCanvasContextMenu();

        // Clear any existing text selection
        window.getSelection()?.removeAllRanges();

        if (selectedNodeId) {
            handleSelectNode(null);
        }

        startPanning(e);
    };

    const handleNodeDragStart = useCallback((nodeId: string, e: React.MouseEvent) => {
        if (isReadOnly || !isDraggable) return;
        dispatch({ type: 'SET_DRAGGING_NODE', payload: { nodeId } });
        const startNode = mindMapData.nodes[nodeId];
        if (!startNode?.position) return;
        
        const startPos = { x: e.clientX, y: e.clientY };
        const startNodePos = startNode.position;

        const handleMouseMove = (moveEvent: MouseEvent) => {
            const dx = (moveEvent.clientX - startPos.x) / transform.scale;
            const dy = (moveEvent.clientY - startPos.y) / transform.scale;
            onUpdateNodePosition(nodeId, { x: startNodePos.x + dx, y: startNodePos.y + dy });
        };

        const handleMouseUp = () => {
            dispatch({ type: 'SET_DRAGGING_NODE', payload: { nodeId: null } });
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }, [isReadOnly, isDraggable, transform.scale, mindMapData.nodes, onUpdateNodePosition]);


    const handleSelectNode = useCallback((nodeId: string | null) => {
        if (!isSearchActive) {
            dispatch({ type: 'SELECT_NODE', payload: { nodeId } });
        }
    }, [isSearchActive]);

    const handleShowTopToolbar = useCallback(() => {
        dispatch({ type: 'SET_TOP_TOOLBAR_VISIBILITY', payload: { isVisible: true } });
    }, [dispatch]);

    const handleShowBottomToolbar = useCallback(() => {
        dispatch({ type: 'SET_TOOLBAR_VISIBILITY', payload: { isVisible: true } });
    }, [dispatch]);
    
    const handleNodeContextMenu = useCallback((nodeId: string, e: React.MouseEvent) => {
        if (!showContextMenu || isReadOnly) return;
        // Select the node that was right-clicked
        dispatch({ type: 'SELECT_NODE', payload: { nodeId } });
        dispatch({ type: 'SHOW_CONTEXT_MENU', payload: { nodeId, x: e.clientX, y: e.clientY } });
    }, [showContextMenu, dispatch, isReadOnly]);

    const selectedNode: MindMapNodeData | null = selectedNodeId ? mindMapData.nodes[selectedNodeId] : null;
    const contextMenuNode = contextMenu.nodeId ? mindMapData.nodes[contextMenu.nodeId] : null;
    
    // --- Canvas Context Menu Handlers & State ---
    const handleFitView = useCallback(() => {
        if (!canvasRef.current) return;
        const visibleNodes: Record<string, MindMapNodeData> = {};
        visibleNodeIds.forEach(id => {
            if (mindMapData.nodes[id]) {
                visibleNodes[id] = mindMapData.nodes[id];
            }
        });

        const newTransform = viewCommands.fitView(
            visibleNodes,
            canvasRef.current.getBoundingClientRect()
        );
        dispatch({ type: 'SET_TRANSFORM', payload: newTransform });
    }, [dispatch, canvasRef, mindMapData.nodes, visibleNodeIds]);

    const handleCenterView = useCallback(() => {
        if (!canvasRef.current) return;
        const nodeIdToCenter = selectedNodeId || mindMapData.rootId;
        const newTransform = viewCommands.centerView(
            mindMapData.nodes,
            nodeIdToCenter,
            canvasRef.current.getBoundingClientRect(),
            transform.scale
        );
        dispatch({ type: 'SET_TRANSFORM', payload: newTransform });
    }, [dispatch, canvasRef, mindMapData, selectedNodeId, transform.scale]);

    const isExpandAllDisabled = useMemo(() => {
        return !Object.values(mindMapData.nodes).some(n => n.isCollapsed);
    }, [mindMapData.nodes]);

    const isCollapseAllDisabled = useMemo(() => {
        return !Object.values(mindMapData.nodes).some(n => n.parentId && !n.isCollapsed);
    }, [mindMapData.nodes]);


    return (
        <div 
            className="mind-map-canvas" 
            ref={canvasRef}
            onWheel={handleWheel}
            onMouseDown={handleCanvasMouseDown}
            onContextMenu={handleCanvasContextMenu}
            style={{ cursor: canvasState.isPanning ? 'grabbing' : 'grab' }}
        >
            {showTopToolbar && (
                isTopToolbarVisible ? (
                    <Toolbar
                        canvasState={canvasState}
                        mindMapData={mindMapData}
                        dispatch={dispatch}
                        onUndo={onUndo}
                        onRedo={onRedo}
                        canUndo={canUndo}
                        canRedo={canRedo}
                        onAddChildNode={onAddChildNode}
                        onAddSiblingNode={onAddSiblingNode}
                        onDeleteNode={onDeleteNode}
                        commands={topToolbarCommands}
                        strictMode={strictMode}
                        selectedNode={selectedNode}
                    />
                ) : (
                    <ToolbarHandle position="top" onClick={handleShowTopToolbar} />
                )
            )}

            {isSearchActive && (
                <div className="searchbar-container" style={searchbarContainerStyle}>
                    <Searchbar 
                        dispatch={dispatch}
                        searchQuery={searchQuery}
                        searchMatches={searchMatches}
                        currentMatchIndex={currentMatchIndex}
                        mindMapData={mindMapData}
                    />
                </div>
            )}

            <svg className="mind-map-canvas__svg-layer">
                <g style={{
                    transform: `translate(${transform.translateX}px, ${transform.translateY}px) scale(${transform.scale})`,
                    transition: (canvasState.isPanning || draggingNodeId) ? 'none' : 'transform 0.3s ease'
                }}>
                    {Object.values(mindMapData.nodes)
                        .filter(node => node.parentId && mindMapData.nodes[node.parentId] && visibleNodeIds.has(node.id!))
                        .map(node => (
                            <SvgPath
                                key={`${node.parentId}-${node.id}`}
                                d={generateElbowPath(mindMapData.nodes[node.parentId!], node)}
                                className={`mind-map-canvas__connector ${draggingNodeId === node.id || draggingNodeId === node.parentId ? 'mind-map-canvas__connector--dragging' : ''}`}
                            />
                        ))}
                    
                    {Object.values(mindMapData.nodes)
                        .filter(node => visibleNodeIds.has(node.id!))
                        .map((node) => {
                        const isSearchMatch = isSearchActive && searchMatches.includes(node.id!);
                        const isCurrentMatch = isSearchMatch && currentMatchIndex !== null && searchMatches[currentMatchIndex] === node.id;
                        const descendantCount = node.isCollapsed ? countAllDescendants(mindMapData, node.id!) : 0;
                        
                        return (
                         <foreignObject
                            key={node.id}
                            x={node.position?.x ?? 0}
                            y={node.position?.y ?? 0}
                            width={node.width ?? 1}
                            height={node.height ?? 1}
                            style={{ pointerEvents: 'none', overflow: 'visible' }}
                            data-dragging={draggingNodeId === node.id}
                        >
                            <MindMapNode
                                node={node}
                                isSelected={!isSearchActive && selectedNodeId === node.id}
                                isBeingDragged={draggingNodeId === node.id}
                                onSelect={() => handleSelectNode(node.id!)}
                                onFinishEditing={onFinishEditing}
                                onDragStart={handleNodeDragStart}
                                onReadOnlyPanStart={startPanning}
                                onUpdateSize={onUpdateNodeSize}
                                onToggleCollapse={onToggleCollapse}
                                onContextMenu={handleNodeContextMenu}
                                descendantCount={descendantCount}
                                showAITag={showAITag}
                                isReadOnly={isReadOnly}
                                isDraggable={isDraggable}
                                isSearchMatch={isSearchMatch}
                                isCurrentSearchMatch={isCurrentMatch}
                                searchQuery={searchQuery}
                                showNodeType={showNodeType}
                                showPriority={showPriority}
                            />
                        </foreignObject>
                    )})}
                </g>
            </svg>
            
            {showBottomToolbar && (
                isBottomToolbarVisible ? (
                    <BottomToolbar 
                        dispatch={dispatch}
                        canvasState={canvasState}
                        canvasRef={canvasRef}
                        mindMapData={mindMapData}
                        onLayout={onLayout}
                        commands={bottomToolbarCommands}
                        visibleNodeIds={visibleNodeIds}
                    />
                ) : (
                    <ToolbarHandle position="bottom" onClick={handleShowBottomToolbar} />
                )
            )}
            
            {showContextMenu && contextMenu.isVisible && contextMenuNode && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    node={contextMenuNode}
                    onClose={handleCloseContextMenu}
                    onAddChildNode={onAddChildNode}
                    onAddSiblingNode={onAddSiblingNode}
                    onDeleteNode={(nodeId: string) => {
                        onDeleteNode(nodeId);
                        dispatch({ type: 'SELECT_NODE', payload: { nodeId: null } });
                    }}
                    onToggleCollapse={onToggleCollapse}
                    onUpdateNodeType={onUpdateNodeType}
                    onUpdateNodePriority={onUpdateNodePriority}
                    priorityEditableNodeTypes={priorityEditableNodeTypes}
                    isRoot={contextMenuNode.id === mindMapData.rootId}
                    isReadOnly={isReadOnly}
                    strictMode={strictMode ?? false}
                />
            )}
            {showCanvasContextMenu && canvasContextMenu.isVisible && (
                <CanvasContextMenu
                    x={canvasContextMenu.x}
                    y={canvasContextMenu.y}
                    onClose={handleCloseCanvasContextMenu}
                    onExpandAllNodes={onExpandAllNodes}
                    onCollapseAllNodes={onCollapseAllNodes}
                    onFitView={handleFitView}
                    onCenterView={handleCenterView}
                    isExpandAllDisabled={isExpandAllDisabled}
                    isCollapseAllDisabled={isCollapseAllDisabled}
                />
            )}
        </div>
    );
};