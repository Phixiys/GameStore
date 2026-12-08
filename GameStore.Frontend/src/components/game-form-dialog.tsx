import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'

import { DatePicker } from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api, type GameInput, type Genre } from '@/lib/api'
import { parseIsoDate } from '@/lib/dates'

interface FormValues {
  name: string
  genreId: string
  price: string
  releaseDate: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

const EMPTY_FORM: FormValues = { name: '', genreId: '', price: '', releaseDate: '' }

/** Client-side checks that mirror the API's data annotations on CreateGameDto / UpdateGameDto. */
function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Name is required.'
  else if (name.length > 50) errors.name = 'Name must be 50 characters or fewer.'

  if (!values.genreId) errors.genreId = 'Pick a genre.'

  const price = Number(values.price)
  if (values.price.trim() === '' || Number.isNaN(price)) errors.price = 'Price is required.'
  else if (price < 1 || price > 100) errors.price = 'Price must be between 1 and 100.'

  if (!parseIsoDate(values.releaseDate)) errors.releaseDate = 'Release date is required.'
  return errors
}

interface GameFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The game to edit, or `null` to create a new one. */
  gameId: number | null
  genres: Genre[]
  onSaved: () => void
}

export function GameFormDialog({ open, onOpenChange, gameId, genres, onSaved }: GameFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{gameId === null ? 'Add game' : 'Edit game'}</DialogTitle>
          <DialogDescription>
            {gameId === null
              ? 'Add a new title to the store catalog.'
              : 'Update the details of this title.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so the form state resets whenever a different game is opened. */}
        {open && (
          <GameForm
            key={gameId ?? 'new'}
            gameId={gameId}
            genres={genres}
            onSaved={() => {
              onOpenChange(false)
              onSaved()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface GameFormProps {
  gameId: number | null
  genres: Genre[]
  onSaved: () => void
}

function GameForm({ gameId, genres, onSaved }: GameFormProps) {
  const isEdit = gameId !== null
  const [values, setValues] = useState<FormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loaded, setLoaded] = useState(!isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (gameId === null) return
    let cancelled = false
    api
      .getGame(gameId)
      .then((game) => {
        if (cancelled) return
        setValues({
          name: game.name,
          genreId: String(game.genreId),
          price: String(game.price),
          releaseDate: game.releaseDate,
        })
        setLoaded(true)
      })
      .catch((error: Error) => {
        if (!cancelled) setLoadError(error.message)
      })
    return () => {
      cancelled = true
    }
  }, [gameId])

  function update<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload: GameInput = {
      name: values.name.trim(),
      genreId: Number(values.genreId),
      price: Number(values.price),
      releaseDate: values.releaseDate,
    }

    setSaving(true)
    try {
      if (isEdit) {
        await api.updateGame(gameId, payload)
        toast.success(`Saved “${payload.name}”.`)
      } else {
        await api.createGame(payload)
        toast.success(`Added “${payload.name}” to the catalog.`)
      }
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  if (loadError) {
    return <p className="text-sm text-destructive">{loadError}</p>
  }

  if (!loaded) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <Field id="name" label="Name" error={errors.name}>
        <Input
          id="name"
          autoFocus
          maxLength={50}
          placeholder="e.g. Street Fighter II"
          value={values.name}
          aria-invalid={!!errors.name || undefined}
          onChange={(e) => update('name', e.target.value)}
        />
      </Field>

      <Field id="genre" label="Genre" error={errors.genreId}>
        <Select value={values.genreId} onValueChange={(value) => update('genreId', value)}>
          <SelectTrigger id="genre" className="w-full" aria-invalid={!!errors.genreId || undefined}>
            <SelectValue placeholder="Select a genre" />
          </SelectTrigger>
          <SelectContent>
            {genres.map((genre) => (
              <SelectItem key={genre.id} value={String(genre.id)}>
                {genre.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="price" label="Price (USD)" error={errors.price}>
          <Input
            id="price"
            type="number"
            inputMode="decimal"
            min={1}
            max={100}
            step="0.01"
            placeholder="19.99"
            value={values.price}
            aria-invalid={!!errors.price || undefined}
            onChange={(e) => update('price', e.target.value)}
          />
        </Field>

        <Field id="releaseDate" label="Release date" error={errors.releaseDate}>
          <DatePicker
            id="releaseDate"
            value={values.releaseDate}
            invalid={!!errors.releaseDate}
            onChange={(value) => update('releaseDate', value)}
          />
        </Field>
      </div>

      <DialogFooter className="mt-2">
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2Icon className="animate-spin" />}
          {isEdit ? 'Save changes' : 'Add game'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
