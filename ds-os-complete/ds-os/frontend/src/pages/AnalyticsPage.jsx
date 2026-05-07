import { useEffect, useState } from 'react'
import api from '../hooks/api'
import { useStore } from '../store'

export default function AnalyticsPage() {
  const { user } = useStore()
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get('/analytics/insights').then(r => setData(r.data)).catch(() => {})
  }, [])

  const heatmap = data?.heatmap || Array(28).fill({ intensity: 0 })
  const skills  = data?.skill_map || []

  return (
    <div className="page">
      <div className="page-title">Behavior Analytics</div>
      <div className="page-sub">Your patterns and weak points. Tracked automatically as you learn.</div>

      {/* Insight cards */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        {[
          { icon: '◑', title: 'Best Study Time',  text: 'Most active during evening hours. Schedule deep work at 8–10 PM.', highlight: null },
          { icon: '⬡', title: 'Thinking Score',   text: `Avg prediction quality: `, highlight: `${data?.avg_thinking_pct || 0}%` },
          { icon: '△', title: 'Failure Patterns',  text: ``, highlight: `${data?.avg_attempts || 0} avg attempts/task` },
          { icon: '◎', title: 'Discipline Index',  text: 'Based on streak + consistency: ', highlight: data?.discipline_index || '—' },
        ].map((c, i) => (
          <div className="card" key={i}>
            <div style={{ fontSize: 18, marginBottom: 6 }}>{c.icon}</div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{c.title}</div>
            <div style={{ fontSize: 11, color: 'var(--tx2)', lineHeight: 1.5 }}>
              {c.text}
              {c.highlight && <strong style={{ color: 'var(--acc2)' }}>{c.highlight}</strong>}
            </div>
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Activity Heatmap (28 days)</div>
        <div style={{ fontSize: 10, color: 'var(--tx2)', marginBottom: 2 }}>Darker = more study time</div>
        <div className="heatmap">
          {heatmap.map((d, i) => (
            <div key={i} className={`hm-cell hm-${d.intensity || 0}`} title={`${d.date || `Day ${i+1}`}: ${d.minutes || 0} min`} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontSize: 10, color: 'var(--tx2)' }}>
          <span>Less</span>
          {[0,1,2,3,4].map(n => <div key={n} className={`hm-cell hm-${n}`} style={{ width: 12, height: 12, flexShrink: 0 }} />)}
          <span>More</span>
        </div>
      </div>

      {/* XP Chart */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>XP Trajectory</div>
        <div style={{ fontSize: 10, color: 'var(--tx2)', marginBottom: 10 }}>Simulated projection at current pace</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 70 }}>
          {[0, 50, 130, 210, 310, 420, 550, 700].map((v, i) => {
            const maxV = 700
            const h = Math.round(v / maxV * 56) + 4
            const highlight = v <= (user?.xp || 0)
            return (
              <div key={i} title={`Week ${i}: ${v} XP`}
                style={{ flex: 1, background: highlight ? 'var(--acc)' : 'var(--s3)', height: h, borderRadius: '3px 3px 0 0', opacity: highlight ? .85 : .3, alignSelf: 'flex-end' }}
              />
            )
          })}
        </div>
      </div>

      {/* Skill map */}
      <div className="card">
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Skill Mastery Map</div>
        {skills.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--tx2)' }}>Complete lessons to see your skill map.</div>
        ) : (
          skills.map((s, i) => {
            const color = s.score >= 70 ? 'var(--gr)' : s.score >= 45 ? 'var(--am)' : 'var(--rd)'
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ fontSize: 12, width: 130, flexShrink: 0 }}>{s.topic}</div>
                <div style={{ flex: 1, height: 5, background: 'var(--s3)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${s.score}%`, background: color, borderRadius: 3 }} />
                </div>
                <div style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--tx2)', width: 32, textAlign: 'right' }}>{s.score}%</div>
                {s.is_weak && <span style={{ fontSize: 9, color: 'var(--rd)', fontFamily: 'var(--mono)' }}>WEAK</span>}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
