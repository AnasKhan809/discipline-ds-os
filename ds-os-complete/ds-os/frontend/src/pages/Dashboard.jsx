import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { usePyodide } from '../hooks/usePyodide'
import api from '../hooks/api'

export default function Dashboard() {
  const { user } = useStore()
  const { pyReady, runCode } = usePyodide()
  const navigate = useNavigate()
  const [progress, setProgress] = useState(null)
  const [replCode, setReplCode] = useState("name = 'Data Scientist'\nprint(f'Hello, {name}!')\nprint(2 + 2)")
  const [replOut, setReplOut]   = useState(null)
  const [running, setRunning]   = useState(false)

  useEffect(() => {
    api.get('/progress').then(r => setProgress(r.data)).catch(() => {})
  }, [])

  async function handleRun() {
    setRunning(true)
    const { output, error } = await runCode(replCode)
    setReplOut({ output, error })
    setRunning(false)
  }

  const xp       = user?.xp || 0
  const streak   = user?.streak || 1
  const done     = progress?.completed_count || 0
  const total    = progress?.total_lessons || 6
  const accuracy = done > 0 ? Math.min(99, 75 + done * 3) + '%' : '—'

  const nextLesson = 6 - done > 0 ? `Complete Lesson ${done + 1}: Python Fundamentals` : '🎉 Python Fundamentals complete!'

  return (
    <div className="page">
      <div className="page-title">Command Center</div>
      <div className="page-sub">Welcome back, {user?.name}. Execute today's mission.</div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        {[
          { num: xp,       lbl: 'TOTAL XP',   color: 'var(--acc2)' },
          { num: done,     lbl: 'COMPLETED',   color: 'var(--gr)' },
          { num: streak,   lbl: 'DAY STREAK',  color: 'var(--am)' },
          { num: accuracy, lbl: 'ACCURACY',    color: 'var(--cy)' },
        ].map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-num" style={{ color: s.color }}>{s.num}</div>
            <div className="stat-lbl">{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* Modules */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Learning Path</div>
        <div className="grid-2">
          {[
            { title: 'Python Fundamentals', desc: 'Variables · Loops · Functions · Debugging', active: true,  done: `${done}/${total}`, pct: done/total*100 },
            { title: 'Data Analysis',       desc: 'Pandas · NumPy · Real messy datasets',      active: false, done: '0/8', pct: 0 },
            { title: 'Statistics',          desc: 'Distributions · Hypothesis testing',         active: false, done: '0/7', pct: 0 },
            { title: 'Machine Learning',    desc: 'sklearn · Models · Evaluation',              active: false, done: '0/10',pct: 0 },
          ].map((m, i) => (
            <div key={i}
              className="card"
              style={{ cursor: m.active ? 'pointer' : 'not-allowed', opacity: m.active ? 1 : .45 }}
              onClick={() => m.active && navigate('/lessons')}
            >
              <span className={`tag ${m.active ? 'tag-active' : 'tag-locked'}`} style={{ marginBottom: 8, display: 'inline-block' }}>
                {m.active ? 'ACTIVE' : '🔒 LOCKED'}
              </span>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{m.title}</div>
              <div style={{ fontSize: 11, color: 'var(--tx2)', marginBottom: 10 }}>{m.desc}</div>
              <div style={{ fontSize: 10, color: 'var(--tx2)', display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>{m.active ? 'Progress' : 'Requires previous module'}</span>
                <span>{m.done}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill fill-accent" style={{ width: `${m.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Today's Mission */}
      <div className="card card-amber" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 9, color: 'var(--am)', fontFamily: 'var(--mono)', marginBottom: 5 }}>TODAY'S MISSION</div>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>{nextLesson}</div>
        <div style={{ fontSize: 11, color: 'var(--tx2)' }}>30–45 mins · Think before you code</div>
        <button className="btn btn-amber btn-sm" style={{ marginTop: 10 }} onClick={() => navigate('/lessons')}>
          Start Now →
        </button>
      </div>

      {/* Quick REPL */}
      <div className="card card-accent">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 10 }}>
          <span style={{ fontSize: 11, color: 'var(--acc2)', fontFamily: 'var(--mono)' }}>QUICK PYTHON SCRATCH</span>
          <span className={`py-pill ${pyReady ? 'py-ready' : 'py-loading'}`}>
            ● {pyReady ? 'Python ready' : 'Loading...'}
          </span>
        </div>
        <textarea
          className="code-editor"
          style={{ minHeight: 70 }}
          value={replCode}
          onChange={e => setReplCode(e.target.value)}
        />
        <button className="btn btn-green btn-sm" style={{ marginTop: 8 }} onClick={handleRun} disabled={running || !pyReady}>
          {running ? '⟳ Running...' : '▶ Run'}
        </button>
        {replOut && (
          <div className={`output-box ${replOut.error ? 'output-err' : 'output-ok'}`}>
            {replOut.error || replOut.output}
          </div>
        )}
      </div>
    </div>
  )
}
