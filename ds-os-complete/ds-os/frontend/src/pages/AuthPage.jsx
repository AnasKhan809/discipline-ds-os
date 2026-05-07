import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import api from '../hooks/api'

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setAuth } = useStore()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      let res
      if (isLogin) {
        const fd = new FormData()
        fd.append('username', form.email)
        fd.append('password', form.password)
        res = await api.post('/auth/login', fd)
      } else {
        res = await api.post('/auth/register', form)
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${res.data.access_token}`
      setAuth(res.data.user, res.data.access_token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const s = {
    wrap:    { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'radial-gradient(ellipse at 30% 60%,#1a0f3a,transparent 55%),radial-gradient(ellipse at 75% 20%,#0a1f30,transparent 50%),var(--bg)' },
    box:     { width:400, background:'var(--s1)', border:'1px solid var(--br)', borderRadius:16, padding:36, position:'relative', overflow:'hidden' },
    bar:     { position:'absolute', top:0, left:0, right:0, height:2, background:'linear-gradient(90deg,var(--acc),var(--cy),var(--gr))' },
    logo:    { fontFamily:'var(--mono)', fontSize:11, color:'var(--acc2)', letterSpacing:3, marginBottom:6 },
    title:   { fontSize:24, fontWeight:700, marginBottom:3 },
    sub:     { fontSize:12, color:'var(--tx2)', marginBottom:28, lineHeight:1.5 },
    inp:     { width:'100%', background:'var(--s2)', border:'1px solid var(--br)', borderRadius:8, padding:'11px 14px', color:'var(--tx)', fontFamily:'var(--sans)', fontSize:14, marginBottom:10, transition:'border .2s', outline:'none' },
    btn:     { width:'100%', background:'var(--acc)', border:'none', borderRadius:8, padding:12, color:'#fff', fontFamily:'var(--sans)', fontSize:14, fontWeight:600, cursor:'pointer', marginTop:4, opacity: loading ? .6 : 1 },
    err:     { background:'rgba(247,90,90,.1)', border:'1px solid rgba(247,90,90,.25)', borderRadius:6, padding:'8px 12px', fontSize:12, color:'var(--rd)', marginBottom:10 },
    sw:      { textAlign:'center', marginTop:14, fontSize:12, color:'var(--tx2)' },
    swLink:  { color:'var(--acc2)', cursor:'pointer', fontWeight:500 },
  }

  return (
    <div style={s.wrap}>
      <form style={s.box} onSubmit={handleSubmit}>
        <div style={s.bar} />
        <div style={s.logo}>DISCIPLINE / DS / OS</div>
        <div style={s.title}>{isLogin ? 'Sign in' : 'Create account'}</div>
        <div style={s.sub}>No passive learning. No shortcuts.<br />Every lesson forces action.</div>

        {error && <div style={s.err}>{error}</div>}

        {!isLogin && (
          <input style={s.inp} placeholder="Full name" value={form.name}
            onChange={e => setForm(f => ({...f, name: e.target.value}))} />
        )}
        <input style={s.inp} type="email" placeholder="Email address" value={form.email}
          onChange={e => setForm(f => ({...f, email: e.target.value}))} required />
        <input style={s.inp} type="password" placeholder="Password" value={form.password}
          onChange={e => setForm(f => ({...f, password: e.target.value}))} required />

        <button style={s.btn} type="submit" disabled={loading}>
          {loading ? 'Loading...' : isLogin ? 'Enter the OS' : 'Begin your journey'}
        </button>
        <div style={s.sw}>
          {isLogin ? 'New user?' : 'Have an account?'}{' '}
          <span style={s.swLink} onClick={() => { setIsLogin(!isLogin); setError('') }}>
            {isLogin ? 'Create account' : 'Sign in'}
          </span>
        </div>
      </form>
    </div>
  )
}
