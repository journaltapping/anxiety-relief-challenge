
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom'
import {
  CheckCircle2, ChevronLeft, PlayCircle, Headphones, BookOpen, Heart, Sparkles,
  Settings, Save, LogOut, Music2, Plus, Trash2, GripVertical, FileText,
  MoveUp, MoveDown
} from 'lucide-react'
import defaultContent from './defaultContent.json'
import './styles.css'

const BLOCK_TYPES = [
  {value:'lesson', label:'Lesson', icon:BookOpen},
  {value:'reflection', label:'Reflection / Worksheet', icon:Heart},
  {value:'somatic', label:'Somatic Exercise', icon:Sparkles},
  {value:'tapping', label:'Journal Tapping Session', icon:PlayCircle},
  {value:'meditation', label:'Meditation + Tapping', icon:Headphones},
  {value:'music', label:'Frequency Music', icon:Music2},
  {value:'action', label:'Weekly Small Step', icon:CheckCircle2},
  {value:'text', label:'Text / Notes', icon:FileText},
]

function normalizeContent(data) {
  if (!data || !Array.isArray(data.weeks)) return defaultContent
  if (data.weeks.length && !data.weeks[0].blocks) return defaultContent
  return data
}

function useContent() {
  const [content, setContent] = useState(defaultContent)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    fetch('/api/content')
      .then(r => r.ok ? r.json() : defaultContent)
      .then(d => setContent(normalizeContent(d)))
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
            <div className="week-status">
              {done ? <><CheckCircle2 size={18}/> Completed</> : <>Open week <span>→</span></>}
            </div>
          </Link>
        })}
      </div>
    </main>
  </Layout>
}

function LessonAudio({audioUrl}) {
  if (!audioUrl) return null
  return <div className="lesson-audio">
    <div className="lesson-audio-label"><Headphones size={20}/><span>Listen to this lesson</span></div>
    <audio controls src={audioUrl} preload="none" />
  </div>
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
    {videoUrl && (embedUrl
      ? <iframe src={embedUrl} title="Lesson video" allowFullScreen />
      : <a className="media-button" href={videoUrl} target="_blank" rel="noreferrer"><PlayCircle/> Watch video</a>)}
    {audioUrl && <audio controls src={audioUrl} preload="none" />}
  </div>
}

function blockMeta(block) {
  return BLOCK_TYPES.find(x => x.value === block.kind) || BLOCK_TYPES[0]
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
        {(week.blocks || []).map((block, idx) => {
          const meta = blockMeta(block)
          const Icon = meta.icon
          return <section className={"lesson-section audience-"+(block.audience||'both')} key={block.id || idx}>
            <div className="section-icon"><Icon size={22}/></div>
            <div className="section-content">
              <div className="section-kicker">
                {block.audience === 'parent' ? 'FOR THE PARENT' :
                 block.audience === 'child' ? 'FOR THE CHILD / TEEN' : 'FOR EVERYONE'}
              </div>
              <h2>{block.title || meta.label}</h2>
              <LessonAudio audioUrl={block.lessonAudioUrl}/>
              <div className="rich-text">
                {String(block.body || '').split('\n').map((p,i)=><p key={i}>{p}</p>)}
              </div>
              <Media videoUrl={block.videoUrl} audioUrl={block.audioUrl}/>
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

function newBlock(kind='lesson') {
  const meta = BLOCK_TYPES.find(x => x.value===kind) || BLOCK_TYPES[0]
  return {
    id: 'block-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),
    title: meta.label,
    kind,
    audience: kind === 'reflection' ? 'parent' : 'child',
    body:'',
    lessonAudioUrl:'',
    videoUrl:'',
    audioUrl:''
  }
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
    setContent(normalizeContent(data))
    setAuthed(true)
    sessionStorage.setItem('challengeAdminPassword', pwd)
  }

  const login = async (e) => {
    e.preventDefault()
    try { await load(password) } catch (e) { setMessage(e.message) }
  }

  const updateTop = (key,value) => setContent(c => ({...c,[key]:value}))
  const updateWeek = (wi,key,value) => setContent(c => {
    const weeks=[...c.weeks]
    weeks[wi]={...weeks[wi],[key]:value}
    return {...c,weeks}
  })
  const updateBlock = (wi,bi,field,value) => setContent(c => {
    const weeks=[...c.weeks]
    const week={...weeks[wi]}
    const blocks=[...(week.blocks||[])]
    blocks[bi]={...blocks[bi],[field]:value}
    week.blocks=blocks
    weeks[wi]=week
    return {...c,weeks}
  })
  const addBlock = (wi,kind='lesson') => setContent(c => {
    const weeks=[...c.weeks]
    const week={...weeks[wi]}
    week.blocks=[...(week.blocks||[]),newBlock(kind)]
    weeks[wi]=week
    return {...c,weeks}
  })
  const deleteBlock = (wi,bi) => setContent(c => {
    const weeks=[...c.weeks]
    const week={...weeks[wi]}
    const blocks=[...(week.blocks||[])]
    blocks.splice(bi,1)
    week.blocks=blocks
    weeks[wi]=week
    return {...c,weeks}
  })
  const moveBlock = (wi,bi,dir) => setContent(c => {
    const weeks=[...c.weeks]
    const week={...weeks[wi]}
    const blocks=[...(week.blocks||[])]
    const ni=bi+dir
    if (ni<0 || ni>=blocks.length) return c
    ;[blocks[bi],blocks[ni]]=[blocks[ni],blocks[bi]]
    week.blocks=blocks
    weeks[wi]=week
    return {...c,weeks}
  })

  const save = async () => {
    setSaving(true)
    setMessage('')
    try {
      const r = await fetch('/api/admin-content', {
        method:'POST',
        headers:{'Content-Type':'application/json','x-admin-password':password},
        body:JSON.stringify(content)
      })
      const data=await r.json()
      if(!r.ok) throw new Error(data.error || 'Could not save')
      setMessage('Saved. Your public challenge has been updated.')
    } catch(e) {
      setMessage(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (!authed) return <Layout>
    <main className="container admin-login">
      <div className="welcome-card">
        <div className="eyebrow">PRIVATE AREA</div>
        <h1>Content Manager</h1>
        <p>Use your Netlify admin password to edit lessons, lesson audio, videos and activity audio links.</p>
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
        <div>
          <div className="eyebrow">PRIVATE AREA</div>
          <h1>Content Manager</h1>
        </div>
        <div className="toolbar-buttons">
          <button className="secondary-button" onClick={()=>{
            sessionStorage.removeItem('challengeAdminPassword')
            setAuthed(false)
          }}><LogOut size={17}/> Sign out</button>
          <button className="primary-button" onClick={save} disabled={saving}>
            <Save size={17}/>{saving?'Saving…':'Save changes'}
          </button>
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

      {content.weeks.map((week,wi)=>
        <details className="admin-week" key={week.number}>
          <summary><span>Week {week.number}</span><strong>{week.title}</strong></summary>
          <div className="admin-week-body">
            <label>Week title<input value={week.title} onChange={e=>updateWeek(wi,'title',e.target.value)}/></label>
            <label>Week description<textarea value={week.description} onChange={e=>updateWeek(wi,'description',e.target.value)}/></label>

            <div className="admin-block-header">
              <div>
                <h3>Week content</h3>
                <p>Add as many lessons and practical sections as you need.</p>
              </div>
              <button className="primary-button" onClick={()=>addBlock(wi,'lesson')}>
                <Plus size={17}/> Add lesson
              </button>
            </div>

            {(week.blocks||[]).map((b,bi)=>{
              const meta=blockMeta(b)
              return <div className="admin-section flexible-block" key={b.id || bi}>
                <div className="block-topline">
                  <div className="drag-title">
                    <GripVertical size={18}/>
                    <strong>{bi+1}. {b.title || meta.label}</strong>
                  </div>
                  <div className="block-actions">
                    <button className="icon-button" onClick={()=>moveBlock(wi,bi,-1)} disabled={bi===0} title="Move up">
                      <MoveUp size={16}/>
                    </button>
                    <button className="icon-button" onClick={()=>moveBlock(wi,bi,1)} disabled={bi===(week.blocks||[]).length-1} title="Move down">
                      <MoveDown size={16}/>
                    </button>
                    <button className="icon-button danger" onClick={()=>deleteBlock(wi,bi)} title="Delete">
                      <Trash2 size={16}/>
                    </button>
                  </div>
                </div>

                <div className="field-grid">
                  <label>Type
                    <select value={b.kind||'lesson'} onChange={e=>updateBlock(wi,bi,'kind',e.target.value)}>
                      {BLOCK_TYPES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </label>
                  <label>Audience
                    <select value={b.audience||'parent'} onChange={e=>updateBlock(wi,bi,'audience',e.target.value)}>
                      <option value="parent">Parent</option>
                      <option value="child">Child / Teen</option>
                      <option value="both">Everyone</option>
                    </select>
                  </label>
                </div>

                <label>Section heading
                  <input value={b.title||''} onChange={e=>updateBlock(wi,bi,'title',e.target.value)}/>
                </label>

                <label className="lesson-audio-admin">Lesson audio — appears at the top
                  <input placeholder="Direct MP3/M4A/audio URL" value={b.lessonAudioUrl||''} onChange={e=>updateBlock(wi,bi,'lessonAudioUrl',e.target.value)}/>
                  <small>Optional. Add the spoken version of this lesson here. If left blank, no Listen to this lesson player will appear.</small>
                </label>

                <label>Lesson / section text
                  <textarea rows="10" value={b.body||''} onChange={e=>updateBlock(wi,bi,'body',e.target.value)}/>
                </label>

                <div className="field-grid">
                  <label>Video URL
                    <input placeholder="YouTube, Vimeo or video link" value={b.videoUrl||''} onChange={e=>updateBlock(wi,bi,'videoUrl',e.target.value)}/>
                  </label>
                  <label>Extra audio — appears after the text
                    <input placeholder="Meditation, tapping, music or other audio URL" value={b.audioUrl||''} onChange={e=>updateBlock(wi,bi,'audioUrl',e.target.value)}/>
                  </label>
                </div>
              </div>
            })}

            <div className="quick-add-row">
              <span>Quick add:</span>
              {[
                ['lesson','Lesson'],['reflection','Reflection'],['somatic','Somatic'],
                ['tapping','Tapping'],['meditation','Meditation'],['music','Music'],
                ['action','Small step'],['text','Text']
              ].map(([kind,label])=>
                <button key={kind} className="mini-add" onClick={()=>addBlock(wi,kind)}>
                  <Plus size={14}/>{label}
                </button>
              )}
            </div>
          </div>
        </details>
      )}

      <div className="bottom-save">
        <button className="primary-button" onClick={save} disabled={saving}>
          <Save size={17}/>{saving?'Saving…':'Save all changes'}
        </button>
      </div>
    </main>
  </Layout>
}

function App() {
  return <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/week/:number" element={<WeekPage/>}/>
      <Route path="/admin" element={<Admin/>}/>
    </Routes>
  </BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App/>)
