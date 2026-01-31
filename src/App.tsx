import { Canvas } from '@/components/canvas/Canvas'
import { SettingsModal } from '@/components/settings/SettingsModal'

function App() {
  return (
    <div className="h-screen w-screen bg-background">
      <div className="absolute right-4 top-4 z-50">
        <SettingsModal />
      </div>
      <Canvas />
    </div>
  )
}

export default App
