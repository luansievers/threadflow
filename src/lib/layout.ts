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

  // Build tree structure
  const nodeMap = new Map<string, LayoutNode>()
  const roots: LayoutNode[] = []

  for (const node of nodes) {
    nodeMap.set(node.id, { ...node, children: [], depth: 0, index: 0 })
  }

  for (const node of nodes) {
    const layoutNode = nodeMap.get(node.id)!
    if (node.parentId) {
      const parent = nodeMap.get(node.parentId)
      if (parent) {
        layoutNode.depth = parent.depth + 1
        parent.children.push(layoutNode)
      }
    } else {
      roots.push(layoutNode)
    }
  }

  // Calculate positions using DFS
  let currentY = 0

  function layoutSubtree(node: LayoutNode): number {
    const startY = currentY

    if (node.children.length === 0) {
      positions.set(node.id, {
        x: node.depth * (NODE_WIDTH + HORIZONTAL_GAP),
        y: currentY,
      })
      currentY += NODE_HEIGHT + VERTICAL_GAP
      return startY
    }

    let minChildY = Infinity
    let maxChildY = -Infinity

    for (const child of node.children) {
      const childY = layoutSubtree(child)
      minChildY = Math.min(minChildY, childY)
      maxChildY = Math.max(maxChildY, childY)
    }

    // Center parent between children
    const centerY = (minChildY + maxChildY) / 2

    positions.set(node.id, {
      x: node.depth * (NODE_WIDTH + HORIZONTAL_GAP),
      y: centerY,
    })

    return centerY
  }

  for (const root of roots) {
    layoutSubtree(root)
  }

  return positions
}
