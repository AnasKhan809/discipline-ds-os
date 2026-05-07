// PracticePage.jsx
import { useState } from 'react'
import { useStore } from '../store'
import { usePyodide } from '../hooks/usePyodide'
import api from '../hooks/api'

const MCQ_DATA = [
  { q: "What does '99.99' + '50.00' evaluate to in Python?", opts: ["149.99","'149.99'","'99.9950.00'","TypeError"], ans: 2, exp: "Strings use + for concatenation. '99.99'+'50.00' = '99.9950.00'. This silent bug breaks billing systems." },
  { q: "What is the time complexity of dictionary lookup?", opts: ["O(n)","O(log n)","O(1)","O(n²)"], ans: 2, exp: "Dict uses hash tables — O(1) lookup regardless of size. List search is O(n)." },
  { q: "What does df.shape return for a 100-row, 5-column DataFrame?", opts: ["[100,5]","(5,100)","(100,5)","100"], ans: 2, exp: "shape returns (rows, columns) — always rows first. For 100×5: (100,5)." },
  { q: "What's missing: def my_func(x) return x*2", opts: ["Missing import","Missing colon after (x)","return is wrong","x should be typed"], ans: 1, exp: "Python requires : after every def/class/if/for/while." },
  { q: "Which is the correct way to safely access a dict key?", opts: ["dict['key']","dict.key","dict.get('key', default)","dict->key"], ans: 2, exp: ".get(key, default) returns the default value if key doesn't exist, avoiding KeyError." },
]

const DEBUG_DATA = [
  { title: "Broken average", code: `def calculate_average(numbers)\n    total = sum(numbers)\n    return total / length(numbers)\n\nresult = calculate_average([10, 20, 30])\nprint(result)`, bugs: ["Missing colon after def","'length' should be 'len'"], hint: "1) Add colon after function signature 2) Built-in is len() not length()" },
  { title: "Case-sensitive loop", code: `Sales = [100, 200, 150, 300]\nfor sale in sales:\n    if sale > 200\n        print("High:", sale)`, bugs: ["'sales' ≠ 'Sales'","Missing colon after if"], hint: "Python is case-sensitive. Also check all if/for/def end with :" },
]

const FILL_DATA = [
  { code: `def reverse_string(s):\n    return s[___]\nprint(reverse_string("hello"))  # olleh`, ans: "::-1", hint: "[::-1] slices from end, step -1 = backwards" },
  { code: `numbers = [1,2,3,4,5,6,7,8,9,10]\nevens = [x for x in numbers if ___]\nprint(evens)`, ans: "x % 2 == 0", hint: "Even numbers have remainder 0 when divided by 2" },
  { code: `config = {'host': 'localhost', 'port': 5432}\ndb = config.___(  'database', 'mydb')\nprint(db)`, ans: "get", hint: "dict.get(key, default) returns default if key missing" },
]

export function PracticePage() {
  const { showXPToast, updateUser } = useStore()
  const { pyReady, runCode } = usePyodide()
  const [mode, setMode]       = useState(null)
  const [mcqIdx, setMcqIdx]   = useState(0)
  const [mcqScore, setScore]  = useState(0)
  const [selected, setSelected] = useState(null)
  const [dbg, setDbg]           = useState(() => DEBUG_DATA[0])
  const [dbgCode, setDbgCode]   = useState('')
  const [dbgOut, setDbgOut]     = useState(null)
  const [fill, setFill]         = useState(() => FILL_DATA[0])
  const [fillAns, setFillAns]   = useState('')
  const [fillOut, setFillOut]   = useState(null)

  function pickOpt(i) {
    if (selected !== null) return
    setSelected(i)
    const q = MCQ_DATA[mcqIdx]
    const correct = i === q.ans
    if (correct) setScore(s => s + 1)
    setTimeout(() => {
      if (mcqIdx < MCQ_DATA.length - 1) { setMcqIdx(m => m + 1); setSelected(null) }
      else setMcqIdx(MCQ_DATA.length) // done
    }, 2200)
  }

  async function awardXP(amt, reason) {
    try {
      const res = await api.post('/xp/award', { amount: amt, reason })
      updateUser({ xp: res.data.total_xp })
      showXPToast(`+${amt} XP — ${reason}!`)
    } catch (_) { showXPToast(`+${amt} XP`) }
  }

  function checkDebug() {
    const key = dbg.fix || 'len('
    const good = dbgCode.includes('len(') && dbgCode.includes(':')
    setDbgOut({ ok: good, text: good ? '✓ Bugs fixed!' : `Not quite. ${dbg.hint}` })
    if (good) awardXP(25, 'Debug solved')
  }

  function checkFill() {
    const ok = fillAns.trim().includes(fill.ans) || fill.ans.includes(fillAns.trim())
    setFillOut({ ok, text: ok ? `✓ Correct! ${fill.hint}` : `Not right. Hint: ${fill.hint}` })
    if (ok) awardXP(20, 'Logic filled')
  }

  return (
    <div className="page">
      <div className="page-title">Practice Mode</div>
      <div className="page-sub">Hard lock — solve to earn XP. Real Python execution.</div>

      {/* Mode selector */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {[
          { key: 'mcq',   icon: '◆', name: 'Multiple Choice', desc: 'Conceptual mastery' },
          { key: 'debug', icon: '⬡', name: 'Debug the Code',  desc: 'Find & fix real bugs' },
          { key: 'fill',  icon: '▣', name: 'Fill the Logic',  desc: 'Complete functions' },
        ].map(m => (
          <div key={m.key} className="card" style={{ cursor: 'pointer', textAlign: 'center', border: mode === m.key ? '1px solid var(--acc)' : undefined }} onClick={() => { setMode(m.key); setMcqIdx(0); setScore(0); setSelected(null) }}>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{m.icon}</div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{m.name}</div>
            <div style={{ fontSize: 10, color: 'var(--tx2)' }}>{m.desc}</div>
          </div>
        ))}
      </div>

      {/* MCQ */}
      {mode === 'mcq' && mcqIdx < MCQ_DATA.length && (() => {
        const q = MCQ_DATA[mcqIdx]
        return (
          <div className="card">
            <div style={{ fontSize: 9, color: 'var(--tx2)', fontFamily: 'var(--mono)', marginBottom: 8 }}>Q {mcqIdx + 1} / {MCQ_DATA.length}</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>{q.q}</div>
            {q.opts.map((o, i) => (
              <div key={i} className={`mcq-option ${selected !== null ? i === q.ans ? 'correct' : i === selected ? 'wrong' : '' : ''}`}
                onClick={() => pickOpt(i)}>
                <span className="opt-letter">{'ABCD'[i]}</span>{o}
              </div>
            ))}
            {selected !== null && <div className="hint-box" style={{ marginTop: 10 }}>{selected === q.ans ? '✓ Correct! ' : '✗ Incorrect. '}{q.exp}</div>}
          </div>
        )
      })()}

      {mode === 'mcq' && mcqIdx >= MCQ_DATA.length && (
        <div className="card card-green" style={{ textAlign: 'center', padding: 28 }}>
          <div style={{ fontSize: 28, marginBottom: 10 }}>◎</div>
          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Quiz Complete</div>
          <div style={{ fontSize: 13, color: 'var(--tx2)' }}>Score: {mcqScore}/{MCQ_DATA.length}</div>
          {mcqScore >= 4 && <div style={{ fontSize: 12, color: 'var(--gr)', marginTop: 6 }} onClick={() => awardXP(30, 'Quiz mastery')}>+30 XP Bonus!</div>}
          <button className="btn btn-green btn-sm" style={{ marginTop: 14 }} onClick={() => { setMcqIdx(0); setScore(0); setSelected(null) }}>Try Again</button>
        </div>
      )}

      {/* Debug */}
      {mode === 'debug' && (
        <div className="card card-red">
          <div style={{ fontSize: 9, color: 'var(--rd)', fontFamily: 'var(--mono)', marginBottom: 6 }}>⬡ DEBUG — {dbg.title}</div>
          <div style={{ fontSize: 11, color: 'var(--tx2)', marginBottom: 8 }}>Bugs: {dbg.bugs.map((b, i) => `(${i+1}) ${b}`).join(' · ')}</div>
          <pre className="code-block">{dbg.code}</pre>
          <div style={{ fontSize: 12, color: 'var(--tx2)', margin: '10px 0 6px' }}>Write the fixed version:</div>
          <textarea className="code-editor" style={{ minHeight: 100 }} value={dbgCode} onChange={e => setDbgCode(e.target.value)} />
          <button className="btn btn-green btn-sm" style={{ marginTop: 8 }} onClick={checkDebug}>Check Fix</button>
          {dbgOut && <div className={`output-box ${dbgOut.ok ? 'output-ok' : 'output-err'}`}>{dbgOut.text}</div>}
          <div className="hint-box" style={{ marginTop: 8 }}>💡 {dbg.hint}</div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }}
            onClick={() => { const d = DEBUG_DATA[Math.floor(Math.random()*DEBUG_DATA.length)]; setDbg(d); setDbgCode(''); setDbgOut(null) }}>
            Next debug →
          </button>
        </div>
      )}

      {/* Fill */}
      {mode === 'fill' && (
        <div className="card card-accent">
          <div style={{ fontSize: 9, color: 'var(--acc2)', fontFamily: 'var(--mono)', marginBottom: 8 }}>▣ FILL IN THE LOGIC</div>
          <pre className="code-block">{fill.code}</pre>
          <div style={{ fontSize: 12, margin: '10px 0 6px' }}>What replaces <code style={{ background: 'var(--s3)', padding: '2px 6px', borderRadius: 3 }}>___</code>?</div>
          <input className="think-area" style={{ minHeight: 'auto', padding: '9px 12px', fontFamily: 'var(--mono)', fontSize: 13 }}
            value={fillAns} onChange={e => setFillAns(e.target.value)} placeholder="Type the missing code..." />
          <button className="btn btn-green btn-sm" style={{ marginTop: 8 }} onClick={checkFill}>Submit</button>
          {fillOut && <div className={`output-box ${fillOut.ok ? 'output-ok' : 'output-err'}`}>{fillOut.text}</div>}
          <div className="hint-box" style={{ marginTop: 8 }}>💡 {fill.hint}</div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }}
            onClick={() => { const f = FILL_DATA[Math.floor(Math.random()*FILL_DATA.length)]; setFill(f); setFillAns(''); setFillOut(null) }}>
            Next fill →
          </button>
        </div>
      )}
    </div>
  )
}

// ── ProjectsPage ────────────────────────────────────────────────────
export function ProjectsPage() {
  const { pyReady, runCode } = usePyodide()
  const [active, setActive] = useState(null)
  const [code, setCode]     = useState('')
  const [out, setOut]       = useState(null)

  const PROJECT = {
    title: 'Sales Data Disaster',
    desc: 'A retail company exports 3 months of sales. Missing prices, duplicate rows, impossible dates, columns named "col1". Clean it. Find the story.',
    steps: ['Explore shape and column names','Identify nulls and duplicates','Clean: fill/drop nulls, remove dupes, fix types','Calculate monthly revenue by category','Find top 3 products'],
    starter: `import io, pandas as pd

csv_data = """name,date,price,quantity,category
Laptop,2026-01-15,54999,2,Electronics
Phone,2026-01-16,,3,Electronics
Phone,2026-01-16,,3,Electronics
col1,not-a-date,abc,5,
Headphones,2026-01-18,2999,10,Electronics
Mouse,2026-01-19,799,25,Accessories"""

# TODO: Load and explore the data
# df = pd.read_csv(io.StringIO(csv_data))
# print(df.shape)
print("Replace this with your solution!")`,
    solution: `import io, pandas as pd

csv_data = """name,date,price,quantity,category
Laptop,2026-01-15,54999,2,Electronics
Phone,2026-01-16,,3,Electronics
Phone,2026-01-16,,3,Electronics
col1,not-a-date,abc,5,
Headphones,2026-01-18,2999,10,Electronics
Mouse,2026-01-19,799,25,Accessories
Laptop,2026-02-01,54999,1,Electronics
Keyboard,2026-02-10,1299,15,Accessories
Monitor,2026-02-15,18999,3,Electronics"""

df = pd.read_csv(io.StringIO(csv_data))
print("Raw shape:", df.shape)
print("Nulls:\\n", df.isnull().sum())
df = df.drop_duplicates()
df['price'] = pd.to_numeric(df['price'], errors='coerce')
df = df.dropna(subset=['name','price'])
df = df[df['name'] != 'col1']
df['revenue'] = df['price'] * df['quantity']
print("\\nCleaned shape:", df.shape)
print("\\nTop by revenue:")
print(df.groupby('name')['revenue'].sum().sort_values(ascending=False))`
  }

  async function handleRun() {
    const { output, error } = await runCode(code)
    setOut({ text: error || output, isErr: !!error })
  }

  return (
    <div className="page">
      <div className="page-title">Projects</div>
      <div className="page-sub">Real-world chaos. Dirty data. No clear instructions. Welcome to actual data science.</div>

      {!active ? (
        <>
          <div className="card" style={{ cursor: 'pointer' }} onClick={() => { setActive(true); setCode(PROJECT.starter) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{PROJECT.title}</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <span style={{ fontSize: 10, padding: '2px 8px', background: 'rgba(247,90,90,.1)', border: '1px solid rgba(247,90,90,.2)', borderRadius: 4, color: 'var(--rd)', fontFamily: 'var(--mono)' }}>⚠ DIRTY DATA</span>
                <span className="tag tag-diff">Beginner</span>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--tx2)', lineHeight: 1.5, marginBottom: 12 }}>{PROJECT.desc}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['Pandas','Data Cleaning','EDA','Visualization'].map(t => <span key={t} style={{ fontSize: 10, padding: '2px 8px', background: 'var(--s2)', border: '1px solid var(--br)', borderRadius: 4, color: 'var(--tx2)' }}>{t}</span>)}
            </div>
            <div style={{ marginTop: 12, fontSize: 11, color: 'var(--acc2)', fontFamily: 'var(--mono)' }}>Click to open sandbox →</div>
          </div>
          <div className="card" style={{ opacity: .4 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Hospital Readmissions</div>
            <div style={{ fontSize: 12, color: 'var(--tx2)' }}>Predict 30-day readmissions. 47 features, 40% missing values. Requires Python Fundamentals first.</div>
          </div>
        </>
      ) : (
        <>
          <button className="btn btn-outline btn-sm" onClick={() => setActive(false)} style={{ marginBottom: 16 }}>← Back</button>
          <div className="card card-amber" style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 9, color: 'var(--am)', fontFamily: 'var(--mono)', marginBottom: 8 }}>PROJECT STEPS</div>
            {PROJECT.steps.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--acc2)', paddingTop: 2 }}>0{i+1}</span>
                <span style={{ fontSize: 12, color: 'var(--tx2)' }}>{s}</span>
              </div>
            ))}
          </div>
          <div className="task-box">
            <div className="task-label">▶ PROJECT SANDBOX</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className={`py-pill ${pyReady ? 'py-ready' : 'py-loading'}`}>● {pyReady ? 'Python ready' : 'Loading...'}</span>
              <button className="btn btn-outline btn-sm" onClick={() => setCode(PROJECT.solution)}>Show solution</button>
            </div>
            <textarea className="code-editor" style={{ minHeight: 220 }} value={code} onChange={e => setCode(e.target.value)} />
            <button className="btn btn-green btn-sm" style={{ marginTop: 8 }} onClick={handleRun} disabled={!pyReady}>▶ Run Code</button>
            {out && <div className={`output-box ${out.isErr ? 'output-err' : 'output-ok'}`}>{out.text}</div>}
          </div>
        </>
      )}
    </div>
  )
}

// ── REPLPage ────────────────────────────────────────────────────────
export function REPLPage() {
  const { pyReady, runCode } = usePyodide()
  const [code, setCode] = useState("# Write any Python code\nfor i in range(5):\n    print(f'Line {i+1}: {i**2}')")
  const [out, setOut]   = useState(null)

  const SNIPPETS = [
    { label: 'Hello World', code: "name = 'Data Scientist'\nprint(f'Hello, {name}!')" },
    { label: 'List ops',    code: "nums = [64,25,12,22,11]\nprint(sorted(nums))\nprint(sum(nums)/len(nums))" },
    { label: 'Dict loop',   code: "scores = {'Alice':92,'Bob':78,'Charlie':85}\nfor n,s in scores.items():\n    print(f'{n}: {s} ({\"A\" if s>=90 else \"B\" if s>=80 else \"C\"})')" },
    { label: 'List comp',   code: "evens = [x for x in range(20) if x%2==0]\nsquares = [x**2 for x in range(8)]\nprint(evens)\nprint(squares)" },
    { label: 'Try/except',  code: "def safe_div(a,b):\n    try: return float(a)/float(b)\n    except ZeroDivisionError: return 'div/0'\n    except ValueError: return 'bad input'\nprint(safe_div(10,3))\nprint(safe_div(5,0))\nprint(safe_div('x',2))" },
  ]

  async function handleRun() {
    const { output, error } = await runCode(code)
    setOut({ text: error || output, isErr: !!error })
  }

  return (
    <div className="page">
      <div className="page-title">Python REPL</div>
      <div className="page-sub">Real Python running in your browser via Pyodide. No server. No limits.</div>
      <div className="card card-accent">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontSize: 11, color: 'var(--acc2)', fontFamily: 'var(--mono)' }}>INTERACTIVE CONSOLE</span>
          <span className={`py-pill ${pyReady ? 'py-ready' : 'py-loading'}`}>● {pyReady ? 'Python ready' : 'Loading...'}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {SNIPPETS.map(s => (
            <button key={s.label} className="btn btn-outline btn-sm" onClick={() => setCode(s.code)}>{s.label}</button>
          ))}
        </div>
        <textarea className="code-editor" style={{ minHeight: 200 }} value={code} onChange={e => setCode(e.target.value)} />
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button className="btn btn-green" onClick={handleRun} disabled={!pyReady}>▶ Run Code</button>
          <button className="btn btn-outline btn-sm" onClick={() => { setCode(''); setOut(null) }}>Clear</button>
        </div>
        {out && <div className={`output-box ${out.isErr ? 'output-err' : 'output-ok'}`} style={{ minHeight: 80 }}>{out.text}</div>}
      </div>
    </div>
  )
}

// ── RealLifePage ─────────────────────────────────────────────────────
export function RealLifePage() {
  const { pyReady, runCode } = usePyodide()
  const [form, setForm] = useState({ food:8000, transport:3000, ent:2000, edu:5000, health:1500, other:2500, income:50000 })
  const [results, setResults] = useState(null)

  async function analyze() {
    const { food,transport,ent,edu,health,other,income } = form
    const total = food+transport+ent+edu+health+other
    const code = `
categories = {'Food':${food},'Transport':${transport},'Entertainment':${ent},'Education':${edu},'Health':${health},'Other':${other}}
income = ${income}
total = sum(categories.values())
savings = income - total
rate = savings/income*100
print(f"Income:   ₹{income:>10,.0f}")
print(f"Expenses: ₹{total:>10,.0f}")
print(f"Savings:  ₹{savings:>10,.0f}")
print(f"Rate:     {rate:>9.1f}%")
print()
for cat,amt in sorted(categories.items(),key=lambda x:-x[1]):
    pct=amt/total*100
    bar='█'*int(pct/4)
    print(f"{cat:<15} ₹{amt:>8,.0f}  ({pct:.1f}%) {bar}")
`
    const { output, error } = await runCode(code)
    const cats = Object.entries({ Food:food,Transport:transport,Entertainment:ent,Education:edu,Health:health,Other:other })
    const maxV = Math.max(...cats.map(c=>c[1]))
    setResults({ text: error || output, isErr: !!error, cats, maxV, total, savings: income-total, rate: Math.round((income-total)/income*100), code })
  }

  return (
    <div className="page">
      <div className="page-title">Real Life Mode</div>
      <div className="page-sub">Enter your data. Get real insights from Python running in your browser.</div>
      <div className="card card-accent">
        <div style={{ fontSize: 11, color: 'var(--acc2)', fontFamily: 'var(--mono)', marginBottom: 12 }}>EXPENSE TRACKER</div>
        <div className="grid-2">
          {[['food','Food'],['transport','Transport'],['ent','Entertainment'],['edu','Education'],['health','Health'],['other','Other']].map(([k,l]) => (
            <div key={k}>
              <div style={{ fontSize: 9, color: 'var(--tx2)', fontFamily: 'var(--mono)', marginBottom: 4 }}>{l.toUpperCase()} (₹/month)</div>
              <input style={{ width:'100%', background:'var(--s2)', border:'1px solid var(--br)', borderRadius:7, padding:'9px 12px', color:'var(--tx)', fontFamily:'var(--sans)', fontSize:13, outline:'none' }}
                type="number" value={form[k]} onChange={e => setForm(f => ({...f, [k]: +e.target.value}))} />
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 9, color: 'var(--tx2)', fontFamily: 'var(--mono)', marginBottom: 4 }}>MONTHLY INCOME (₹)</div>
          <input style={{ width:'50%', background:'var(--s2)', border:'1px solid var(--br)', borderRadius:7, padding:'9px 12px', color:'var(--tx)', fontFamily:'var(--sans)', fontSize:13, outline:'none' }}
            type="number" value={form.income} onChange={e => setForm(f => ({...f, income: +e.target.value}))} />
        </div>
        <button className="btn btn-accent btn-sm" onClick={analyze} disabled={!pyReady}>
          {pyReady ? 'Analyze My Data →' : 'Loading Python...'}
        </button>
      </div>

      {results && (
        <>
          <div className={`card ${results.rate < 20 ? 'card-red' : 'card-green'}`}>
            <div style={{ fontSize: 9, color: results.rate < 20 ? 'var(--rd)' : 'var(--gr)', fontFamily: 'var(--mono)', marginBottom: 6 }}>◉ INSIGHT</div>
            <div style={{ fontSize: 13, marginBottom: 4 }}>
              {results.rate < 20
                ? `⚠ Savings rate ${results.rate}% — below recommended 30%. Expenses: ₹${results.total.toLocaleString('en-IN')}/month`
                : `✓ Savings rate ${results.rate}% — on track. Saving ₹${results.savings.toLocaleString('en-IN')}/month`}
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: 11, color: 'var(--tx2)', fontFamily: 'var(--mono)', marginBottom: 8 }}>PYTHON OUTPUT</div>
            <div className={`output-box ${results.isErr ? 'output-err' : 'output-ok'}`} style={{ display: 'block' }}>{results.text}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: 11, color: 'var(--tx2)', fontFamily: 'var(--mono)', marginBottom: 10 }}>VISUAL BREAKDOWN</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80 }}>
              {results.cats.map(([k,v], i) => {
                const colors = ['var(--acc)','var(--cy)','var(--pk)','var(--gr)','var(--am)','var(--tx2)']
                return (
                  <div key={k} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                    <div style={{ width:'100%', background:colors[i], height: Math.round(v/results.maxV*60)+4, borderRadius:'4px 4px 0 0', opacity:.85 }} title={`${k}: ₹${v.toLocaleString('en-IN')}`} />
                    <div style={{ fontSize:9, color:'var(--tx2)', fontFamily:'var(--mono)' }}>{k.slice(0,4)}</div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="card card-amber">
            <div style={{ fontSize: 11, color: 'var(--am)', fontFamily: 'var(--mono)', marginBottom: 8 }}>THE CODE THAT RAN</div>
            <pre className="code-block" style={{ fontSize: 11 }}>{results.code}</pre>
          </div>
        </>
      )}
    </div>
  )
}
