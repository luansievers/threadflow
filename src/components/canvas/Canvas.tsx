import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode } from './MessageNode'

const nodeTypes = {
  message: MessageNode,
}

const initialNodes = [
  {
    id: '1',
    type: 'message',
    position: { x: 0, y: 0 },
    data: { role: 'user' as const, content: 'Hello, how are you?' },
  },
  {
    id: '2',
    type: 'message',
    position: { x: 500, y: 0 },
    data: { role: 'assistant' as const, content: 'I am doing well, thank you!', model: 'gpt-4o' },
  },
]

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
]

export function Canvas() {
  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
