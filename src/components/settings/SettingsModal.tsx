import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings, Download, Upload } from 'lucide-react'
import { useSettingsStore } from '@/store/settings-store'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { exportAllConversations, importConversations, downloadJson } from '@/lib/export'

export function SettingsModal() {
  const { openaiKey, anthropicKey, setOpenAIKey, setAnthropicKey } = useSettingsStore()
  const { loadConversations } = useConversationStore()
  const { theme, setTheme } = useUIStore()
  const [localOpenAI, setLocalOpenAI] = useState(openaiKey)
  const [localAnthropic, setLocalAnthropic] = useState(anthropicKey)
  const [open, setOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalOpenAI(openaiKey)
      setLocalAnthropic(anthropicKey)
    }
    setOpen(newOpen)
  }

  const handleSave = () => {
    setOpenAIKey(localOpenAI)
    setAnthropicKey(localAnthropic)
    setOpen(false)
  }

  const handleExport = async () => {
    try {
      const data = await exportAllConversations()
      downloadJson(data, `threadflow-export-${Date.now()}.json`)
    } catch (error) {
      alert('Failed to export')
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const count = await importConversations(text)
      await loadConversations()
      alert(`Imported ${count} conversation(s)`)
    } catch (error) {
      alert('Failed to import: invalid file')
    }

    e.target.value = ''
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">OpenAI API Key</label>
            <Input
              type="password"
              value={localOpenAI}
              onChange={(e) => setLocalOpenAI(e.target.value)}
              placeholder="sk-..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Anthropic API Key</label>
            <Input
              type="password"
              value={localAnthropic}
              onChange={(e) => setLocalAnthropic(e.target.value)}
              placeholder="sk-ant-..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Theme</label>
            <div className="flex gap-2">
              <Button
                variant={theme === 'light' ? 'default' : 'outline'}
                onClick={() => setTheme('light')}
                className="flex-1"
              >
                Light
              </Button>
              <Button
                variant={theme === 'dark' ? 'default' : 'outline'}
                onClick={() => setTheme('dark')}
                className="flex-1"
              >
                Dark
              </Button>
            </div>
          </div>

          <div className="flex gap-2 border-t pt-4">
            <Button variant="outline" onClick={handleExport} className="flex-1">
              <Download className="mr-2 h-4 w-4" />
              Export All
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1">
              <Upload className="mr-2 h-4 w-4" />
              Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
