import React, { useCallback } from 'react';
import { FaSitemap } from 'react-icons/fa';
import { ToolButton } from '../ToolButton';
import type { MindMapNodeData } from '../../types';

interface AddChildNodeCommandProps {
    onAddChildNode: (parentId: string) => void;
    selectedNodeId: string | null;
    isReadOnly: boolean;
    strictMode: boolean;
    selectedNode: MindMapNodeData | null;
}

export const AddChildNodeCommand: React.FC<AddChildNodeCommandProps> = ({ onAddChildNode, selectedNodeId, isReadOnly, strictMode, selectedNode }) => {
    const handleAdd = useCallback(() => {
        if (selectedNodeId) {
            onAddChildNode(selectedNodeId);
        }
    }, [onAddChildNode, selectedNodeId]);

    let strictModeDisabled = false;
    if (strictMode && selectedNode) {
        const type = selectedNode.nodeType;
        // In strict mode, these types cannot have children.
        if (type === 'EXPECTED_RESULT' || type === 'PRECONDITION') {
            strictModeDisabled = true;
        }
        // A STEP node can only have one child in strict mode.
        if (type === 'STEP') {
            if (selectedNode.children && selectedNode.children.length > 0) {
                strictModeDisabled = true;
            }
        }
    }

    const isDisabled = !selectedNodeId || isReadOnly || strictModeDisabled;

    return (
        <ToolButton onClick={handleAdd} disabled={isDisabled} title="添加子节点" label="添加子节点">
            <FaSitemap />
        </ToolButton>
    );
};