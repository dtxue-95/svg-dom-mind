import type { MindMapData } from '../types';

export const findAllDescendantIds = (mindMap: MindMapData, nodeId: string): Set<string> => {
    const nodesToDelete = new Set<string>();
    const queue = [nodeId];

    while (queue.length > 0) {
        const currentId = queue.shift()!;
        nodesToDelete.add(currentId);
        const node = mindMap.nodes[currentId];
        if (node) {
            queue.push(...(node.children ?? []));
        }
    }

    return nodesToDelete;
};

export const countAllDescendants = (mindMap: MindMapData, nodeId: string): number => {
    const node = mindMap.nodes[nodeId];
    if (!node || !node.children || node.children.length === 0) {
        return 0;
    }

    let count = node.children.length;
    for (const childId of node.children) {
        const childNode = mindMap.nodes[childId];
        // Only count the immediate child and its descendants if it's not collapsed itself
        if (childNode && !childNode.isCollapsed) {
             count += countAllDescendants(mindMap, childId);
        } else if (childNode && childNode.isCollapsed) {
            // If the direct child is collapsed, we still need to count it and all its children.
            count += countAllDescendants(mindMap, childId);
        }
    }
    return count;
};

export const findAllAncestorIds = (mindMap: MindMapData, nodeId: string): string[] => {
    const ancestors: string[] = [];
    let currentNode = mindMap.nodes[nodeId];

    while (currentNode && currentNode.parentId) {
        const parent = mindMap.nodes[currentNode.parentId];
        if (parent) {
            ancestors.push(parent.id!);
            currentNode = parent;
        } else {
            // Parent not found, break loop
            break;
        }
    }

    return ancestors;
};
