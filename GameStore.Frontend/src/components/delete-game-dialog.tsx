import { useState } from 'react'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'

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
import { api, type GameSummary } from '@/lib/api'

interface DeleteGameDialogProps {
  /** The game pending deletion; the dialog is open while this is set. */
  game: GameSummary | null
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

export function DeleteGameDialog({ game, onOpenChange, onDeleted }: DeleteGameDialogProps) {
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!game) return
    setDeleting(true)
    try {
      await api.deleteGame(game.id)
      toast.success(`Deleted “${game.name}”.`)
      onOpenChange(false)
      onDeleted()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the game.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AlertDialog open={game !== null} onOpenChange={(open) => !deleting && onOpenChange(open)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {game ? `“${game.name}”` : 'game'}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the game from the catalog permanently. This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            onClick={(event) => {
              // Keep the dialog open until the request finishes.
              event.preventDefault()
              void handleDelete()
            }}
          >
            {deleting && <Loader2Icon className="animate-spin" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
