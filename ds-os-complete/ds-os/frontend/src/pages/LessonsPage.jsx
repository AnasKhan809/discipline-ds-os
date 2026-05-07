import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../hooks/api'

export default function LessonsPage() {
  const [lessons, setLessons]   = useState([])
  const [loading, setLoading]   = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/lessons').then(r => { setLessons(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  if (loading) return <div className="page"><div style={{ color: 'var(--tx2)', fontFamily: 'var(--mono)' }}>Loading lessons...</div></div>

  return (
    <div className="page">
      <div className="page-title">Python Fundamentals</div>
      <div className="page-sub">Lessons unlock in order. Think first. Code after. No skipping.</div>

      {lessons.map((l, i) => {
        const locked = i > 0 && !lessons[i - 1]?.completed
        return (
          <div
            key={l.id}
            className={`card ${locked ? '' : 'card-accent'}`}
            style={{ opacity: locked ? .4 : 1, cursor: locked ? 'not-allowed' : 'pointer', transition: 'all .2s' }}
            onClick={() => !locked && navigate(`/lessons/${l.id}`)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className={`tag ${l.completed ? 'tag-done' : locked ? 'tag-locked' : 'tag-active'}`}
                  style={{ marginBottom: 6, display: 'inline-block' }}>
                  {l.completed ? '✓ COMPLETE' : locked ? '🔒 LOCKED' : 'READY'}
                </span>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 3 }}>{l.title}</div>
                <div style={{ fontSize: 11, color: 'var(--tx2)' }}>
                  +{l.xp_reward} XP · ~30 min · {l.difficulty}
                  {l.attempts > 0 && ` · ${l.attempts} attempt${l.attempts > 1 ? 's' : ''}`}
                </div>
              </div>
              <span className="tag tag-diff">{l.difficulty}</span>
            </div>
            {locked && (
              <div style={{ fontSize: 10, color: 'var(--rd)', marginTop: 6, fontFamily: 'var(--mono)' }}>
                Complete previous lesson to unlock
              </div>
            )}
            {l.completed && (
              <div style={{ marginTop: 8 }}>
                <div className="progress-bar">
                  <div className="progress-fill fill-green" style={{ width: '100%' }} />
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
