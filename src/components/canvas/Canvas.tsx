import { useCallback, useMemo, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode } from './MessageNode'
import { MessageInput } from '@/components/chat/MessageInput'
import { TagPicker } from '@/components/tags/TagPicker'
import { CreateTagDialog } from '@/components/tags/CreateTagDialog'
import { useConversationStore } from '@/store/conversation-store'
import { useSettingsStore } from '@/store/settings-store'
import { useAlertDialog } from '@/hooks/useAlertDialog'
import { sendAIMessage, buildChatHistory } from '@/lib/ai'
import { autoLayout } from '@/lib/layout'
import { db } from '@/lib/db'

const nodeTypes = {
  message: MessageNode,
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
    applyTag,
    removeTag,
  } = useConversationStore()

  const { openaiKey, anthropicKey } = useSettingsStore()
  const { fitView } = useReactFlow()
  const { alert, confirm } = useAlertDialog()

  const [branchingNodeId, setBranchingNodeId] = useState<string | null>(null)
  const [tagPickerNodeId, setTagPickerNodeId] = useState<string | null>(null)
  const [createTagDialogOpen, setCreateTagDialogOpen] = useState(false)
  const [pendingTagNodeId, setPendingTagNodeId] = useState<string | null>(null)
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(new Set())

  // Keyboard shortcut: T to open tag picker
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
          return
        }
        if (selectedNodeId) {
          e.preventDefault()
          setTagPickerNodeId(selectedNodeId)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNodeId])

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

  const sendMessageFromNode = useCallback(async (
    content: string,
    parentNodeId: string | null,
    position: { x: number; y: number }
  ) => {
    const apiKey = selectedModel.startsWith('claude')
      ? anthropicKey
      : openaiKey

    if (!apiKey) {
      alert(
        'API Key Required',
        `Please set your ${selectedModel.startsWith('claude') ? 'Anthropic' : 'OpenAI'} API key in settings`
      )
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
      const aiMessage = await addMessage({
        conversationId,
        parentId: userMessage.id,
        role: 'assistant',
        content: response.content,
        model: response.model,
        position: { x: position.x + 500, y: position.y },
      })

      // Apply auto-layout after receiving AI response
      // Reload conversation to get updated messages
      await selectConversation(conversationId)

      // Get updated messages and apply layout
      const updatedMessages = await db.messages
        .where('conversationId')
        .equals(conversationId)
        .toArray()

      const positions = autoLayout(updatedMessages)

      for (const [id, pos] of positions) {
        await db.messages.update(id, { position: pos })
      }

      // Reload again to show new positions
      await selectConversation(conversationId)

      // Smooth zoom to new AI message
      setTimeout(() => {
        fitView({
          nodes: [{ id: aiMessage.id }],
          duration: 800,
          padding: 0.5,
        })
      }, 100)
    } catch (error) {
      console.error('AI Error:', error)
      alert('AI Error', error instanceof Error ? error.message : 'Failed to get AI response')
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
    selectConversation,
    fitView,
  ])

  const handleBranch = useCallback(async (parentNodeId: string, content: string) => {
    setBranchingNodeId(null)
    const position = getChildPosition(parentNodeId)
    await sendMessageFromNode(content, parentNodeId, position)
  }, [getChildPosition, sendMessageFromNode])

  const handleCancelBranch = useCallback(() => {
    setBranchingNodeId(null)
  }, [])

  const handleTagClick = useCallback((nodeId: string) => {
    setTagPickerNodeId(nodeId)
  }, [])

  const handleRemoveTag = useCallback(async (nodeId: string) => {
    const node = messageNodes.find((n) => n.id === nodeId)
    if (!node) return

    const hasChildren = messageNodes.some((n) => n.parentId === nodeId)

    if (hasChildren) {
      confirm(
        'Remove Tag',
        'Remove tag from this node only or including descendants?',
        // onConfirm: Include descendants
        async () => {
          const affectedIds = await removeTag(nodeId, true)
          if (affectedIds.length > 1) {
            setHighlightedNodeIds(new Set(affectedIds))
            setTimeout(() => setHighlightedNodeIds(new Set()), 800)
          }
        },
        'Include descendants',
        'This node only',
        // onCancel: This node only
        async () => {
          await removeTag(nodeId, false)
        }
      )
    } else {
      await removeTag(nodeId)
    }
  }, [messageNodes, removeTag, confirm])

  const handleSelectTag = useCallback(async (tagId: string, applyToDescendants: boolean) => {
    if (!tagPickerNodeId) return
    const affectedIds = await applyTag(tagPickerNodeId, tagId, applyToDescendants)
    setTagPickerNodeId(null)

    // Animate affected nodes
    if (affectedIds.length > 1) {
      setHighlightedNodeIds(new Set(affectedIds))
      setTimeout(() => setHighlightedNodeIds(new Set()), 800)
    }
  }, [tagPickerNodeId, applyTag])

  const handleCreateTag = useCallback(() => {
    setPendingTagNodeId(tagPickerNodeId)
    setTagPickerNodeId(null)
    setCreateTagDialogOpen(true)
  }, [tagPickerNodeId])

  const handleTagCreated = useCallback(async (tagId: string) => {
    if (pendingTagNodeId) {
      await applyTag(pendingTagNodeId, tagId, false)
      setPendingTagNodeId(null)
    }
  }, [pendingTagNodeId, applyTag])

  // Convert message nodes to React Flow nodes
  const flowNodes = useMemo(() => {
    // Find the last user node (most recent by createdAt)
    const lastUserNode = isLoading
      ? messageNodes
          .filter((n) => n.role === 'user')
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
      : null

    return messageNodes.map((node) => ({
      id: node.id,
      type: 'message' as const,
      position: node.position,
      data: {
        role: node.role,
        content: node.content,
        model: node.model,
        tagId: node.tagId,
        isWaitingResponse: isLoading && node.id === lastUserNode?.id,
        isHighlighted: highlightedNodeIds.has(node.id),
        onSelect: node.role === 'assistant'
          ? () => {
              selectNode(node.id)
              setBranchingNodeId(node.id)
            }
          : undefined,
        onBranch: node.role === 'assistant'
          ? (content: string) => handleBranch(node.id, content)
          : undefined,
        onCancelBranch: handleCancelBranch,
        onTagClick: () => handleTagClick(node.id),
        onRemoveTag: () => handleRemoveTag(node.id),
        showBranchInput: node.id === branchingNodeId,
      },
      selected: node.id === selectedNodeId,
    }))
  }, [messageNodes, selectedNodeId, branchingNodeId, isLoading, highlightedNodeIds, selectNode, handleBranch, handleCancelBranch, handleTagClick, handleRemoveTag])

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
    if (!currentConversationId) {
      // No conversation yet, start at root
      await sendMessageFromNode(content, null, { x: 0, y: 0 })
      return
    }

    // Find the most recent assistant node from DB (not store, to avoid timing issues)
    const messages = await db.messages
      .where('conversationId')
      .equals(currentConversationId)
      .toArray()

    const lastAssistant = messages
      .filter((n) => n.role === 'assistant')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]

    const parentId = selectedNodeId || lastAssistant?.id || null

    const position = parentId
      ? getChildPosition(parentId)
      : { x: 0, y: 0 }

    await sendMessageFromNode(content, parentId, position)
  }, [currentConversationId, selectedNodeId, getChildPosition, sendMessageFromNode])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  const handlePaneClick = useCallback(() => {
    // Don't clear selection on pane click (minimap navigation, etc)
  }, [])

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          nodeTypes={nodeTypes}
          fitView
          nodesFocusable={false}
          elementsSelectable={true}
          selectNodesOnDrag={false}
        >
          <Background />
          <Controls />
          <MiniMap
            zoomable
            pannable
            className="!bg-muted"
            nodeClassName="!fill-muted-foreground !stroke-border"
          />
        </ReactFlow>
      </div>

      <MessageInput
        onSend={handleSend}
        disabled={isLoading}
        placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
      />

      {tagPickerNodeId && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setTagPickerNodeId(null)}
          />
          <div className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2">
            <TagPicker
              currentTagId={messageNodes.find((n) => n.id === tagPickerNodeId)?.tagId}
              onSelectTag={handleSelectTag}
              onCreateTag={handleCreateTag}
            />
          </div>
        </>
      )}

      <CreateTagDialog
        open={createTagDialogOpen}
        onOpenChange={setCreateTagDialogOpen}
        onTagCreated={handleTagCreated}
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
