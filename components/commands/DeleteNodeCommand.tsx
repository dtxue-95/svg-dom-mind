import React, { useCallback } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import { ToolButton } from '../ToolButton';
import type { CanvasAction } from '../../state/canvasReducer';

interface DeleteNodeCommandProps {
    onDeleteNode: (nodeId: string) => void;
    dispatch: React.Dispatch<CanvasAction>;
    selectedNodeId: string | null;
    isRootSelected: boolean;
    isReadOnly: boolean;
}

export const DeleteNodeCommand: React.FC<DeleteNodeCommandProps> = ({ onDeleteNode, dispatch, selectedNodeId, isRootSelected, isReadOnly }) => {
    const handleDelete = useCallback(() => {
        if (selectedNodeId) {
            onDeleteNode(selectedNodeId);
            dispatch({ type: 'SELECT_NODE', payload: { nodeId: null } }); // Deselect after deletion
        }
    }, [onDeleteNode, dispatch, selectedNodeId]);

    const isDisabled = !selectedNodeId || isRootSelected || isReadOnly;

    return (
        <ToolButton onClick={handleDelete} disabled={isDisabled} title="删除节点" label="删除节点">
            <FiTrash2 />
        </ToolButton>
    );
};
