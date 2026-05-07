import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useStore } from '../store'

const LEVEL_NAMES = ['Novice','Apprentice','Analyst','Practitioner','Expert','Master','Legend']

export default function Layout() {
  const { user, clearAuth, xpToast, levelToast } = useStore()
  const navigate = useNavigate()

  const lvl = user ? Math.floor((user.xp || 0) / 300) + 1 : 1
  const xpInLevel = (user?.xp || 0) % 300
  const xpPct = Math.min(100, (xpInLevel / 300) * 100)
  const levelName = LEVEL_NAMES[Math.min(lvl - 1, LEVEL_NAMES.length - 1)]
  const pendingLessons = 6 - (user?.completed_count || 0)

  function handleLogout() {
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="app-layout">
      {/* Toasts */}
      {xpToast   && <div className="toast toast-xp">{xpToast}</div>}
      {levelToast && <div className="toast toast-lvl">{levelToast}</div>}

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sb-header">
          <div className="sb-logo">DISCIPLINE / OS</div>
          <div className="sb-title">Data Science</div>
        </div>

        <div className="sb-user">
          <div className="avatar">{(user?.name?.[0] || 'U').toUpperCase()}</div>
          <div>
            <div className="u-name">{user?.name || 'User'}</div>
            <div className="u-lvl">LVL {lvl} · {levelName}</div>
          </div>
        </div>

        <div className="xp-wrap">
          <div className="xp-label">
            <span>XP</span>
            <span>{user?.xp || 0} / {lvl * 300}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill fill-accent" style={{ width: `${xpPct}%` }} />
          </div>
        </div>

        <nav className="sb-nav">
          <div className="nav-section">MAIN</div>
          <NavLink to="/dashboard" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">⬡</span> Dashboard
          </NavLink>
          <NavLink to="/lessons" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">▶</span> Lessons
            {pendingLessons > 0 && <span className="nav-badge">{pendingLessons}</span>}
          </NavLink>
          <NavLink to="/practice" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">⚡</span> Practice
          </NavLink>
          <NavLink to="/projects" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">◈</span> Projects
          </NavLink>

          <div className="nav-section">TOOLS</div>
          <NavLink to="/reallife" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">◉</span> Real Life Mode
          </NavLink>
          <NavLink to="/analytics" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">△</span> Analytics
          </NavLink>
          <NavLink to="/repl" className={({isActive}) => `nav-item ${isActive?'active':''}`}>
            <span className="nav-icon">»</span> Python REPL
          </NavLink>
        </nav>

        <div className="streak-widget">
          <div className="streak-num">{user?.streak || 1}</div>
          <div className="streak-text">
            day streak<br />
            <span style={{ fontSize: 9, color: 'var(--am)' }}>No Zero Days</span>
          </div>
        </div>

        <div className="sb-footer">
          <button
            onClick={handleLogout}
            style={{ width:'100%', background:'transparent', border:'1px solid var(--br)', borderRadius:6, padding:'6px', color:'var(--tx2)', fontSize:11, cursor:'pointer', fontFamily:'var(--sans)', transition:'all .15s' }}
            onMouseEnter={e => { e.target.style.borderColor='var(--rd)'; e.target.style.color='var(--rd)'; }}
            onMouseLeave={e => { e.target.style.borderColor='var(--br)';  e.target.style.color='var(--tx2)'; }}
          >Sign out</button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}
