import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './store'
import { usePyodide } from './hooks/usePyodide'
import api from './hooks/api'

import Layout      from './components/Layout'
import AuthPage    from './pages/AuthPage'
import Dashboard   from './pages/Dashboard'
import LessonsPage from './pages/LessonsPage'
import LessonPage  from './pages/LessonPage'
import PracticePage from './pages/PracticePage'
import ProjectsPage from './pages/ProjectsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import REPLPage    from './pages/REPLPage'
import RealLifePage from './pages/RealLifePage'

import './styles/global.css'

function PrivateRoute({ children }) {
  const token = useStore(s => s.token)
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  const { token, setAuth } = useStore()
  usePyodide()  // load Pyodide on mount

  // Restore session on refresh
  useEffect(() => {
    if (token) {
      api.get('/auth/me')
        .then(r => setAuth(r.data, token))
        .catch(() => useStore.getState().clearAuth())
    }
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index            element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="lessons"   element={<LessonsPage />} />
          <Route path="lessons/:id" element={<LessonPage />} />
          <Route path="practice"  element={<PracticePage />} />
          <Route path="projects"  element={<ProjectsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="repl"      element={<REPLPage />} />
          <Route path="reallife"  element={<RealLifePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
