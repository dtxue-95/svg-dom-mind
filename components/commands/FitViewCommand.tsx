import React, { useCallback } from 'react';
import { FiBox } from 'react-icons/fi';
import type { CanvasAction } from '../../state/canvasReducer';
import type { MindMapData, MindMapNodeData } from '../../types';
import * as viewCommands from './viewCommands';

interface FitViewCommandProps {
    dispatch: React.Dispatch<CanvasAction>;
    canvasRef: React.RefObject<HTMLDivElement>;
    mindMapData: MindMapData;
    visibleNodeIds: Set<string>;
}

export const FitViewCommand: React.FC<FitViewCommandProps> = ({ dispatch, canvasRef, mindMapData, visibleNodeIds }) => {
    const handleFitView = useCallback(() => {
        if (!canvasRef.current) return;

        // Filter nodes based on visibility
        const visibleNodes: Record<string, MindMapNodeData> = {};
        visibleNodeIds.forEach(id => {
            if (mindMapData.nodes[id]) {
                visibleNodes[id] = mindMapData.nodes[id];
            }
        });

        const newTransform = viewCommands.fitView(
            visibleNodes,
            canvasRef.current.getBoundingClientRect()
        );
        dispatch({ type: 'SET_TRANSFORM', payload: newTransform });
    }, [dispatch, canvasRef, mindMapData.nodes, visibleNodeIds]);

    return (
        <button onClick={handleFitView} className="bottom-toolbar__button" title="Fit View">
            <FiBox />
        </button>
    );
};