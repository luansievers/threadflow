import { create } from 'zustand'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface AlertConfig {
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void
  onCancel?: () => void
}

interface AlertState {
  isOpen: boolean
  config: AlertConfig | null
  alert: (title: string, description: string) => void
  confirm: (
    title: string,
    description: string,
    onConfirm: () => void,
    confirmText?: string,
    cancelText?: string,
    onCancel?: () => void
  ) => void
  close: () => void
}

export const useAlertDialogStore = create<AlertState>((set) => ({
  isOpen: false,
  config: null,

  alert: (title, description) => {
    set({
      isOpen: true,
      config: {
        title,
        description,
        confirmText: 'OK',
        onConfirm: () => set({ isOpen: false }),
      },
    })
  },

  confirm: (title, description, onConfirm, confirmText = 'Confirm', cancelText = 'Cancel', onCancel) => {
    set({
      isOpen: true,
      config: {
        title,
        description,
        confirmText,
        cancelText,
        onConfirm: () => {
          onConfirm()
          set({ isOpen: false })
        },
        onCancel: onCancel
          ? () => {
              onCancel()
              set({ isOpen: false })
            }
          : () => set({ isOpen: false }),
      },
    })
  },

  close: () => set({ isOpen: false }),
}))

export function AlertDialogProvider() {
  const { isOpen, config, close } = useAlertDialogStore()

  if (!config) return null

  const showCancel = !!config.cancelText

  return (
    <AlertDialog open={isOpen} onOpenChange={close}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{config.title}</AlertDialogTitle>
          <AlertDialogDescription>{config.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {showCancel && (
            <AlertDialogCancel onClick={config.onCancel}>
              {config.cancelText}
            </AlertDialogCancel>
          )}
          <AlertDialogAction onClick={config.onConfirm}>
            {config.confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function useAlertDialog() {
  const { alert, confirm } = useAlertDialogStore()
  return { alert, confirm }
}
