/**
 * Zustand global store — user, lessons, progress, XP, Pyodide
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../hooks/api'

export const useStore = create(
  persist(
    (set, get) => ({
      // ── Auth ──
      user:  null,
      token: null,

      setAuth: (user, token) => {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        set({ user, token })
      },
      clearAuth: () => {
        delete api.defaults.headers.common['Authorization']
        set({ user: null, token: null, lessons: [], progress: {} })
      },
      updateUser: (patch) => set(s => ({ user: { ...s.user, ...patch } })),

      // ── Lessons ──
      lessons: [],
      setLessons: (lessons) => set({ lessons }),

      // ── Progress (lesson_id → progress obj) ──
      progress: {},
      setProgress: (data) => set({ progress: data }),
      markCompleted: (lessonId, xpAwarded) =>
        set(s => ({
          progress: {
            ...s.progress,
            [lessonId]: { ...s.progress[lessonId], completed: true }
          },
          user: s.user ? { ...s.user, xp: (s.user.xp || 0) + xpAwarded } : s.user
        })),

      // ── XP & Level toast ──
      xpToast: null,
      levelToast: null,
      showXPToast:    (msg) => { set({ xpToast: msg });    setTimeout(() => set({ xpToast: null }), 3000) },
      showLevelToast: (msg) => { set({ levelToast: msg }); setTimeout(() => set({ levelToast: null }), 4000) },

      // ── Pyodide ──
      pyReady:  false,
      pyodide:  null,
      setPyodide: (py) => set({ pyodide: py, pyReady: true }),
      setPyFailed: () => set({ pyReady: false, pyodide: null }),
    }),
    {
      name: 'ds-os-store',
      partialize: (s) => ({ user: s.user, token: s.token }),  // only persist auth
    }
  )
)
