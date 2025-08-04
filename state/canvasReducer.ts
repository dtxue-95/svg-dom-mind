import type { CanvasState } from './canvasState';
import type { CanvasTransform, MindMapNodeData } from '../types';

export type CanvasAction =
    | { type: 'SET_TRANSFORM'; payload: Partial<CanvasTransform> }
    | { type: 'ZOOM'; payload: { scaleAmount: number; centerX: number; centerY: number } }
    | { type: 'PAN'; payload: { dx: number; dy: number } }
    | { type: 'SELECT_NODE'; payload: { nodeId: string | null } }
    | { type: 'SET_DRAGGING_NODE'; payload: { nodeId: string | null } }
    | { type: 'SET_PANNING'; payload: { isPanning: boolean } }
    | { type: 'TOGGLE_READ_ONLY' }
    | { type: 'SET_TOOLBAR_VISIBILITY'; payload: { isVisible: boolean } }
    | { type: 'SET_TOP_TOOLBAR_VISIBILITY'; payload: { isVisible: boolean } }
    | { type: 'START_SEARCH' }
    | { type: 'STOP_SEARCH' }
    | { type: 'SET_SEARCH_QUERY'; payload: { query: string; nodes: Record<string, MindMapNodeData> } }
    | { type: 'GO_TO_NEXT_MATCH' }
    | { type: 'GO_TO_PREVIOUS_MATCH' }
    | { type: 'SHOW_CONTEXT_MENU'; payload: { nodeId: string; x: number; y: number } }
    | { type: 'HIDE_CONTEXT_MENU' }
    | { type: 'SHOW_CANVAS_CONTEXT_MENU'; payload: { x: number; y: number } }
    | { type: 'HIDE_CANVAS_CONTEXT_MENU' };

export const canvasReducer = (state: CanvasState, action: CanvasAction): CanvasState => {
    switch (action.type) {
        case 'SET_TRANSFORM':
            return {
                ...state,
                transform: { ...state.transform, ...action.payload },
            };
        case 'ZOOM': {
            const { scaleAmount, centerX, centerY } = action.payload;

            const prospectiveScale = state.transform.scale * scaleAmount;
            // Clamp the scale between 10% (0.1) and 400% (4.0)
            const newScale = Math.max(0.1, Math.min(prospectiveScale, 4.0));

            // If scale is at the limit and we're trying to go further, do nothing.
            if (newScale === state.transform.scale) {
                return state;
            }

            // Calculate the actual scale change to adjust translation correctly
            const effectiveScaleAmount = newScale / state.transform.scale;

            const newTranslateX = centerX - (centerX - state.transform.translateX) * effectiveScaleAmount;
            const newTranslateY = centerY - (centerY - state.transform.translateY) * effectiveScaleAmount;
            
            return {
                ...state,
                transform: {
                    ...state.transform,
                    scale: newScale,
                    translateX: newTranslateX,
                    translateY: newTranslateY,
                },
            };
        }
        case 'PAN': {
            const { dx, dy } = action.payload;
            return {
                ...state,
                transform: {
                    ...state.transform,
                    translateX: state.transform.translateX + dx,
                    translateY: state.transform.translateY + dy,
                },
            };
        }
        case 'SELECT_NODE':
            return { ...state, selectedNodeId: action.payload.nodeId };
        case 'SET_DRAGGING_NODE':
            return { ...state, draggingNodeId: action.payload.nodeId };
        case 'SET_PANNING':
            return { ...state, isPanning: action.payload.isPanning };
        case 'TOGGLE_READ_ONLY':
            return { ...state, isReadOnly: !state.isReadOnly };
        case 'SET_TOOLBAR_VISIBILITY':
            return { ...state, isBottomToolbarVisible: action.payload.isVisible };
        case 'SET_TOP_TOOLBAR_VISIBILITY':
            return { ...state, isTopToolbarVisible: action.payload.isVisible };
        case 'START_SEARCH':
            return { ...state, isSearchActive: true, selectedNodeId: null };
        case 'STOP_SEARCH':
            return { ...state, isSearchActive: false, searchQuery: '', searchMatches: [], currentMatchIndex: null };
        case 'SET_SEARCH_QUERY': {
            const { query, nodes } = action.payload;
            const lowerCaseQuery = query.toLowerCase();
            
            if (!lowerCaseQuery) {
                return { ...state, searchQuery: query, searchMatches: [], currentMatchIndex: null };
            }

            const matches = Object.values(nodes)
                .filter(node => node.text?.toLowerCase().includes(lowerCaseQuery))
                .map(node => node.id!);
            
            return { 
                ...state, 
                searchQuery: query, 
                searchMatches: matches, 
                currentMatchIndex: matches.length > 0 ? 0 : null 
            };
        }
        case 'GO_TO_NEXT_MATCH': {
            if (state.searchMatches.length === 0 || state.currentMatchIndex === null) return state;
            const nextIndex = (state.currentMatchIndex + 1) % state.searchMatches.length;
            return { ...state, currentMatchIndex: nextIndex };
        }
        case 'GO_TO_PREVIOUS_MATCH': {
            if (state.searchMatches.length === 0 || state.currentMatchIndex === null) return state;
            const prevIndex = (state.currentMatchIndex - 1 + state.searchMatches.length) % state.searchMatches.length;
            return { ...state, currentMatchIndex: prevIndex };
        }
        case 'SHOW_CONTEXT_MENU':
            return { 
                ...state,
                contextMenu: { isVisible: true, ...action.payload },
                canvasContextMenu: { ...state.canvasContextMenu, isVisible: false },
            };
        case 'HIDE_CONTEXT_MENU':
            return { ...state, contextMenu: { ...state.contextMenu, isVisible: false } };
        case 'SHOW_CANVAS_CONTEXT_MENU':
            return {
                ...state,
                canvasContextMenu: { isVisible: true, ...action.payload },
                contextMenu: { ...state.contextMenu, isVisible: false },
            };
        case 'HIDE_CANVAS_CONTEXT_MENU':
            return { ...state, canvasContextMenu: { ...state.canvasContextMenu, isVisible: false } };
        default:
            return state;
    }
};