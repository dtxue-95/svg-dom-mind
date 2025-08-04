import type { CanvasTransform } from '../types';

export interface CanvasContextMenu {
    isVisible: boolean;
    x: number;
    y: number;
    nodeId: string | null;
}

export interface CanvasBackgroundContextMenuState {
    isVisible: boolean;
    x: number;
    y: number;
}

export interface CanvasState {
    transform: CanvasTransform;
    selectedNodeId: string | null;
    draggingNodeId: string | null;
    isPanning: boolean;
    isReadOnly: boolean;
    isBottomToolbarVisible: boolean;
    isTopToolbarVisible: boolean;
    isSearchActive: boolean;
    searchQuery: string;
    searchMatches: string[];
    currentMatchIndex: number | null;
    contextMenu: CanvasContextMenu;
    canvasContextMenu: CanvasBackgroundContextMenuState;
}

export const getInitialCanvasState = (rootId: string, options: {
    showTopToolbar?: boolean;
    showBottomToolbar?: boolean;
} = {}): CanvasState => ({
    transform: {
        scale: 1,
        translateX: 0,
        translateY: 0,
    },
    selectedNodeId: rootId,
    draggingNodeId: null,
    isPanning: false,
    isReadOnly: true,
    isBottomToolbarVisible: options.showBottomToolbar ?? true,
    isTopToolbarVisible: options.showTopToolbar ?? true,
    isSearchActive: false,
    searchQuery: '',
    searchMatches: [],
    currentMatchIndex: null,
    contextMenu: {
        isVisible: false,
        x: 0,
        y: 0,
        nodeId: null,
    },
    canvasContextMenu: {
        isVisible: false,
        x: 0,
        y: 0,
    },
});