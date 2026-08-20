import React from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

/**
 * @fileoverview Komponen TreeVisualizer untuk menampilkan struktur pohon keputusan
 * (decision tree) secara interaktif menggunakan library React Flow (@xyflow/react).
 * @module components/ui/TreeVisualizer
 */

/**
 * @typedef {object} FlowNode
 * @property {string} id           - ID unik node.
 * @property {{ x: number, y: number }} position - Posisi node dalam canvas.
 * @property {object} data         - Data node (label, raw, dll).
 * @property {object} [style]      - Gaya inline CSS untuk node.
 */

/**
 * @typedef {object} FlowEdge
 * @property {string} id           - ID unik edge.
 * @property {string} source       - ID node asal.
 * @property {string} target       - ID node tujuan.
 * @property {string} [label]      - Label teks yang ditampilkan pada edge.
 * @property {object} [style]      - Gaya inline CSS untuk edge.
 */

/**
 * Komponen visualisasi pohon keputusan (decision tree) berbasis React Flow.
 *
 * Menampilkan node dan edge secara interaktif dengan:
 * - MiniMap untuk navigasi overview
 * - Controls (zoom in/out, fit view)
 * - Background dots pattern
 * - Sinkronisasi state internal saat `initialNodes` atau `initialEdges` berubah
 * - Draggable nodes
 *
 * @component
 * @param {object}      props                   - Props komponen.
 * @param {FlowNode[]}  props.initialNodes       - Array node awal untuk ditampilkan di canvas.
 * @param {FlowEdge[]}  props.initialEdges       - Array edge awal yang menghubungkan antar node.
 * @param {Function}    [props.onNodeClick]      - Callback saat sebuah node diklik.
 *   Menerima argumen `(event: MouseEvent, node: FlowNode)`.
 * @returns {JSX.Element} Kontainer React Flow dengan visualisasi pohon interaktif.
 *
 * @example
 * <TreeVisualizer
 *   initialNodes={treeData.nodes}
 *   initialEdges={treeData.edges}
 *   onNodeClick={(event, node) => setSelectedNode(node.data.raw)}
 * />
 */
const TreeVisualizer = ({ initialNodes, initialEdges, onNodeClick }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update internal state when props change
  React.useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  return (
    <div style={{ width: '100%', height: '100%' }} className="border border-slate-200 rounded-md overflow-hidden bg-slate-50 relative z-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        nodesDraggable={true}
      >
        <Controls />
        <MiniMap zoomable pannable />
        <Background variant="dots" gap={12} size={1} />
      </ReactFlow>
    </div>
  );
};

export default TreeVisualizer;
