import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings } from 'lucide-react'
import { useSettingsStore } from '@/store/settings-store'

export function SettingsModal() {
  const { openaiKey, anthropicKey, setOpenAIKey, setAnthropicKey } = useSettingsStore()
  const [localOpenAI, setLocalOpenAI] = useState(openaiKey)
  const [localAnthropic, setLocalAnthropic] = useState(anthropicKey)
  const [open, setOpen] = useState(false)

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
          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
