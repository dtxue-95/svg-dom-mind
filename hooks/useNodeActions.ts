import { useCallback } from 'react';
import type { MindMapData, MindMapNodeData, NodeType, DataChangeCallback } from '../types';
import { NODE_TYPE_PROPS, MIN_NODE_HEIGHT } from '../constants';
import { findAllDescendantIds } from '../utils/findAllDescendantIds';
import { getNodeChain } from '../utils/dataChangeUtils';
import type { MindMapAction } from '../state/mindMapReducer';
import { mindMapReducer } from '../state/mindMapReducer';
import { OperationType } from '../types';
import { convertDataChangeInfo } from '../utils/callbackDataConverter';

type DispatchFunction = React.Dispatch<MindMapAction | { type: 'UNDO' } | { type: 'REDO' }>;
type PerformLayoutFunction = (map: MindMapData) => MindMapData;

export const useNodeActions = (
    mindMap: MindMapData,
    dispatch: DispatchFunction,
    performLayout: PerformLayoutFunction,
    strictMode: boolean,
    onDataChange?: DataChangeCallback
) => {
    const addChildNode = useCallback((parentId: string) => {
        const parentNode = mindMap.nodes[parentId];
        if (!parentNode) return;

        const newId = crypto.randomUUID();
        let newNode: MindMapNodeData;

        if (!strictMode) {
             newNode = {
                id: newId,
                text: '新分支主题',
                parentId,
                children: [],
                position: { x: 0, y: 0 },
                height: MIN_NODE_HEIGHT,
                nodeType: 'GENERAL',
                priority: null,
                isCollapsed: false,
            };
        } else {
            let newNodeType: NodeType | null = null;
            let shouldBeFirstChild = false;

            switch (parentNode.nodeType) {
                case 'DEMAND':
                    newNodeType = 'MODULE';
                    break;
                case 'MODULE':
                    newNodeType = 'TEST_POINT';
                    break;
                case 'TEST_POINT':
                    newNodeType = 'USE_CASE';
                    break;
                case 'USE_CASE': {
                    const children = (parentNode.children ?? []).map(id => mindMap.nodes[id]);
                    const hasPrecondition = children.some(child => child?.nodeType === 'PRECONDITION');
                    if (!hasPrecondition) {
                        newNodeType = 'PRECONDITION';
                        shouldBeFirstChild = true;
                    } else {
                        newNodeType = 'STEP';
                    }
                    break;
                }
                case 'STEP': {
                    const children = (parentNode.children ?? []).map(id => mindMap.nodes[id]);
                    const hasExpectedResult = children.some(child => child?.nodeType === 'EXPECTED_RESULT');
                    if (hasExpectedResult) {
                        console.warn(`Cannot add more than one 'EXPECTED_RESULT' child to a 'STEP' node in strict mode.`);
                        return; // Abort
                    }
                    newNodeType = 'EXPECTED_RESULT';
                    break;
                }
                case 'PRECONDITION':
                case 'EXPECTED_RESULT':
                    console.warn(`Cannot add child to ${parentNode.nodeType} in strict mode.`);
                    return; // Abort
                default:
                    newNodeType = 'GENERAL';
                    break;
            }

            if (!newNodeType) return; // Should not happen with the logic above

            newNode = {
                id: newId,
                text: NODE_TYPE_PROPS[newNodeType].label,
                parentId,
                children: [],
                position: { x: 0, y: 0 },
                height: MIN_NODE_HEIGHT,
                nodeType: newNodeType,
                priority: null,
                isCollapsed: false,
            };
            
            const parentChildren = parentNode.children ?? [];
            const newChildren = shouldBeFirstChild
                ? [newId, ...parentChildren]
                : [...parentChildren, newId];
            
            const newMindMap: MindMapData = {
                ...mindMap,
                nodes: {
                    ...mindMap.nodes,
                    [newId]: newNode,
                    [parentId]: {
                        ...parentNode,
                        children: newChildren,
                    },
                },
            };
            const laidOutMap = performLayout(newMindMap);
             if (onDataChange) {
                const chain = getNodeChain(laidOutMap, newId);
                const info = {
                    operationType: OperationType.ADD_NODE,
                    timestamp: Date.now(),
                    description: `Added node '${newNode.text}' as a child of '${parentNode.text}'`,
                    previousData: mindMap,
                    currentData: laidOutMap,
                    affectedNodeIds: [newId],
                    addedNodes: [laidOutMap.nodes[newId]],
                    currentNode: laidOutMap.nodes[newId],
                    parentNode: laidOutMap.nodes[parentId],
                    idChain: chain.ids,
                    idChainNodes: chain.nodes,
                    parentIdChain: chain.ids.slice(0, -1),
                    parentIdChainNodes: chain.nodes.slice(0, -1),
                };
                onDataChange(convertDataChangeInfo(info));
            }
            dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
            return;
        }


        const newMindMap: MindMapData = {
            ...mindMap,
            nodes: {
                ...mindMap.nodes,
                [newId]: newNode,
                [parentId]: {
                    ...parentNode,
                    children: [...(parentNode.children ?? []), newId],
                },
            },
        };
        const laidOutMap = performLayout(newMindMap);
        if (onDataChange) {
            const chain = getNodeChain(laidOutMap, newId);
            const info = {
                operationType: OperationType.ADD_NODE,
                timestamp: Date.now(),
                description: `Added node '${newNode.text}' as a child of '${parentNode.text}'`,
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: [newId],
                addedNodes: [laidOutMap.nodes[newId]],
                currentNode: laidOutMap.nodes[newId],
                parentNode: laidOutMap.nodes[parentId],
                idChain: chain.ids,
                idChainNodes: chain.nodes,
                parentIdChain: chain.ids.slice(0, -1),
                parentIdChainNodes: chain.nodes.slice(0, -1),
            };
            onDataChange(convertDataChangeInfo(info));
        }
        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });
    }, [mindMap, dispatch, performLayout, strictMode, onDataChange]);

    const addSiblingNode = useCallback((nodeId: string) => {
        const parentId = mindMap.nodes[nodeId]?.parentId;
        if (!parentId) {
            console.warn('Cannot add sibling to the root node.');
            return;
        }
        
        if (strictMode) {
             const node = mindMap.nodes[nodeId];
             const parentNode = mindMap.nodes[parentId];
             if (node?.nodeType === 'EXPECTED_RESULT') {
                 console.warn(`Cannot add sibling to ${node.nodeType} in strict mode.`);
                 return;
             }
             if (parentNode?.nodeType === 'USE_CASE' && node?.nodeType !== 'PRECONDITION') {
                 // Sibling of a STEP is a STEP, Sibling of PRECONDITION is a STEP
                 addChildNode(parentId);
                 return;
             }
        }
        
        addChildNode(parentId);
    }, [mindMap.nodes, addChildNode, strictMode]);

    const deleteNode = useCallback((nodeId: string) => {
        if (nodeId === mindMap.rootId) return;

        const nodeToDelete = mindMap.nodes[nodeId];
        if (!nodeToDelete) return;

        const parentNode = mindMap.nodes[nodeToDelete.parentId!];

        let newMindMap = { ...mindMap, nodes: { ...mindMap.nodes } };
        const nodesToDeleteIds = findAllDescendantIds(newMindMap, nodeId);
        const deletedNodesData = Array.from(nodesToDeleteIds).map(id => newMindMap.nodes[id]);
        
        if(parentNode && newMindMap.nodes[parentNode.id!]) {
            const parent = newMindMap.nodes[parentNode.id!];
            newMindMap.nodes[parentNode.id!] = {
                ...parent,
                children: (parent.children ?? []).filter(id => id !== nodeId)
            };
        }

        nodesToDeleteIds.forEach(id => {
            delete newMindMap.nodes[id];
        });

        const laidOutMap = performLayout(newMindMap);

        if (onDataChange && nodeToDelete) {
            const parentChain = parentNode ? getNodeChain(mindMap, parentNode.id!) : { ids: [], nodes: [] };
            const info = {
                operationType: OperationType.DELETE_NODE,
                timestamp: Date.now(),
                description: `Deleted node '${nodeToDelete.text}' and ${deletedNodesData.length - 1} descendant(s)`,
                previousData: mindMap,
                currentData: laidOutMap,
                affectedNodeIds: Array.from(nodesToDeleteIds),
                deletedNodes: deletedNodesData,
                currentNode: nodeToDelete,
                parentNode: parentNode,
                parentIdChain: parentChain.ids,
                parentIdChainNodes: parentChain.nodes,
            };
            onDataChange(convertDataChangeInfo(info));
        }
        
        dispatch({ type: 'SET_MIND_MAP', payload: laidOutMap });

    }, [mindMap, dispatch, performLayout, onDataChange]);

    const updateNodePosition = useCallback((nodeId: string, position: { x: number, y: number }) => {
        const action: MindMapAction = { type: 'UPDATE_NODE_POSITION', payload: { nodeId, position } };
        const nextState = mindMapReducer(mindMap, action);
        if (nextState === mindMap) return;

        if (onDataChange) {
            const nodeAfter = nextState.nodes[nodeId];
            const parentNode = nextState.nodes[nodeAfter.parentId!];
            const chain = getNodeChain(nextState, nodeId);
            const info = {
                operationType: OperationType.MOVE_NODE,
                timestamp: Date.now(),
                description: `Moved node '${nodeAfter.text}'`,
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
        addChildNode,
        addSiblingNode,
        deleteNode,
        updateNodePosition,
    };
};