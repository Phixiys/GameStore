// Typed client for GameStore.Api. Requests go through the Vite dev proxy
// (`/api` -> http://localhost:5193), so no CORS setup is needed on the API.

const BASE_URL = '/api'

export interface GameSummary {
  id: number
  name: string
  genre: string
  price: number
  /** ISO date, `YYYY-MM-DD` (C# DateOnly) */
  releaseDate: string
}

export interface GameDetails {
  id: number
  name: string
  genreId: number
  price: number
  releaseDate: string
}

export interface Genre {
  id: number
  name: string
}

/** Body for POST /games and PUT /games/{id} */
export interface GameInput {
  name: string
  genreId: number
  price: number
  releaseDate: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Turn an ASP.NET ProblemDetails / ValidationProblem body into a readable message. */
async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (body?.errors && typeof body.errors === 'object') {
      const messages = Object.values(body.errors as Record<string, string[]>).flat()
      if (messages.length > 0) return messages.join(' ')
    }
    if (typeof body?.title === 'string') return body.title
  } catch {
    // Body was empty or not JSON; fall through to the status text.
  }
  return response.status === 404
    ? 'Not found.'
    : `Request failed (${response.status} ${response.statusText}).`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError(0, 'Could not reach the GameStore API. Is it running on http://localhost:5193?')
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readError(response))
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  getGames: () => request<GameSummary[]>('/games'),
  getGame: (id: number) => request<GameDetails>(`/games/${id}`),
  getGenres: () => request<Genre[]>('/genres'),
  createGame: (game: GameInput) =>
    request<GameDetails>('/games', { method: 'POST', body: JSON.stringify(game) }),
  updateGame: (id: number, game: GameInput) =>
    request<void>(`/games/${id}`, { method: 'PUT', body: JSON.stringify(game) }),
  deleteGame: (id: number) => request<void>(`/games/${id}`, { method: 'DELETE' }),
}
