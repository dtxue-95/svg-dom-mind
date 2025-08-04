import { MindMapData, MindMapNodeData, RawNode, reverseNodeTypeMapping, reversePriorityMapping } from '../types';

/**
 * Converts a single MindMapNodeData object to a RawNode object without its descendants.
 * This is used for representing single nodes in a chain or as a parent.
 * @param node The internal node data.
 * @returns A RawNode object without children.
 */
export const convertSingleMindMapNodeToRawNode = (node?: MindMapNodeData): RawNode | undefined => {
    if (!node) return undefined;

    const rawNode: RawNode = {
        id: node.id,
        text: node.text,
        nodeType: node.nodeType ? reverseNodeTypeMapping[node.nodeType] : undefined,
        priority: node.priority ? reversePriorityMapping[node.priority] : undefined,
        isGeneration: node.isGeneration,
    };

    // Clean up undefined properties for a cleaner object
    if (rawNode.nodeType === undefined) delete rawNode.nodeType;
    if (rawNode.priority === undefined || rawNode.priority === null) delete rawNode.priority;
    if (rawNode.isGeneration === undefined) delete rawNode.isGeneration;

    return rawNode;
};

/**
 * Recursively builds a hierarchical RawNode tree from a flat MindMapData structure,
 * starting from a given node ID.
 * @param nodeId The ID of the node to start building the tree from.
 * @param allNodes The record of all nodes from the internal state.
 * @returns A hierarchical RawNode representing the specified node and its descendants.
 */
const buildRawTree = (nodeId: string, allNodes: Record<string, MindMapNodeData>): RawNode => {
    const node = allNodes[nodeId];
    if (!node) {
        console.error(`Node with id ${nodeId} not found during hierarchical conversion.`);
        return { id: nodeId, text: 'Error: Node not found' };
    }

    const rawNode: RawNode = convertSingleMindMapNodeToRawNode(node) ?? {};

    const children = (node.children ?? [])
        .map(childId => buildRawTree(childId, allNodes))
        .filter(child => child); // Filter out any potential errors

    if (children.length > 0) {
        rawNode.children = children;
    }

    return rawNode;
};

/**
 * Converts the entire flat MindMapData object into a single hierarchical RawNode tree.
 * @param mindMapData The complete internal mind map data.
 * @returns A single hierarchical RawNode representing the entire mind map.
 */
export const convertMindMapDataToRawNode = (mindMapData: MindMapData): RawNode => {
    if (!mindMapData || !mindMapData.rootId || !mindMapData.nodes[mindMapData.rootId]) {
        return {} as RawNode; // Return an empty object for an empty or invalid mind map
    }
    return buildRawTree(mindMapData.rootId, mindMapData.nodes);
};

/**
 * Converts a specific node and its entire descendant tree from a flat MindMapData object
 * into a hierarchical RawNode tree.
 * @param nodeId The ID of the root of the subtree to convert.
 * @param mindMapData The complete internal mind map data.
 * @returns A hierarchical RawNode representing the specified subtree.
 */
export const convertNodeToRawTree = (nodeId: string, mindMapData: MindMapData): RawNode => {
    if (!mindMapData.nodes[nodeId]) {
        return {} as RawNode;
    }
    return buildRawTree(nodeId, mindMapData.nodes);
};
