
import React, { useCallback } from 'react';
import { FiCrosshair } from 'react-icons/fi';
import type { CanvasAction } from '../../state/canvasReducer';
import type { MindMapData } from '../../types';
import * as viewCommands from './viewCommands';

interface CenterViewCommandProps {
    dispatch: React.Dispatch<CanvasAction>;
    canvasRef: React.RefObject<HTMLDivElement>;
    mindMapData: MindMapData;
    selectedNodeId: string | null;
    currentScale: number;
}

export const CenterViewCommand: React.FC<CenterViewCommandProps> = ({ dispatch, canvasRef, mindMapData, selectedNodeId, currentScale }) => {
    const handleCenterView = useCallback(() => {
        if (!canvasRef.current) return;
        
        const nodeIdToCenter = selectedNodeId || mindMapData.rootId;

        const newTransform = viewCommands.centerView(
            mindMapData.nodes,
            nodeIdToCenter,
            canvasRef.current.getBoundingClientRect(),
            currentScale
        );
        dispatch({ type: 'SET_TRANSFORM', payload: newTransform });
    }, [dispatch, canvasRef, mindMapData.nodes, mindMapData.rootId, selectedNodeId, currentScale]);
    
    return (
        <button onClick={handleCenterView} className="bottom-toolbar__button" title="Center View">
            <FiCrosshair />
        </button>
    );
};