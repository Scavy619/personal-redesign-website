import { createContext, useContext } from 'react'
import { apiGet, apiPost } from './client'

export interface AuthUser {
  username: string
  is_staff: boolean
}

interface AuthState {
  user: AuthUser | null
  /** False until the initial /api/auth/me/ check resolves. */
  ready: boolean
  refresh: () => void
}

/* Fetched once in App and shared via context, like CategoriesContext. */
export const AuthContext = createContext<AuthState>({
  user: null,
  ready: false,
  refresh: () => {},
})

export function useAuth(): AuthState {
  return useContext(AuthContext)
}

export function fetchMe() {
  return apiGet<{ user: AuthUser | null }>('/api/auth/me/')
}

export function authLogin(username: string, password: string) {
  return apiPost<{ user: AuthUser }>('/api/auth/login/', { username, password })
}

export function authSignup(username: string, password: string) {
  return apiPost<{ user: AuthUser }>('/api/auth/signup/', { username, password })
}

export function authLogout() {
  return apiPost<{ ok: boolean }>('/api/auth/logout/')
}
