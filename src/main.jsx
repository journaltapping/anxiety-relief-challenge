import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom'
import { CheckCircle2, ChevronLeft, LockKeyhole, PlayCircle, Headphones, BookOpen, Heart, Sparkles, Settings, Save, LogOut, Music2 } from 'lucide-react'
import defaultContent from './defaultContent.json'
import './styles.css'

const SECTION_META = [
  ['parentLearning','Parent Learning', BookOpen],
  ['parentReflection','Parent Reflection & Action', Heart],
  ['childLearning','Child / Teen Learning', Sparkles],
  ['somatic','Somatic Exercise', PlayCircle],
  ['evergreenTapping','Evergreen Journal Tapping', PlayCircle],
  ['meditationTapping','Meditation + Tapping', Headphones],
  ['frequencyMusic','Frequency Music', Music2],
  ['smallStep',"This Week's Small Step", CheckCircle2],
]

function useContent() {
  const [content, setContent] = useState(defaultContent)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    fetch('/api/content')
      .then(r => r.ok ? r.json() : defaultContent)
      .then(setContent)
      .catch(() => setContent(defaultContent))
      .finally(() => setLoading(false))
  }, [])
  return { content, loading }
}

function getProgress() {
  try { return JSON.parse(localStorage.getItem('challengeProgress') || '{}') } catch { return {} }
}
function setProgressValue(key, value) {
  const p = getProgress(); p[key] = value
  localStorage.setItem('challengeProgress', JSON.stringify(p))
  window.dispatchEvent(new Event('progress-update'))
}

function Layout({children}) {
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-mark">JTM</span>
        <span><strong>The Journal Tapping Method™</strong><small>Write It. Tap It. Release It.</small></span>
      </Link>
      <Link className="admin-link" to="/admin"><Settings size={18}/> Content Manager</Link>
    </header>
    {children}
    <footer>Educational support only. This challenge is not a substitute for medical or mental-health care.</footer>
  </div>
}

function Home() {
  const { content, loading } = useContent()
  const [progress, setProgress] = useState(getProgress())
  useEffect(() => {
    const fn = () => setProgress(getProgress())
    window.addEventListener('progress-update', fn)
    return () => window.removeEventListener('progress-update', fn)
  }, [])
  if (loading) return <Layout><div className="loading">Loading your challenge…</div></Layout>

  const completed = Object.values(progress).filter(Boolean).length
  const total = content.weeks.length
  return <Layout>
    <section className="hero">
      <div className="eyebrow">THE JOURNAL TAPPING METHOD™</div>
      <h1>{content.appTitle}</h1>
      <p className="hero-sub">{content.appSubtitle}</p>
      <div className="progress-wrap">
        <div className="progress-text"><span>Your progress</span><strong>{completed}/{total} weeks complete</strong></div>
        <div className="progress-bar"><span style={{width:`${total ? completed/total*100 : 0}%`}} /></div>
      </div>
    </section>
    <main className="container">
      <section className="welcome-card">
        <h2>{content.welcomeTitle}</h2>
        <p>{content.welcomeText}</p>
      </section>
      <div className="week-grid">
        {content.weeks.map((week) => {
          const done = !!progress[`week-${week.number}`]
          return <Link className={"week-card "+(done?'done':'')} to={`/week/${week.number}`} key={week.number}>
            <div className="week-number">WEEK {week.number}</div>
            <h3>{week.title}</h3>
            <p>{week.description}</p>
            <div className="week-status">{done ? <><CheckCircle2 size={18}/> Completed</> : <>Open week <span>→</span></>}</div>
          </Link>
        })}
      </div>
    </main>
  </Layout>
}

function Media({videoUrl, audioUrl}) {
  if (!videoUrl && !audioUrl) return null
  const embed = (url) => {
    if (!url) return null
    if (url.includes('youtube.com/watch')) return url.replace('watch?v=','embed/')
    if (url.includes('youtu.be/')) return url.replace('youtu.be/','youtube.com/embed/')
    if (url.includes('vimeo.com/')) return url.replace('vimeo.com/','player.vimeo.com/video/')
    return null
  }
  const embedUrl = embed(videoUrl)
  return <div className="media-block">
    {videoUrl && (embedUrl ? <iframe src={embedUrl} title="Lesson video" allowFullScreen /> : <a className="media-button" href={videoUrl} target="_blank" rel="noreferrer"><PlayCircle/> Watch video</a>)}
    {audioUrl && <audio controls src={audioUrl} preload="none" />}
  </div>
}

function WeekPage() {
  const { number } = useParams()
  const { content, loading } = useContent()
  const navigate = useNavigate()
  const [done, setDone] = useState(!!getProgress()[`week-${number}`])
  if (loading) return <Layout><div className="loading">Loading week…</div></Layout>
  const week = content.weeks.find(w => String(w.number) === String(number))
  if (!week) return <Layout><main className="container"><p>Week not found.</p></main></Layout>

  const toggleDone = () => {
    const next = !done
    setDone(next)
    setProgressValue(`week-${number}`, next)
  }

  return <Layout>
    <main className="container lesson-page">
      <button className="back-button" onClick={() => navigate('/')}><ChevronLeft size={18}/> Back to challenge</button>
      <div className="lesson-heading">
        <div className="eyebrow">WEEK {week.number}</div>
        <h1>{week.title}</h1>
        <p>{week.description}</p>
      </div>
      <div className="section-list">
        {SECTION_META.map(([key,label,Icon], idx) => {
          const section = week[key]
          if (!section) return null
          return <section className="lesson-section" key={key}>
            <div className="section-icon"><Icon size={22}/></div>
            <div className="section-content">
              <div className="section-kicker">{idx < 2 ? 'FOR THE PARENT' : idx === 2 ? 'FOR THE CHILD / TEEN' : 'PRACTICAL'}</div>
              <h2>{section.title || label}</h2>
              <div className="rich-text">{String(section.body || '').split('\n').map((p,i)=><p key={i}>{p}</p>)}</div>
              <Media videoUrl={section.videoUrl} audioUrl={section.audioUrl}/>
            </div>
          </section>
        })}
      </div>
      <button className={"complete-button "+(done?'complete':'')} onClick={toggleDone}>
        <CheckCircle2 size={20}/>{done ? 'Week completed' : 'Mark this week complete'}
      </button>
    </main>
  </Layout>
}

function Admin() {
  const [password, setPassword] = useState(sessionStorage.getItem('challengeAdminPassword') || '')
  const [authed, setAuthed] = useState(false)
  const [content, setContent] = useState(defaultContent)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async (pwd) => {
    setMessage('')
    const r = await fetch('/api/admin-content', {headers:{'x-admin-password':pwd}})
    const data = await r.json()
    if (!r.ok) throw new Error(data.error || 'Could not sign in')
    setContent(data); setAuthed(true); sessionStorage.setItem('challengeAdminPassword', pwd)
  }

  const login = async (e) => {
    e.preventDefault()
    try { await load(password) } catch (e) { setMessage(e.message) }
  }

  const updateTop = (key,value) => setContent(c => ({...c,[key]:value}))
  const updateWeek = (wi,key,value) => setContent(c => {
    const weeks=[...c.weeks]; weeks[wi]={...weeks[wi],[key]:value}; return {...c,weeks}
  })
  const updateSection = (wi,sectionKey,field,value) => setContent(c => {
    const weeks=[...c.weeks]; const w={...weeks[wi]}; w[sectionKey]={...w[sectionKey],[field]:value}; weeks[wi]=w; return {...c,weeks}
  })

  const save = async () => {
    setSaving(true); setMessage('')
    try {
      const r = await fetch('/api/admin-content', {
        method:'POST',
        headers:{'Content-Type':'application/json','x-admin-password':password},
        body:JSON.stringify(content)
      })
      const data=await r.json()
      if(!r.ok) throw new Error(data.error || 'Could not save')
      setMessage('Saved. Your public challenge has been updated.')
    } catch(e){ setMessage(e.message) } finally { setSaving(false) }
  }

  if (!authed) return <Layout>
    <main className="container admin-login">
      <div className="welcome-card">
        <div className="eyebrow">PRIVATE AREA</div>
        <h1>Content Manager</h1>
        <p>Use the admin password you set in Netlify to edit lessons, videos and audio links.</p>
        <form onSubmit={login}>
          <label>Admin password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
          <button className="primary-button">Open Content Manager</button>
          {message && <p className="form-message">{message}</p>}
        </form>
      </div>
    </main>
  </Layout>

  return <Layout>
    <main className="container admin-page">
      <div className="admin-toolbar">
        <div><div className="eyebrow">PRIVATE AREA</div><h1>Content Manager</h1></div>
        <div className="toolbar-buttons">
          <button className="secondary-button" onClick={()=>{sessionStorage.removeItem('challengeAdminPassword'); setAuthed(false)}}><LogOut size={17}/> Sign out</button>
          <button className="primary-button" onClick={save} disabled={saving}><Save size={17}/>{saving?'Saving…':'Save changes'}</button>
        </div>
      </div>
      {message && <div className="save-message">{message}</div>}

      <section className="admin-card">
        <h2>Main challenge page</h2>
        <label>Challenge title<input value={content.appTitle} onChange={e=>updateTop('appTitle',e.target.value)}/></label>
        <label>Subtitle<textarea value={content.appSubtitle} onChange={e=>updateTop('appSubtitle',e.target.value)}/></label>
        <label>Welcome heading<input value={content.welcomeTitle} onChange={e=>updateTop('welcomeTitle',e.target.value)}/></label>
        <label>Welcome text<textarea rows="4" value={content.welcomeText} onChange={e=>updateTop('welcomeText',e.target.value)}/></label>
      </section>

      {content.weeks.map((week,wi)=><details className="admin-week" key={week.number}>
        <summary><span>Week {week.number}</span><strong>{week.title}</strong></summary>
        <div className="admin-week-body">
          <label>Week title<input value={week.title} onChange={e=>updateWeek(wi,'title',e.target.value)}/></label>
          <label>Week description<textarea value={week.description} onChange={e=>updateWeek(wi,'description',e.target.value)}/></label>
          {SECTION_META.map(([key,label])=>{
            const s=week[key]||{}
            return <div className="admin-section" key={key}>
              <h3>{label}</h3>
              <label>Section heading<input value={s.title||''} onChange={e=>updateSection(wi,key,'title',e.target.value)}/></label>
              <label>Lesson text<textarea rows="9" value={s.body||''} onChange={e=>updateSection(wi,key,'body',e.target.value)}/></label>
              {['somatic','evergreenTapping','meditationTapping'].includes(key) && <label>Video URL<input placeholder="YouTube, Vimeo or video link" value={s.videoUrl||''} onChange={e=>updateSection(wi,key,'videoUrl',e.target.value)}/></label>}
              {['evergreenTapping','meditationTapping','frequencyMusic'].includes(key) && <label>Audio URL<input placeholder="Direct MP3/M4A/audio URL" value={s.audioUrl||''} onChange={e=>updateSection(wi,key,'audioUrl',e.target.value)}/></label>}
            </div>
          })}
        </div>
      </details>)}
      <div className="bottom-save"><button className="primary-button" onClick={save} disabled={saving}><Save size={17}/>{saving?'Saving…':'Save all changes'}</button></div>
    </main>
  </Layout>
}

function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/week/:number" element={<WeekPage/>}/>
    <Route path="/admin" element={<Admin/>}/>
  </Routes></BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App/>)
