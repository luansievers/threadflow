import { useCallback, useMemo, useEffect } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode } from './MessageNode'
import { MessageInput } from '@/components/chat/MessageInput'
import { useConversationStore } from '@/store/conversation-store'
import { useSettingsStore } from '@/store/settings-store'
import { sendAIMessage, buildChatHistory } from '@/lib/ai'

const nodeTypes = {
  message: MessageNode,
}

export function Canvas() {
  const {
    nodes: messageNodes,
    currentConversationId,
    selectedNodeId,
    selectedModel,
    isLoading,
    addMessage,
    selectNode,
    setLoading,
    createConversation,
  } = useConversationStore()

  const { openaiKey } = useSettingsStore()

  // Handle branch button click on assistant node
  const handleBranch = useCallback((nodeId: string) => {
    // Select the node to branch from
    selectNode(nodeId)
    // Focus on the input (user can type new message)
    const input = document.querySelector('input[placeholder*="Type"]') as HTMLInputElement
    input?.focus()
  }, [selectNode])

  // Convert message nodes to React Flow nodes
  const flowNodes = useMemo(() => {
    return messageNodes.map((node) => ({
      id: node.id,
      type: 'message' as const,
      position: node.position,
      data: {
        role: node.role,
        content: node.content,
        model: node.model,
        onBranch: node.role === 'assistant' ? () => handleBranch(node.id) : undefined,
      },
      selected: node.id === selectedNodeId,
    }))
  }, [messageNodes, selectedNodeId, handleBranch])

  // Build edges from parent relationships
  const flowEdges = useMemo<Edge[]>(() => {
    return messageNodes
      .filter((node) => node.parentId)
      .map((node) => ({
        id: `e-${node.parentId}-${node.id}`,
        source: node.parentId!,
        target: node.id,
      }))
  }, [messageNodes])

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges)

  // Sync flow state with store
  useEffect(() => {
    setNodes(flowNodes)
    setEdges(flowEdges)
  }, [flowNodes, flowEdges, setNodes, setEdges])

  const handleSend = useCallback(async (content: string) => {
    if (!openaiKey) {
      alert('Please set your OpenAI API key in settings')
      return
    }

    let conversationId = currentConversationId
    if (!conversationId) {
      conversationId = await createConversation()
    }

    // Find the last node to get position
    const lastNode = messageNodes[messageNodes.length - 1]
    const newX = lastNode ? lastNode.position.x + 500 : 0
    const newY = lastNode ? lastNode.position.y : 0

    // Add user message
    const userMessage = await addMessage({
      conversationId,
      parentId: selectedNodeId || (lastNode?.id ?? null),
      role: 'user',
      content,
      position: { x: newX, y: newY },
    })

    setLoading(true)

    try {
      // Build chat history and send to AI
      const history = buildChatHistory([...messageNodes, userMessage], userMessage.id)
      const response = await sendAIMessage(history, openaiKey, selectedModel)

      // Add AI response
      await addMessage({
        conversationId,
        parentId: userMessage.id,
        role: 'assistant',
        content: response.content,
        model: response.model,
        position: { x: newX + 500, y: newY },
      })
    } catch (error) {
      console.error('AI Error:', error)
      alert(error instanceof Error ? error.message : 'Failed to get AI response')
    } finally {
      setLoading(false)
    }
  }, [
    openaiKey,
    currentConversationId,
    messageNodes,
    selectedNodeId,
    selectedModel,
    addMessage,
    createConversation,
    setLoading,
  ])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
      <MessageInput
        onSend={handleSend}
        disabled={isLoading}
        placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
      />
    </div>
  )
}
