import { useReducer, useCallback, useEffect, useRef } from 'react';
import { useAutoLayout } from './useAutoLayout';
import { useNodeActions } from './useNodeActions';
import { autoLayout } from '../utils/autoLayout';
import { mindMapReducer, MindMapAction } from '../state/mindMapReducer';
import { createHistoryReducer } from './useMindMapState';
import type { MindMapData, NodeType, NodePriority, DataChangeCallback } from '../types';
import { OperationType } from '../types';
import { getNodeChain } from '../utils/dataChangeUtils';
import { convertDataChangeInfo } from '../utils/callbackDataConverter';
import { MIN_NODE_HEIGHT } from '../constants';

const historicMindMapReducer = createHistoryReducer(mindMapReducer, {
    ignoreActions: ['UPDATE_NODE_SIZE'],
});
const emptyMindMap: MindMapData = { rootId: '', nodes: {} };

export const useMindMap = (
    initialMindMap: MindMapData, 
    strictMode: boolean = false,
    onDataChange?: DataChangeCallback
) => {
    const [history, dispatch] = useReducer(historicMindMapReducer, {
        past: [],
        present: initialMindMap,
        future: [],
    });

    const { present: mindMap, past, future } = history;
    const canUndo = past.length > 0;
    const canRedo = future.length > 0;
    
    const mindMapRef = useRef(mindMap);
    mindMapRef.current = mindMap;

    const onDataChangeRef = useRef(onDataChange);
    onDataChangeRef.current = onDataChange;

    const { triggerAutoLayout } = useAutoLayout(mindMap, dispatch, onDataChange);
    
    const { 
        addChildNode,
        addSiblingNode,
        deleteNode, 
        updateNodePosition,
    } = useNodeActions(mindMap, dispatch, autoLayout, strictMode, onDataChange);
    
    const initialLoadFired = useRef(false);
    useEffect(() => {
        if (onDataChange && !initialLoadFired.current) {
            const info = {
                operationType: OperationType.LOAD_DATA,
                timestamp: Date.now(),
                description: 'Initial data loaded',
                previousData: emptyMindMap,
                currentData: initialMindMap,
            };
            onDataChange(convertDataChangeInfo(info));
            initialLoadFired.current = true;
        }
    }, [onDataChange, initialMindMap]);

    const initialLayoutDone = useRef(false);
    // This effect handles the initial auto-layout after all nodes have been measured.
    useEffect(() => {
        // We only want this to run once after the initial data load.
        if (initialLayoutDone.current || !mindMap.rootId) return;
        
        const nodes = Object.values(mindMap.nodes);
        if (nodes.length === 0) return;

        // Check if all nodes have a width defined. This signifies the end of the initial measurement pass.
        const allNodesMeasured = !nodes.some(n => typeof n.width === 'undefined');

        if (allNodesMeasured) {
            const laidOutMap = autoLayout(mindMap);

            if (onDataChangeRef.current) {
                const info = {
                    operationType: OperationType.LAYOUT,
                    timestamp: Date.now(),
                    description: 'Initial auto-layout applied',
                    previousData: mindMap,
                    currentData: laidOutMap,
                };
                onDataChangeRef.current(convertDataChangeInfo(info));
            }
            
            // Set the initial state without creating an undo history entry.
            dispatch({ type: 'RESET_HISTORY', payload: laidOutMap });
            initialLayoutDone.current = true;
        }
    }, [mindMap, dispatch]);

    const updateNodeSizeAndLayout = useCallback((nodeId: string, size: { width: number; height: number; }, options: { layout: boolean } = { layout: true }) => {
        const currentMindMap = mindMapRef.current;
        const node = currentMindMap.nodes[nodeId];
        if (!node || (node.width === size.width && node.height === size.height)) {
            return;
        }

        if (options.layout) {
            const stateWithUpdatedSize = {
                ...currentMindMap,
                nodes: {
                    ...currentMindMap.nodes,
                    [nodeId]: { ...node, width: size.width, height: size.height },
                },
            };
            // This is a "final" size update that requires a full layout.
            const laidOutMap = autoLayout(stateWithUpdatedSize);
            if (onDataChangeRef.current) {
                const info = {
                    operationType: OperationType.LAYOUT,
                    timestamp: Date.now(),
                    description: `Updated size for node '${node.text}' and re-laid out`,
                    previousData: currentMindMap,
                    currentData: laidOutMap,
                    affectedNodeIds: [nodeId],
                    updatedNodes: [laidOutMap.nodes[nodeId]],
                };
                onDataChangeRef.current(convertDataChangeInfo(info));
            }
            dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
        } else {
            // This is a "temporary" size update (e.g., initial measure, live textarea resize).
            // Just update the node size in the state without re-laying out the whole tree.
            dispatch({ type: 'UPDATE_NODE_SIZE', payload: { nodeId, width: size.width, height: size.height } });
        }
    }, [dispatch]);
    
    const finishNodeEditing = useCallback((
        nodeId: string, 
        text: string, 
        size: { width: number; height: number; },
        initialSize: { width: number; height: number; }
    ) => {
        const currentMindMap = mindMapRef.current;
        const node = currentMindMap.nodes[nodeId];
        if (!node) return;

        // This is the state we want to archive for undo.
        // It has the old text (from currentMindMap) and the old size (passed in).
        const stateBeforeEdit = {
            ...currentMindMap,
            nodes: {
                ...currentMindMap.nodes,
                [nodeId]: {
                    ...node,
                    width: initialSize.width,
                    height: initialSize.height,
                },
            },
        };

        // This is the state with final text and size, before layout.
        const stateWithUpdates = {
            ...currentMindMap,
            nodes: {
                ...currentMindMap.nodes,
                [nodeId]: { ...node, text, width: size.width, height: size.height },
            },
        };
        // This is the final state after layout.
        const laidOutMap = autoLayout(stateWithUpdates);

        if (onDataChangeRef.current) {
            const nodeAfter = laidOutMap.nodes[nodeId];
            const parentNode = laidOutMap.nodes[nodeAfter.parentId!];
            const chain = getNodeChain(laidOutMap, nodeId);
            const info = {
                operationType: OperationType.UPDATE_NODE_TEXT,
                timestamp: Date.now(),
                description: `Updated node '${node.text}'`,
                previousData: stateBeforeEdit, // Use the corrected "before" state
                currentData: laidOutMap,
                affectedNodeIds: [nodeId],
                updatedNodes: [nodeAfter],
                currentNode: nodeAfter,
                parentNode: parentNode,
                idChain: chain.ids,
                idChainNodes: chain.nodes,
                parentIdChain: chain.ids.slice(0, -1),
                parentIdChainNodes: chain.nodes.slice(0, -1),
            };
            onDataChangeRef.current(convertDataChangeInfo(info));
        }
        
        // This special action manually sets the 'past' and 'present' states.
        dispatch({ type: 'COMMIT_EDIT', payload: { stateToArchive: stateBeforeEdit, newPresentState: laidOutMap } });
    }, [dispatch]);


    const undo = useCallback(() => {
        if (!canUndo) return;
        
        if (onDataChange) {
            const nextState = past[past.length - 1];
            const info = {
                operationType: OperationType.UNDO,
                timestamp: Date.now(),
                description: 'Undo last action',
                previousData: mindMap,
                currentData: nextState,
                affectedNodeIds: Object.keys(nextState.nodes),
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch({ type: 'UNDO' });
    }, [canUndo, mindMap, past, dispatch, onDataChange]);

    const redo = useCallback(() => {
        if (!canRedo) return;
        
        if (onDataChange) {
            const nextState = future[0];
            const info = {
                operationType: OperationType.REDO,
                timestamp: Date.now(),
                description: 'Redo last action',
                previousData: mindMap,
                currentData: nextState,
                affectedNodeIds: Object.keys(nextState.nodes),
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch({ type: 'REDO' });
    }, [canRedo, mindMap, future, dispatch, onDataChange]);


    const toggleNodeCollapse = useCallback((nodeId: string) => {
        const node = mindMap.nodes[nodeId];
        if (!node || !node.parentId) return;

        const nextState = mindMapReducer(mindMap, { type: 'TOGGLE_NODE_COLLAPSE', payload: { nodeId } });
        const laidOutMap = autoLayout(nextState);
        
        if (onDataChange) {
            const chain = getNodeChain(laidOutMap, nodeId);
            const info = {
                operationType: OperationType.TOGGLE_NODE_COLLAPSE,
                timestamp: Date.now(),
                description: `Node '${node.text}' ${node.isCollapsed ? 'expanded' : 'collapsed'}'`,
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: [nodeId],
                updatedNodes: [laidOutMap.nodes[nodeId]],
                currentNode: laidOutMap.nodes[nodeId],
                parentNode: laidOutMap.nodes[node.parentId],
                idChain: chain.ids,
                idChainNodes: chain.nodes,
                parentIdChain: chain.ids.slice(0, -1),
                parentIdChainNodes: chain.nodes.slice(0, -1),
            };
            onDataChange(convertDataChangeInfo(info));
        }

        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
    }, [mindMap, dispatch, onDataChange]);

    const expandNodes = useCallback((nodeIds: string[]) => {
        if (nodeIds.length === 0) return;

        const nextState = mindMapReducer(mindMap, { type: 'EXPAND_NODES', payload: { nodeIds } });
        if (nextState === mindMap) return;
        const laidOutMap = autoLayout(nextState);

        if (onDataChange) {
            const info = {
                operationType: OperationType.TOGGLE_NODE_COLLAPSE,
                timestamp: Date.now(),
                description: `Expanded ${nodeIds.length} node(s)`,
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: nodeIds,
                updatedNodes: nodeIds.map(id => laidOutMap.nodes[id]),
            };
            onDataChange(convertDataChangeInfo(info));
        }

        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
    }, [mindMap, dispatch, onDataChange]);

    const expandAllNodes = useCallback(() => {
        const nextState = mindMapReducer(mindMap, { type: 'EXPAND_ALL_NODES' });
        if (nextState === mindMap) return;
        const laidOutMap = autoLayout(nextState);

        if (onDataChange) {
             const changedNodes = Object.values(laidOutMap.nodes).filter(
                (node, i) => node.isCollapsed !== Object.values(mindMap.nodes)[i].isCollapsed
            );
            const info = {
                operationType: OperationType.TOGGLE_NODE_COLLAPSE,
                timestamp: Date.now(),
                description: 'Expanded all nodes',
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: changedNodes.map(n => n.id!),
                updatedNodes: changedNodes,
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
    }, [mindMap, dispatch, onDataChange]);

    const collapseAllNodes = useCallback(() => {
        const nextState = mindMapReducer(mindMap, { type: 'COLLAPSE_ALL_NODES' });
        if (nextState === mindMap) return;
        const laidOutMap = autoLayout(nextState);

        if (onDataChange) {
            const changedNodes = Object.values(laidOutMap.nodes).filter(
                (node, i) => node.isCollapsed !== Object.values(mindMap.nodes)[i].isCollapsed
            );
            const info = {
                operationType: OperationType.TOGGLE_NODE_COLLAPSE,
                timestamp: Date.now(),
                description: 'Collapsed all nodes',
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: changedNodes.map(n => n.id!),
                updatedNodes: changedNodes,
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
    }, [mindMap, dispatch, onDataChange]);

    const updateNodeType = useCallback((nodeId: string, nodeType: NodeType) => {
        const action: MindMapAction = { type: 'UPDATE_NODE_TYPE', payload: { nodeId, nodeType } };
        const nextState = mindMapReducer(mindMap, action);
        if (nextState === mindMap) return;

        if (onDataChange) {
            const nodeBefore = mindMap.nodes[nodeId];
            const nodeAfter = nextState.nodes[nodeId];
            const parentNode = nextState.nodes[nodeAfter.parentId!];
            const chain = getNodeChain(nextState, nodeId);
            const info = {
                operationType: OperationType.UPDATE_NODE_TYPE,
                timestamp: Date.now(),
                description: `Changed node '${nodeBefore.text}' type to ${nodeType}`,
                previousData: mindMap,
                currentData: nextState,
                affectedNodeIds: [nodeId],
                updatedNodes: [nodeAfter],
                currentNode: nodeAfter,
                parentNode: parentNode,
                idChain: chain.ids,
                idChainNodes: chain.nodes,
                parentIdChain: chain.ids.slice(0, -1),
                parentIdChainNodes: chain.nodes.slice(0, -1),
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch(action);
    }, [mindMap, dispatch, onDataChange]);

    const updateNodePriority = useCallback((nodeId: string, priority: NodePriority) => {
        const action: MindMapAction = { type: 'UPDATE_NODE_PRIORITY', payload: { nodeId, priority } };
        const nextState = mindMapReducer(mindMap, action);
        if (nextState === mindMap) return;

        if (onDataChange) {
            const nodeBefore = mindMap.nodes[nodeId];
            const nodeAfter = nextState.nodes[nodeId];
            const parentNode = nextState.nodes[nodeAfter.parentId!];
            const chain = getNodeChain(nextState, nodeId);
            const info = {
                operationType: OperationType.UPDATE_NODE_PRIORITY,
                timestamp: Date.now(),
                description: `Updated priority for node '${nodeAfter.text}' to ${priority}`,
                previousData: mindMap,
                currentData: nextState,
                affectedNodeIds: [nodeId],
                updatedNodes: [nodeAfter],
                currentNode: nodeAfter,
                parentNode: parentNode,
                idChain: chain.ids,
                idChainNodes: chain.nodes,
                parentIdChain: chain.ids.slice(0, -1),
                parentIdChainNodes: chain.nodes.slice(0, -1),
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch(action);
    }, [mindMap, dispatch, onDataChange]);


    return {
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
    };
};