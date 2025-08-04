import type { MindMapData, MindMapNodeData, RawNode } from '../types';
import { nodeTypeMapping, priorityMapping } from '../types';
import { MIN_NODE_HEIGHT } from '../constants';

/**
 * Transforms the hierarchical raw data into the flat structure required by the mind map application.
 * @param rawData The root node of the raw hierarchical data.
 * @returns A MindMapData object.
 */
export const createInitialMindMap = (rawData: RawNode): MindMapData => {
    const mindMap: MindMapData = {
        rootId: rawData.id,
        nodes: {},
    };

    /**
     * A recursive helper function to traverse the raw data tree and populate the flat nodes map.
     * @param rawNode The current raw node to process.
     * @param parentId The ID of the parent node, or null for the root.
     */
    const traverse = (rawNode: RawNode, parentId: string | null) => {
        const childrenIds = (rawNode.children ?? []).map(child => child.id);

        const nodeData: MindMapNodeData = {
            id: rawNode.id,
            text: rawNode.text,
            parentId,
            children: childrenIds,
            position: { x: 0, y: 0 }, // Initial position, will be set by auto-layout.
            // width: MIN_NODE_WIDTH, // Removed. Width will be calculated on first render.
            height: MIN_NODE_HEIGHT, // Keep min-height for clickability.
            nodeType: nodeTypeMapping[rawNode.nodeType] || 'GENERAL',
            priority: typeof rawNode.priority !== 'undefined' ? priorityMapping[rawNode.priority as keyof typeof priorityMapping] : null,
            isGeneration: rawNode.isGeneration,
            isCollapsed: false,
        };
        
        mindMap.nodes[rawNode.id] = nodeData;

        // Recurse for all children.
        (rawNode.children ?? []).forEach(child => traverse(child, rawNode.id));
    };

    traverse(rawData, null);

    return mindMap;
};