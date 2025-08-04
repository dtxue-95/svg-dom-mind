import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import type { MindMapNodeData } from '../types';
import { NODE_TYPE_PROPS, PRIORITY_PROPS, MIN_NODE_HEIGHT, MAX_NODE_WIDTH, MIN_NODE_WIDTH } from '../constants';

interface MindMapNodeProps {
    node: MindMapNodeData;
    isSelected: boolean;
    isBeingDragged: boolean;
    onSelect: (nodeId: string) => void;
    onFinishEditing: (nodeId: string, text: string, size: { width: number, height: number }, initialSize: { width: number, height: number }) => void;
    onDragStart: (nodeId: string, event: React.MouseEvent) => void;
    onReadOnlyPanStart: (event: React.MouseEvent) => void;
    onUpdateSize: (nodeId: string, size: { width: number, height: number }, options?: { layout: boolean }) => void;
    onToggleCollapse: (nodeId: string) => void;
    descendantCount: number;
    showAITag: boolean;
    isReadOnly: boolean;
    isDraggable: boolean;
    isSearchMatch: boolean;
    isCurrentSearchMatch: boolean;
    searchQuery: string;
    showNodeType?: boolean;
    showPriority?: boolean;
    onContextMenu: (nodeId: string, event: React.MouseEvent) => void;
}

const MindMapNodeComponent: React.FC<MindMapNodeProps> = ({
    node, isSelected, isBeingDragged, onSelect, onFinishEditing, onDragStart, onUpdateSize, showAITag, isReadOnly, isDraggable, isSearchMatch, isCurrentSearchMatch, searchQuery, showNodeType = true, showPriority = true, onReadOnlyPanStart, onToggleCollapse, descendantCount, onContextMenu
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [text, setText] = useState(node.text ?? '');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const isInitialMount = useRef(true);
    const editingStartState = useRef<{text: string, width: number, height: number} | null>(null);

    useEffect(() => {
        setText(node.text ?? '');
    }, [node.text]);
    
    // Unified layout effect for sizing logic
    useLayoutEffect(() => {
        if (!node.id || !contentRef.current) return;

        const measureNodeSize = (textToMeasure: string, isLiveEdit: boolean) => {
            const content = contentRef.current!;
            const clone = content.cloneNode(true) as HTMLElement;
            
            // If cloning from an editing state, the DOM has a textarea.
            // We must replace it with a measurable span to get the correct dimensions.
            if (isLiveEdit) {
                const textareaInClone = clone.querySelector('textarea');
                if (textareaInClone) {
                    const textDisplay = document.createElement('div');
                    textDisplay.className = 'mind-map-node__text-wrapper';
                    textDisplay.innerHTML = `<span class="mind-map-node__text"></span>`;
                    (textDisplay.firstChild as HTMLElement).textContent = textToMeasure;
                    textareaInClone.replaceWith(textDisplay);
                }
            } else {
                // When not editing, just update the text of the existing span
                const textElement = clone.querySelector('.mind-map-node__text');
                if (textElement) {
                    textElement.textContent = textToMeasure;
                }
            }
            
            const textElementInClone = clone.querySelector('.mind-map-node__text');
            if (!textElementInClone) return { width: node.width ?? MIN_NODE_WIDTH, height: node.height ?? MIN_NODE_HEIGHT };
    
            clone.style.position = 'absolute';
            clone.style.visibility = 'hidden';
            clone.style.left = '-9999px';
            clone.style.top = '-9999px';
            clone.style.height = 'auto';
            clone.style.width = 'auto'; // Let it expand freely first
            (textElementInClone as HTMLElement).style.whiteSpace = 'nowrap';
            
            document.body.appendChild(clone);
            
            // Measure natural width and apply constraints
            const naturalWidth = clone.scrollWidth + 2;
            const finalWidth = Math.min(Math.max(naturalWidth, MIN_NODE_WIDTH), MAX_NODE_WIDTH);
            
            // Apply final width and measure height with wrapping
            clone.style.width = `${finalWidth}px`;
            (textElementInClone as HTMLElement).style.whiteSpace = 'normal';
            const finalHeight = Math.max(MIN_NODE_HEIGHT, clone.scrollHeight);
            
            document.body.removeChild(clone);
            return { width: finalWidth, height: finalHeight };
        };
        
        // On initial mount, measure but don't trigger a full layout.
        if (isInitialMount.current) {
            const { width: newWidth, height: newHeight } = measureNodeSize(node.text ?? '', false);
            if (newWidth !== node.width || newHeight !== node.height) {
                onUpdateSize(node.id, { width: newWidth, height: newHeight }, { layout: false });
            }
            isInitialMount.current = false;
        } else if (isEditing) {
            // During live editing, resize dynamically without a full layout.
            const { width: newWidth, height: newHeight } = measureNodeSize(text, true);
            if (newWidth !== node.width || newHeight !== node.height) {
                onUpdateSize(node.id, { width: newWidth, height: newHeight }, { layout: false });
            }
        }
    }, [node.id, node.text, node.width, node.height, isEditing, text, onUpdateSize]);


    useEffect(() => {
        if (isEditing && textareaRef.current) {
            const textarea = textareaRef.current;
            textarea.focus();
            const textLength = textarea.value.length;
            textarea.selectionStart = textLength;
            textarea.selectionEnd = textLength;
        }
    }, [isEditing]);
    
    // This effect resizes the textarea element itself to show all content.
    const autoResizeTextarea = () => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    };
    useEffect(autoResizeTextarea, [isEditing, text]);

    const handleDoubleClick = () => {
        if (isReadOnly || !node.id) return;
        editingStartState.current = { text: node.text ?? '', width: node.width!, height: node.height! };
        setIsEditing(true);
        onSelect(node.id);
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setText(e.target.value);
    };

    const handleBlur = useCallback(() => {
        if(isEditing && node.id) {
            setIsEditing(false);
            const newText = text.trim() || 'Central Idea';
            // The `node` prop contains the latest dimensions from the live-editing updates.
            // Using these values "bakes in" the size from the editing session.
            const finalSize = { width: node.width!, height: node.height! };
            
            const startState = editingStartState.current;
            if (!startState) return; // Should not happen

            const textChanged = startState.text !== newText;
            const sizeChanged = startState.width !== finalSize.width || startState.height !== finalSize.height;

            if (textChanged || sizeChanged) {
                 onFinishEditing(node.id, newText, finalSize, { width: startState.width, height: startState.height });
            }
        }
    }, [isEditing, node, text, onFinishEditing]);


    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleBlur();
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            setText(node.text ?? ''); // Revert changes
            setIsEditing(false);
        }
    };
    
    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.ai-ribbon-wrapper')) {
          return;
        }
        if (isEditing || !node.id) return;
        
        onSelect(node.id); // Always allow selection
        
        if (isReadOnly) {
            onReadOnlyPanStart(e);
            return;
        }

        if (!isDraggable) return; // But don't start dragging in non-draggable mode
        
        onDragStart(node.id, e);
    };

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (node.id) {
            onContextMenu(node.id, e);
        }
    };

    const handleToggleCollapse = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent node selection, dragging, etc.
        if (node.id) {
            onToggleCollapse(node.id);
        }
    };

    const getHighlightedText = (text: string, query: string): React.ReactNode => {
        if (!query || !text) {
            return text;
        }
        const parts = text.split(new RegExp(`(${query})`, 'gi'));
        return (
            <>
                {parts.map((part, i) =>
                    part.toLowerCase() === query.toLowerCase() ? (
                        <mark key={i} className="search-highlight">
                            {part}
                        </mark>
                    ) : (
                        part
                    )
                )}
            </>
        );
    };


    const typeProps = NODE_TYPE_PROPS[node.nodeType ?? 'GENERAL'];
    const priorityProps = node.priority ? PRIORITY_PROPS[node.priority] : null;
    const hasChildren = node.children && node.children.length > 0;
    // The root node cannot be collapsed
    const canBeCollapsed = hasChildren && node.parentId;


    const nodeClasses = `mind-map-node ${isSelected ? 'mind-map-node--selected' : ''} ${isBeingDragged ? 'mind-map-node--dragging' : ''} ${isSearchMatch ? 'mind-map-node--search-match' : ''} ${isCurrentSearchMatch ? 'mind-map-node--current-search-match' : ''}`;
    
    return (
        <div
            className={nodeClasses}
            style={{ zIndex: isEditing ? 10 : 'auto' }}
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
            onContextMenu={handleContextMenu}
        >
            {node.isGeneration === 'AI' && showAITag && (
                <div className="ai-ribbon-wrapper">
                    <div className="ai-ribbon-main">AI</div>
                </div>
            )}
            <div className="mind-map-node__content" ref={contentRef}>
                {showNodeType && node.nodeType !== 'GENERAL' && (
                    <span 
                        className="node-type-tag" 
                        style={{ 
                            backgroundColor: typeProps.backgroundColor,
                            borderColor: typeProps.borderColor,
                            color: typeProps.color
                        }}
                    >
                        {typeProps.label}
                    </span>
                )}

                {showPriority && priorityProps && node.priority && (
                    <span
                        className="node-priority-tag"
                        style={{
                            backgroundColor: priorityProps.backgroundColor,
                            color: priorityProps.color
                        }}
                    >
                        {node.priority}
                    </span>
                )}

                {isEditing ? (
                    <textarea
                        ref={textareaRef}
                        value={text}
                        onChange={handleTextChange}
                        onBlur={handleBlur}
                        onKeyDown={handleKeyDown}
                        className="mind-map-node__textarea"
                        rows={1}
                    />
                ) : (
                    <div className="mind-map-node__text-wrapper">
                        <span className="mind-map-node__text">
                             {isSearchMatch ? getHighlightedText(node.text ?? '', searchQuery) : (node.text ?? '')}
                        </span>
                    </div>
                )}
            </div>
             {canBeCollapsed && (
                <button
                    className={`node-collapse-toggle ${node.isCollapsed ? 'collapsed' : ''}`}
                    onClick={handleToggleCollapse}
                    title={node.isCollapsed ? '展开' : '收起'}
                >
                   {node.isCollapsed && descendantCount > 0 ? (
                       <>{descendantCount}</>
                   ) : (
                       <div className="node-collapse-toggle-icon" />
                   )}
                </button>
            )}
        </div>
    );
};

export const MindMapNode = React.memo(MindMapNodeComponent);