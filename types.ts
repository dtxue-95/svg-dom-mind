


export type NodeType = 'DEMAND' | 'MODULE' | 'TEST_POINT' | 'USE_CASE' | 'STEP' | 'PRECONDITION' | 'EXPECTED_RESULT' | 'GENERAL';
export type NodePriority = 'P0' | 'P1' | 'P2' | 'P3' | null;

export interface MindMapNodeData {
  id?: string;
  text?: string;
  position?: { x: number; y: number };
  parentId?: string | null;
  children?: string[];
  width?: number;
  height?: number;
  nodeType?: NodeType;
  priority?: NodePriority;
  isGeneration?: 'AI' | '人工';
  isCollapsed?: boolean;
}

export interface MindMapData {
  nodes: Record<string, MindMapNodeData>;
  rootId: string;
}

export interface CanvasTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

// Define the shape of the raw hierarchical node for initial data
export interface RawNode {
    id?: string;
    text?: string;
    nodeType?: string;
    priority?: number;
    children?: RawNode[];
    isGeneration?: 'AI' | '人工';
    priorityEditableNodeTypes?: NodeType[];
}

// Mappings from the raw data format to the application's internal format.
export const nodeTypeMapping: Record<string, NodeType> = {
    rootNode: 'DEMAND',
    moduleNode: 'MODULE',
    testPointNode: 'TEST_POINT',
    caseNode: 'USE_CASE',
    preconditionNode: 'PRECONDITION',
    stepNode: 'STEP',
    resultNode: 'EXPECTED_RESULT',
};

export const priorityMapping: Record<number, NodePriority> = {
    0: 'P0',
    1: 'P1',
    2: 'P2',
    3: 'P3',
};

// Reverse mappings to convert internal format back to raw format for callbacks
export const reverseNodeTypeMapping: Record<string, string> = Object.fromEntries(
    Object.entries(nodeTypeMapping).map(([key, value]) => [value, key])
);
reverseNodeTypeMapping['GENERAL'] = 'generalNode'; // Handle the internal-only type

export const reversePriorityMapping: Record<string, number> = Object.fromEntries(
    Object.entries(priorityMapping).map(([key, value]) => [value, Number(key)])
);


export type CommandId =
  // Top Toolbar
  | 'undo'
  | 'redo'
  | 'separator'
  | 'addSibling'
  | 'addChild'
  | 'delete'
  | 'closeTop'
  // Bottom Toolbar
  | 'zoomOut'
  | 'zoomIn'
  | 'zoomDisplay'
  | 'toggleReadOnly'
  | 'fitView'
  | 'centerView'
  | 'layout'
  | 'fullscreen'
  | 'search'
  | 'closeBottom';

// New types for data change callback
export enum OperationType {
  ADD_NODE = 'ADD_NODE',
  DELETE_NODE = 'DELETE_NODE',
  UPDATE_NODE_TEXT = 'UPDATE_NODE_TEXT',
  UPDATE_NODE_TYPE = 'UPDATE_NODE_TYPE',
  UPDATE_NODE_PRIORITY = 'UPDATE_NODE_PRIORITY',
  MOVE_NODE = 'MOVE_NODE',
  TOGGLE_NODE_COLLAPSE = 'TOGGLE_NODE_COLLAPSE',
  LAYOUT = 'LAYOUT',
  UNDO = 'UNDO',
  REDO = 'REDO',
  LOAD_DATA = 'LOAD_DATA',
  SELECT_NODE = 'SELECT_NODE',
}

// New types for the data sent in the callback, using raw keys
export interface RawCallbackNodeData {
  id?: string;
  text?: string;
  position?: { x: number; y: number };
  parentId?: string | null;
  children?: string[];
  width?: number;
  height?: number;
  nodeType?: string;
  priority?: number | null;
  isGeneration?: 'AI' | '人工';
  isCollapsed?: boolean;
}

export interface RawCallbackMindMapData {
  nodes: Record<string, RawCallbackNodeData>;
  rootId: string;
}

export interface DataChangeInfo {
  operationType: OperationType;
  timestamp: number;
  description: string;
  // Flat data representation
  previousData: RawCallbackMindMapData;
  currentData: RawCallbackMindMapData;
  // Hierarchical data representation
  previousRawData: RawNode;
  currentRawData: RawNode;
  
  affectedNodeIds?: string[];

  // These now represent sub-trees in the hierarchical format
  addedNodes?: RawNode[];
  deletedNodes?: RawNode[];
  updatedNodes?: RawNode[];
  
  // Context nodes, also in hierarchical format
  currentNode?: RawNode; // The full subtree of the node being acted upon
  parentNode?: RawNode; // Just the parent node itself (no recursive children)
  
  idChain?: string[];
  idChainNodes?: RawNode[]; // Chain from root, each as a single node
  
  parentIdChain?: string[];
  parentIdChainNodes?: RawNode[]; // Chain for the parent, each as a single node
}

export type DataChangeCallback = (changeInfo: DataChangeInfo) => void;