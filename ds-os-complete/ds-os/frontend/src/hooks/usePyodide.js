/**
 * usePyodide — loads Pyodide once, exposes runCode(code) → { output, error }
 */
import { useEffect } from 'react'
import { useStore } from '../store'

const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/'

export function usePyodide() {
  const { pyReady, pyodide, setPyodide, setPyFailed } = useStore()

  useEffect(() => {
    if (pyReady || pyodide) return

    async function load() {
      try {
        if (!document.getElementById('pyodide-script')) {
          await new Promise((res, rej) => {
            const s = document.createElement('script')
            s.id = 'pyodide-script'
            s.src = `${PYODIDE_CDN}pyodide.js`
            s.onload = res
            s.onerror = rej
            document.head.appendChild(s)
          })
        }
        const py = await window.loadPyodide({ indexURL: PYODIDE_CDN })
        setPyodide(py)
      } catch (e) {
        console.warn('Pyodide failed to load:', e)
        setPyFailed()
      }
    }
    load()
  }, [])

  async function runCode(code) {
    if (!pyodide) return { output: '', error: 'Python runtime not loaded yet.' }
    try {
      const setup = `
import sys, io
class _Cap:
    def __init__(self): self.buf = []
    def write(self, s): self.buf.append(s)
    def flush(self): pass
_cap = _Cap()
sys.stdout = _cap
sys.stderr = _cap
`
      await pyodide.runPythonAsync(setup + code + '\nsys.stdout=sys.__stdout__\nsys.stderr=sys.__stderr__\n_out="".join(_cap.buf)')
      const out = pyodide.globals.get('_out') || ''
      return { output: out || '(Code ran — no output)', error: null }
    } catch (e) {
      return { output: '', error: e.message }
    }
  }

  return { pyReady, runCode }
}
