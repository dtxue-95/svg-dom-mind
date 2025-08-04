import type { MindMapData, NodeType, NodePriority } from '../types';
import { NODE_TYPE_PROPS } from '../constants';

export type MindMapAction =
    | { type: 'SET_MIND_MAP'; payload: MindMapData }
    | { type: 'UPDATE_NODE_TEXT'; payload: { nodeId: string; text: string } }
    | { type: 'UPDATE_NODE_TYPE'; payload: { nodeId: string; nodeType: NodeType } }
    | { type: 'UPDATE_NODE_PRIORITY'; payload: { nodeId: string; priority: NodePriority } }
    | { type: 'UPDATE_NODE_POSITION'; payload: { nodeId: string; position: { x: number; y: number } } }
    | { type: 'UPDATE_NODE_SIZE'; payload: { nodeId: string, width: number, height: number } }
    | { type: 'TOGGLE_NODE_COLLAPSE', payload: { nodeId: string } }
    | { type: 'EXPAND_NODES', payload: { nodeIds: string[] } }
    | { type: 'EXPAND_ALL_NODES' }
    | { type: 'COLLAPSE_ALL_NODES' };

export const mindMapReducer = (state: MindMapData, action: MindMapAction): MindMapData => {
    switch (action.type) {
        case 'SET_MIND_MAP':
            return action.payload;
        
        case 'UPDATE_NODE_TEXT': {
            const { nodeId, text } = action.payload;
            if (!state.nodes[nodeId]) return state;
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...state.nodes[nodeId],
                        text,
                    },
                },
            };
        }

        case 'UPDATE_NODE_TYPE': {
            const { nodeId, nodeType } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;

            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        nodeType,
                        text: NODE_TYPE_PROPS[nodeType].label,
                    },
                },
            };
        }

        case 'UPDATE_NODE_PRIORITY': {
            const { nodeId, priority } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;

            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        priority,
                    },
                },
            };
        }

        case 'UPDATE_NODE_POSITION': {
            const { nodeId, position } = action.payload;
            if (!state.nodes[nodeId]) return state;
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...state.nodes[nodeId],
                        position,
                    },
                },
            };
        }

        case 'UPDATE_NODE_SIZE': {
            const { nodeId, width, height } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            if (node.width === width && node.height === height) return state;
            
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        width,
                        height,
                    },
                },
            };
        }
        
        case 'TOGGLE_NODE_COLLAPSE': {
            const { nodeId } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: {
                        ...node,
                        isCollapsed: !node.isCollapsed,
                    },
                },
            };
        }

        case 'EXPAND_NODES': {
            const { nodeIds } = action.payload;
            const newNodes = { ...state.nodes };
            let changed = false;

            nodeIds.forEach(nodeId => {
                const node = newNodes[nodeId];
                if (node && node.isCollapsed) {
                    newNodes[nodeId] = { ...node, isCollapsed: false };
                    changed = true;
                }
            });

            if (!changed) return state;

            return {
                ...state,
                nodes: newNodes,
            };
        }

        case 'EXPAND_ALL_NODES': {
            const newNodes = { ...state.nodes };
            let changed = false;
            Object.keys(newNodes).forEach(id => {
                if (newNodes[id].isCollapsed) {
                    newNodes[id] = { ...newNodes[id], isCollapsed: false };
                    changed = true;
                }
            });
            if (!changed) return state;
            return { ...state, nodes: newNodes };
        }

        case 'COLLAPSE_ALL_NODES': {
            const newNodes = { ...state.nodes };
            let changed = false;
            Object.keys(newNodes).forEach(id => {
                if (id !== state.rootId && !newNodes[id].isCollapsed) {
                    newNodes[id] = { ...newNodes[id], isCollapsed: true };
                    changed = true;
                }
            });
            if (!changed) return state;
            return { ...state, nodes: newNodes };
        }

        default:
            return state;
    }
};