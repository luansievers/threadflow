import type { MessageNode } from '@/types'

const NODE_WIDTH = 400
const NODE_HEIGHT = 150
const HORIZONTAL_GAP = 150
const VERTICAL_GAP = 50

interface LayoutNode extends MessageNode {
  children: LayoutNode[]
  depth: number
  index: number
}

export function autoLayout(nodes: MessageNode[]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()

  if (nodes.length === 0) return positions

  // Sort nodes by createdAt to ensure parents are processed before children
  const sortedNodes = [...nodes].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  // Build tree structure
  const nodeMap = new Map<string, LayoutNode>()
  const roots: LayoutNode[] = []

  for (const node of sortedNodes) {
    nodeMap.set(node.id, { ...node, children: [], depth: 0, index: 0 })
  }

  for (const node of sortedNodes) {
    const layoutNode = nodeMap.get(node.id)!
    if (node.parentId) {
      const parent = nodeMap.get(node.parentId)
      if (parent) {
        layoutNode.depth = parent.depth + 1
        parent.children.push(layoutNode)
      } else {
        // Orphan node - treat as root
        console.warn('Orphan node detected:', node.id, 'parentId:', node.parentId)
        roots.push(layoutNode)
      }
    } else {
      roots.push(layoutNode)
    }
  }

  // Calculate positions using DFS (pyramid layout)
  let currentY = 0

  function layoutSubtree(node: LayoutNode): number {
    // Position current node
    const pos = {
      x: node.depth * (NODE_WIDTH + HORIZONTAL_GAP),
      y: currentY,
    }
    positions.set(node.id, pos)

    const nodeY = currentY
    currentY += NODE_HEIGHT + VERTICAL_GAP

    // Layout children (they will automatically go right and down)
    for (const child of node.children) {
      layoutSubtree(child)
    }

    return nodeY
  }

  for (const root of roots) {
    layoutSubtree(root)
  }

  return positions
}
