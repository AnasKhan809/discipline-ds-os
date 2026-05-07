import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { usePyodide } from '../hooks/usePyodide'
import api from '../hooks/api'

export default function LessonPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showXPToast, showLevelToast, updateUser } = useStore()
  const { pyReady, runCode } = usePyodide()

  const [lesson, setLesson]           = useState(null)
  const [loading, setLoading]         = useState(true)
  const [thinkText, setThinkText]     = useState('')
  const [thinkError, setThinkError]   = useState('')
  const [unlocked, setUnlocked]       = useState(false)
  const [code, setCode]               = useState('')
  const [output, setOutput]           = useState(null)
  const [attempts, setAttempts]       = useState(0)
  const [passed, setPassed]           = useState(false)
  const [running, setRunning]         = useState(false)
  const [showHint, setShowHint]       = useState(false)
  const startTime = useRef(Date.now())

  useEffect(() => {
    api.get(`/lessons/${id}`).then(r => {
      setLesson(r.data)
      setUnlocked(r.data.thinking_unlocked || r.data.completed)
      setPassed(r.data.completed)
      setLoading(false)
    }).catch(() => navigate('/lessons'))
  }, [id])

  function validateLocally(userCode) {
    if (!lesson) return false
    const c = userCode.toLowerCase()
    // Simple heuristic checks matching lesson requirements
    const checks = {
      1: () => c.includes('print') && (c.includes('name') || c.includes('2026')),
      2: () => c.includes('type(') && c.split('print').length > 3,
      3: () => c.includes('for') && c.includes('%') && c.includes('sum'),
      4: () => c.includes('def grade_score') && c.includes('return') && c.split('grade_score').length > 2,
      5: () => c.includes('{') && (c.includes('.items()') || c.includes('for')) && c.includes('sum('),
      6: () => c.includes('def safe_divide') && c.includes('except') && c.includes('try'),
    }
    return checks[lesson.id]?.(userCode) ?? c.includes('print')
  }

  async function handleSubmitThink() {
    if (thinkText.trim().length < 25) {
      setThinkError('Write at least 25 characters. Thinking takes effort.')
      return
    }
    setThinkError('')
    try {
      await api.post(`/lessons/${id}/think`, { thinking_text: thinkText })
      setUnlocked(true)
    } catch (e) {
      setThinkError(e.response?.data?.detail || 'Failed to submit')
    }
  }

  async function handleRunCode() {
    setRunning(true)
    const timeSec = Math.round((Date.now() - startTime.current) / 1000)
    const { output: out, error } = await runCode(code)
    const taskPassed = validateLocally(code) && !error

    setAttempts(a => a + 1)
    if (attempts >= 1) setShowHint(true)

    setOutput({ text: error || out, isError: !!error && !taskPassed, passed: taskPassed })

    if (taskPassed) {
      try {
        const res = await api.post(`/lessons/${id}/submit`, {
          code, passed: true, time_taken_sec: timeSec
        })
        setPassed(true)
        if (res.data.xp_awarded > 0) {
          showXPToast(`+${res.data.xp_awarded} XP — Lesson ${id} complete!`)
          updateUser({ xp: res.data.total_xp })
          if (res.data.level_up) {
            showLevelToast(`Level Up! You are now Level ${res.data.new_level} 🎉`)
          }
        }
      } catch (_) {}
    } else {
      await api.post(`/lessons/${id}/submit`, { code, passed: false }).catch(() => {})
    }
    setRunning(false)
  }

  if (loading) return <div className="page"><div style={{ color: 'var(--tx2)', fontFamily: 'var(--mono)' }}>Loading...</div></div>
  if (!lesson)  return null

  return (
    <div className="page">
      <button className="btn btn-outline btn-sm" onClick={() => navigate('/lessons')} style={{ marginBottom: 16 }}>
        ← Back to lessons
      </button>

      {/* Header */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <span className="tag tag-py">Python</span>
          <span className="tag tag-diff">{lesson.difficulty}</span>
          <span className="tag tag-xp">+{lesson.xp_reward} XP</span>
          {passed && <span className="tag tag-done">✓ Completed</span>}
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 3 }}>{lesson.title}</div>
        <div style={{ fontSize: 12, color: 'var(--tx2)' }}>Lesson {lesson.id} of 6 — Python Fundamentals</div>
      </div>

      {/* Scenario */}
      <div className="scenario-box">
        <div className="scenario-label">◉ REAL-WORLD SCENARIO</div>
        <div className="scenario-text">{lesson.scenario}</div>
      </div>

      {/* Think First */}
      <div className="think-box">
        <div className="think-label">⬡ THINK FIRST — required before explanation unlocks</div>
        <div style={{ fontSize: 13, marginBottom: 8, lineHeight: 1.5 }}>{lesson.question}</div>
        {!unlocked ? (
          <>
            <textarea
              className="think-area"
              placeholder="Write your answer here — minimum 25 characters. No right or wrong yet, just think."
              value={thinkText}
              onChange={e => setThinkText(e.target.value)}
            />
            {thinkError && <div style={{ fontSize: 11, color: 'var(--rd)', marginTop: 5 }}>{thinkError}</div>}
            <button className="btn btn-amber btn-sm" style={{ marginTop: 8 }} onClick={handleSubmitThink}>
              Submit thinking → Unlock explanation
            </button>
          </>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--gr)', fontFamily: 'var(--mono)' }}>✓ Thinking submitted</div>
        )}
      </div>

      {/* Explanation */}
      {unlocked && (
        <div className="explain-box">
          <div className="explain-label">◈ EXPLANATION</div>
          <div className="explain-text" dangerouslySetInnerHTML={{ __html: lesson.explanation }} />
          <pre className="code-block">{lesson.code_example}</pre>
        </div>
      )}

      {/* Task */}
      {unlocked && (
        <div className="task-box">
          <div className="task-label">▶ EXECUTE THIS TASK — required to unlock next lesson</div>
          <div style={{ fontSize: 13, marginBottom: 12, lineHeight: 1.5 }}>{lesson.task}</div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
            <span className={`py-pill ${pyReady ? 'py-ready' : 'py-loading'}`}>
              ● {pyReady ? 'Python ready' : 'Loading Python...'}
            </span>
            <span style={{ fontSize: 10, color: 'var(--tx2)', fontFamily: 'var(--mono)' }}>Attempts: {attempts}</span>
          </div>

          <textarea
            className="code-editor"
            placeholder={`# Write your Python code here\n# Click 'Run & Validate' — real execution via Pyodide`}
            value={code}
            onChange={e => setCode(e.target.value)}
          />

          {passed ? (
            <div style={{ marginTop: 10, fontSize: 12, color: 'var(--gr)', padding: 10, background: 'rgba(16,217,122,.06)', borderRadius: 6, border: '1px solid rgba(16,217,122,.18)' }}>
              ✓ Task already completed — XP awarded.
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-green btn-sm" onClick={handleRunCode} disabled={running || !pyReady}>
                {running ? '⟳ Running...' : '▶ Run & Validate'}
              </button>
              {attempts >= 1 && !showHint && (
                <button className="btn btn-outline btn-sm" onClick={() => setShowHint(true)}>Show hint</button>
              )}
            </div>
          )}

          {output && (
            <div className={`output-box ${output.isError ? 'output-err' : output.passed ? 'output-ok' : 'output-err'}`}>
              {output.passed ? `✓ Validated!\n\n${output.text}` : `✗ Not quite.\n${output.text}\n\nClue: ${lesson.solution_clue}`}
            </div>
          )}

          {showHint && (
            <div className="hint-box">💡 {lesson.hint}</div>
          )}
        </div>
      )}

      {/* Next button */}
      {passed && (
        <button
          className="btn btn-accent"
          onClick={() => {
            const nextId = lesson.id + 1
            if (nextId <= 6) navigate(`/lessons/${nextId}`)
            else navigate('/lessons')
          }}
          style={{ marginTop: 8 }}
        >
          {lesson.id < 6 ? 'Next Lesson →' : '🎉 Finish Module'}
        </button>
      )}
    </div>
  )
}
