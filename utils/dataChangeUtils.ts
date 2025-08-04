
import type { MindMapData, MindMapNodeData } from '../types';

/**
 * Finds the chain of nodes from the root to a given node.
 * @param mindMap The mind map data.
 * @param nodeId The ID of the target node.
 * @returns An object containing arrays of ancestor IDs and nodes, in order from root to the node itself.
 */
export const getNodeChain = (mindMap: MindMapData, nodeId: string): { ids: string[], nodes: MindMapNodeData[] } => {
    const chainNodes: MindMapNodeData[] = [];
    const chainIds: string[] = [];
    let currentNode = mindMap.nodes[nodeId];

    // Traverse up from the node to the root
    while (currentNode) {
        chainNodes.unshift(currentNode); // Add to the beginning
        chainIds.unshift(currentNode.id!);
        currentNode = currentNode.parentId ? mindMap.nodes[currentNode.parentId] : undefined;
    }

    return { ids: chainIds, nodes: chainNodes };
};
