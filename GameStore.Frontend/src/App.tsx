import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  Gamepad2Icon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  ServerCrashIcon,
  Trash2Icon,
} from 'lucide-react'
import { toast } from 'sonner'

import { DeleteGameDialog } from '@/components/delete-game-dialog'
import { GameFormDialog } from '@/components/game-form-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api, type GameSummary, type Genre } from '@/lib/api'
import { parseIsoDate } from '@/lib/dates'
import { cn } from '@/lib/utils'

type SortKey = 'name' | 'genre' | 'price' | 'releaseDate'
type SortDirection = 'asc' | 'desc'

const ALL_GENRES = 'all'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function formatReleaseDate(value: string) {
  const date = parseIsoDate(value)
  return date ? format(date, 'MMM d, yyyy') : value
}

function compareGames(a: GameSummary, b: GameSummary, key: SortKey) {
  if (key === 'price') return a.price - b.price
  // ISO dates sort correctly as strings.
  return a[key].localeCompare(b[key], undefined, { sensitivity: 'base' })
}

export default function App() {
  const [games, setGames] = useState<GameSummary[] | null>(null)
  const [genres, setGenres] = useState<Genre[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  const [search, setSearch] = useState('')
  const [genreFilter, setGenreFilter] = useState(ALL_GENRES)
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: 'name',
    direction: 'asc',
  })

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<GameSummary | null>(null)

  useEffect(() => {
    let cancelled = false

    api
      .getGames()
      .then((data) => {
        if (cancelled) return
        setGames(data)
        setLoadError(null)
      })
      .catch((error: Error) => {
        if (!cancelled) setLoadError(error.message)
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false)
      })

    // Genres are only needed by the filter and the form, so a failure here
    // shouldn't block the catalog from rendering.
    api
      .getGenres()
      .then((data) => {
        if (!cancelled) setGenres(data)
      })
      .catch((error: Error) => {
        if (!cancelled) toast.error(`Couldn’t load genres: ${error.message}`)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function reload() {
    setRefreshing(true)
    setReloadKey((key) => key + 1)
  }

  function openCreate() {
    setEditingId(null)
    setFormOpen(true)
  }

  function openEdit(id: number) {
    setEditingId(id)
    setFormOpen(true)
  }

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    )
  }

  const visibleGames = useMemo(() => {
    if (!games) return []
    const query = search.trim().toLowerCase()
    const filtered = games.filter(
      (game) =>
        (genreFilter === ALL_GENRES || game.genre === genreFilter) &&
        (!query || game.name.toLowerCase().includes(query)),
    )
    const factor = sort.direction === 'asc' ? 1 : -1
    return filtered.sort((a, b) => compareGames(a, b, sort.key) * factor)
  }, [games, search, genreFilter, sort])

  const stats = useMemo(() => {
    if (!games || games.length === 0) return null
    const total = games.reduce((sum, game) => sum + game.price, 0)
    const newest = games.reduce((latest, game) =>
      game.releaseDate > latest.releaseDate ? game : latest,
    )
    return {
      count: games.length,
      genres: new Set(games.map((game) => game.genre)).size,
      averagePrice: total / games.length,
      newest,
    }
  }, [games])

  const isFiltering = search.trim() !== '' || genreFilter !== ALL_GENRES

  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Gamepad2Icon className="size-5" />
          </div>
          <div className="leading-tight">
            <p className="font-semibold">GameStore</p>
            <p className="text-xs text-muted-foreground">Catalog admin</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            onClick={reload}
            disabled={refreshing}
            aria-label="Refresh"
          >
            <RefreshCwIcon className={cn(refreshing && 'animate-spin')} />
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Games</h1>
            <p className="text-sm text-muted-foreground">
              Browse, add, edit and remove titles in the store.
            </p>
          </div>
          <Button onClick={openCreate} disabled={loadError !== null && games === null}>
            <PlusIcon />
            Add game
          </Button>
        </div>

        <StatsRow stats={stats} loading={games === null && loadError === null} />

        <Card>
          <CardHeader className="gap-4 sm:flex sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1">
              <CardTitle>Catalog</CardTitle>
              <CardDescription>
                {games === null
                  ? 'Loading games…'
                  : isFiltering
                    ? `Showing ${visibleGames.length} of ${games.length} games`
                    : `${games.length} ${games.length === 1 ? 'game' : 'games'}`}
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by name…"
                  aria-label="Search games by name"
                  className="pl-8 sm:w-64"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={genreFilter} onValueChange={setGenreFilter}>
                <SelectTrigger className="sm:w-40" aria-label="Filter by genre">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_GENRES}>All genres</SelectItem>
                  {genres.map((genre) => (
                    <SelectItem key={genre.id} value={genre.name}>
                      {genre.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent>
            {loadError !== null && games === null ? (
              <ErrorState message={loadError} onRetry={reload} retrying={refreshing} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableHead label="Name" sortKey="name" sort={sort} onSort={toggleSort} />
                    <SortableHead label="Genre" sortKey="genre" sort={sort} onSort={toggleSort} />
                    <SortableHead
                      label="Price"
                      sortKey="price"
                      sort={sort}
                      onSort={toggleSort}
                      align="right"
                    />
                    <SortableHead
                      label="Release date"
                      sortKey="releaseDate"
                      sort={sort}
                      onSort={toggleSort}
                    />
                    <TableHead className="w-24 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {games === null ? (
                    Array.from({ length: 5 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="ml-auto h-4 w-14" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell />
                      </TableRow>
                    ))
                  ) : visibleGames.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="h-40 text-center">
                        <EmptyState filtering={isFiltering} onAdd={openCreate} />
                      </TableCell>
                    </TableRow>
                  ) : (
                    visibleGames.map((game) => (
                      <TableRow key={game.id}>
                        <TableCell className="font-medium">{game.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{game.genre}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {currency.format(game.price)}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatReleaseDate(game.releaseDate)}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${game.name}`}
                              onClick={() => openEdit(game.id)}
                            >
                              <PencilIcon />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete ${game.name}`}
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => setPendingDelete(game)}
                            >
                              <Trash2Icon />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>

      <GameFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        gameId={editingId}
        genres={genres}
        onSaved={reload}
      />
      <DeleteGameDialog
        game={pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        onDeleted={reload}
      />
    </div>
  )
}

interface Stats {
  count: number
  genres: number
  averagePrice: number
  newest: GameSummary
}

function StatsRow({ stats, loading }: { stats: Stats | null; loading: boolean }) {
  const items = [
    { label: 'Games in catalog', value: stats ? String(stats.count) : '0' },
    { label: 'Genres represented', value: stats ? String(stats.genres) : '0' },
    { label: 'Average price', value: stats ? currency.format(stats.averagePrice) : '—' },
    {
      label: 'Newest release',
      value: stats ? stats.newest.name : '—',
      hint: stats ? formatReleaseDate(stats.newest.releaseDate) : undefined,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} size="sm">
          <CardHeader>
            <CardDescription>{item.label}</CardDescription>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="truncate text-2xl font-semibold tracking-tight tabular-nums" title={item.value}>
                {item.value}
              </p>
            )}
            {item.hint && !loading && (
              <p className="text-xs text-muted-foreground">{item.hint}</p>
            )}
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

function SortableHead({
  label,
  sortKey,
  sort,
  onSort,
  align = 'left',
}: {
  label: string
  sortKey: SortKey
  sort: { key: SortKey; direction: SortDirection }
  onSort: (key: SortKey) => void
  align?: 'left' | 'right'
}) {
  const active = sort.key === sortKey
  const Icon = !active ? ArrowUpDownIcon : sort.direction === 'asc' ? ArrowUpIcon : ArrowDownIcon

  return (
    <TableHead
      className={cn(align === 'right' && 'text-right')}
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <Button
        variant="ghost"
        size="sm"
        className={align === 'right' ? '-mr-2.5' : '-ml-2.5'}
        onClick={() => onSort(sortKey)}
      >
        {label}
        <Icon className={cn(!active && 'text-muted-foreground/60')} />
      </Button>
    </TableHead>
  )
}

function EmptyState({ filtering, onAdd }: { filtering: boolean; onAdd: () => void }) {
  if (filtering) {
    return <p className="text-sm text-muted-foreground">No games match your search.</p>
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-muted-foreground">The catalog is empty. Add the first game.</p>
      <Button size="sm" variant="outline" onClick={onAdd}>
        <PlusIcon />
        Add game
      </Button>
    </div>
  )
}

function ErrorState({
  message,
  onRetry,
  retrying,
}: {
  message: string
  onRetry: () => void
  retrying: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <ServerCrashIcon className="size-8 text-muted-foreground" />
      <div className="grid gap-1">
        <p className="font-medium">Couldn’t load the catalog</p>
        <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
        <RefreshCwIcon className={cn(retrying && 'animate-spin')} />
        Try again
      </Button>
    </div>
  )
}
