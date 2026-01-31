import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AIModel } from '@/types'

interface SettingsState {
  openaiKey: string
  anthropicKey: string
  defaultModel: AIModel

  setOpenAIKey: (key: string) => void
  setAnthropicKey: (key: string) => void
  setDefaultModel: (model: AIModel) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      openaiKey: '',
      anthropicKey: '',
      defaultModel: 'gpt-4o',

      setOpenAIKey: (key) => set({ openaiKey: key }),
      setAnthropicKey: (key) => set({ anthropicKey: key }),
      setDefaultModel: (model) => set({ defaultModel: model }),
    }),
    {
      name: 'threadflow-settings',
    }
  )
)
