import { useCallback, useMemo, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode } from './MessageNode'
import { MessageInput } from '@/components/chat/MessageInput'
import { InlineInput } from './InlineInput'
import { useConversationStore } from '@/store/conversation-store'
import { useSettingsStore } from '@/store/settings-store'
import { sendAIMessage, buildChatHistory } from '@/lib/ai'
import { autoLayout } from '@/lib/layout'
import { db } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Network } from 'lucide-react'

const nodeTypes = {
  message: MessageNode,
}

interface BranchState {
  nodeId: string
  position: { x: number; y: number }
}

function CanvasInner() {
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
    selectConversation,
  } = useConversationStore()

  const { openaiKey, anthropicKey } = useSettingsStore()
  const [branchState, setBranchState] = useState<BranchState | null>(null)
  const [isLayouting, setIsLayouting] = useState(false)

  // Calculate next position for a child node
  const getChildPosition = useCallback((parentId: string) => {
    const parent = messageNodes.find((n) => n.id === parentId)
    if (!parent) return { x: 0, y: 0 }

    // Count existing children to offset Y
    const siblings = messageNodes.filter((n) => n.parentId === parentId)
    const yOffset = siblings.length * 150

    return {
      x: parent.position.x + 500,
      y: parent.position.y + yOffset,
    }
  }, [messageNodes])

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
        onBranch: node.role === 'assistant'
          ? () => {
              const pos = getChildPosition(node.id)
              setBranchState({ nodeId: node.id, position: pos })
            }
          : undefined,
      },
      selected: node.id === selectedNodeId,
    }))
  }, [messageNodes, selectedNodeId, getChildPosition])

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

  const sendMessageFromNode = useCallback(async (
    content: string,
    parentNodeId: string | null,
    position: { x: number; y: number }
  ) => {
    const apiKey = selectedModel.startsWith('claude')
      ? anthropicKey
      : openaiKey

    if (!apiKey) {
      alert(`Please set your ${selectedModel.startsWith('claude') ? 'Anthropic' : 'OpenAI'} API key in settings`)
      return
    }

    let conversationId = currentConversationId
    if (!conversationId) {
      conversationId = await createConversation()
    }

    // Add user message
    const userMessage = await addMessage({
      conversationId,
      parentId: parentNodeId,
      role: 'user',
      content,
      position,
    })

    setLoading(true)

    try {
      // Build chat history and send to AI
      const history = buildChatHistory([...messageNodes, userMessage], userMessage.id)
      const response = await sendAIMessage(history, apiKey, selectedModel)

      // Add AI response
      await addMessage({
        conversationId,
        parentId: userMessage.id,
        role: 'assistant',
        content: response.content,
        model: response.model,
        position: { x: position.x + 500, y: position.y },
      })
    } catch (error) {
      console.error('AI Error:', error)
      alert(error instanceof Error ? error.message : 'Failed to get AI response')
    } finally {
      setLoading(false)
    }
  }, [
    openaiKey,
    anthropicKey,
    currentConversationId,
    messageNodes,
    selectedModel,
    addMessage,
    createConversation,
    setLoading,
  ])

  const handleSend = useCallback(async (content: string) => {
    // Find the last assistant node or use selected node
    const lastAssistant = [...messageNodes]
      .reverse()
      .find((n) => n.role === 'assistant')

    const parentId = selectedNodeId || lastAssistant?.id || null
    const position = parentId
      ? getChildPosition(parentId)
      : { x: 0, y: 0 }

    await sendMessageFromNode(content, parentId, position)
  }, [messageNodes, selectedNodeId, getChildPosition, sendMessageFromNode])

  const handleBranchSubmit = useCallback(async (content: string) => {
    if (!branchState) return
    await sendMessageFromNode(content, branchState.nodeId, branchState.position)
    setBranchState(null)
  }, [branchState, sendMessageFromNode])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  const handleAutoLayout = useCallback(async () => {
    if (!currentConversationId || messageNodes.length === 0) return

    setIsLayouting(true)
    try {
      const positions = autoLayout(messageNodes)

      // Update positions in database
      for (const [id, pos] of positions) {
        await db.messages.update(id, { position: pos })
      }

      // Reload to refresh view
      await selectConversation(currentConversationId)
    } catch (error) {
      console.error('Auto-layout error:', error)
      alert('Failed to apply auto-layout')
    } finally {
      setIsLayouting(false)
    }
  }, [messageNodes, currentConversationId, selectConversation])

  return (
    <div className="relative flex h-full flex-col">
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
          <Panel position="top-right" className="m-2">
            <Button
              onClick={handleAutoLayout}
              disabled={isLayouting || messageNodes.length === 0}
              variant="secondary"
              size="sm"
              className="shadow-lg"
            >
              <Network className="mr-2 h-4 w-4" />
              Auto-Layout
            </Button>
          </Panel>
        </ReactFlow>
      </div>

      {branchState && (
        <InlineInput
          position={branchState.position}
          onSubmit={handleBranchSubmit}
          onCancel={() => setBranchState(null)}
        />
      )}

      <MessageInput
        onSend={handleSend}
        disabled={isLoading}
        placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
      />
    </div>
  )
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
