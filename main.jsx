
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom'
import {
  CheckCircle2, ChevronLeft, PlayCircle, Headphones, BookOpen, Heart, Sparkles,
  Settings, Save, LogOut, Music2, Plus, Trash2, GripVertical, FileText,
  MoveUp, MoveDown, UploadCloud, X, Film, Star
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


const PLAN_KEY = 'jtmPlanner8'
const STAR_TYPES = [
  {key:'tap', label:'Tapping session', hint:'Written method or Nova'},
  {key:'reg', label:'Regulation exercise', hint:'Bounce, shake, breathe, hum…'},
]
function dayKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0')
  return `${y}-${m}-${day}`
}
function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}
function emptyPlan() { return { start: dayKey(mondayOf(new Date())), days: {}, learn: {} } }
function getPlanner() {
  try {
    const p = JSON.parse(localStorage.getItem(PLAN_KEY) || '{}')
    // older saves held a single child planner at the top level
    const child = p.child || (p.days ? {start: p.start, days: p.days} : {})
    return { parent: {...emptyPlan(), ...(p.parent||{})}, child: {...emptyPlan(), ...child} }
  } catch { return { parent: emptyPlan(), child: emptyPlan() } }
}
function savePlanner(v) {
  try { localStorage.setItem(PLAN_KEY, JSON.stringify(v)) } catch {}
}

function KidsStars() {
  const [all, setAll] = useState(getPlanner())
  const [who, setWho] = useState('parent')
  const isParent = who === 'parent'
  const plan = all[who]
  const now = new Date()
  const todayKey = dayKey(now)
  const start = new Date(plan.start + 'T12:00:00')
  const dayAt = (w, i) => { const d = new Date(start); d.setDate(start.getDate() + w*7 + i); return d }
  const todayIndex = Math.floor((new Date(todayKey+'T12:00:00') - start) / 86400000)
  const currentWeekOf = (idx) => Math.min(7, Math.max(0, Math.floor(idx / 7)))
  const [week, setWeek] = useState(currentWeekOf(todayIndex))
  const [selected, setSelected] = useState(todayKey)
  const update = (next) => { const v = {...all, [who]: next}; setAll(v); savePlanner(v) }
  const switchWho = (w) => {
    const pl = all[w]; const st = new Date(pl.start + 'T12:00:00')
    const idx = Math.floor((new Date(todayKey+'T12:00:00') - st) / 86400000)
    setWho(w); setWeek(currentWeekOf(idx)); setSelected(todayKey)
  }
  const flip = (field, key) => {
    const cur = plan.days[selected] || {}
    update({...plan, days: {...plan.days, [selected]: {...cur, [field+key]: !cur[field+key]}}})
  }
  const flipLearn = () => update({...plan, learn: {...plan.learn, [week]: !plan.learn[week]}})
  const setStart = (value) => {
    if (!value) return
    const m = dayKey(mondayOf(new Date(value + 'T12:00:00')))
    update({...plan, start: m}); setWeek(0); setSelected(m)
  }
  const sel = plan.days[selected] || {}
  const selDate = new Date(selected + 'T12:00:00')
  const selLabel = selected === todayKey ? 'Today' : selDate.toLocaleDateString('en-GB',{weekday:'long', day:'numeric', month:'long'})
  const future = selected > todayKey
  const perWeek = isParent ? 15 : 14

  const weekStats = Array.from({length:8}, (_,w) => {
    let done = plan.learn[w] && isParent ? 1 : 0
    for (let i=0;i<7;i++) { const v = plan.days[dayKey(dayAt(w,i))] || {}
      done += (v.dtap?1:0)+(v.dreg?1:0) }
    return {done}
  })
  const total = weekStats.reduce((n,w)=>n+w.done,0)

  return <Layout>
    <main className="container stars-page">
      <Link className="nav-button" to="/"><ChevronLeft size={18}/> Back to the Challenge</Link>
      <section className="stars-card">
        <h1>My 8-Week Planner</h1>
        <div className="who-switch" role="tablist">
          <button className={isParent?'active':''} onClick={()=>switchWho('parent')}>Me (Parent)</button>
          <button className={!isParent?'active':''} onClick={()=>switchWho('child')}>My Child</button>
        </div>
        <p className="stars-intro">Plan your tapping and regulation exercises{isParent ? ', tick off each weekly lesson,' : ''} and tap a star when you've done them.</p>
        <label className="start-pick">{isParent ? 'My' : 'Their'} Week 1 starts on <input type="date" value={plan.start} onChange={e=>setStart(e.target.value)}/></label>

        <div className="week-tabs">
          {weekStats.map((w,i)=><button key={i} className={"week-tab "+(i===week?'active':'')} onClick={()=>{setWeek(i); setSelected(dayKey(dayAt(i,0)))}}>
            <span>Week {i+1}</span><small>{w.done} <Star size={12} fill="currentColor"/></small>
          </button>)}
        </div>

        {isParent && <button className={"learn-row "+(plan.learn[week]?'on':'')} onClick={flipLearn} aria-pressed={!!plan.learn[week]}>
          <Star size={40} strokeWidth={1.6} fill={plan.learn[week] ? 'currentColor' : 'none'}/>
          <span><strong>Week {week+1} learning module</strong><small>{plan.learn[week] ? 'Done. Well done!' : 'Tap when you have completed this week\'s learning'}</small></span>
        </button>}

        <div className="cal-grid cal-dow">
          {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <span key={d}>{d}</span>)}
        </div>
        <div className="cal-grid">
          {Array.from({length:7}, (_,i) => {
            const d = dayAt(week, i), k = dayKey(d), v = plan.days[k] || {}
            return <button key={k} onClick={()=>setSelected(k)}
              className={"cal-day plan-day "+(k===selected?'selected ':'')+(k===todayKey?'today ':'')+(v.dtap||v.dreg?'has':'')}
              aria-label={`${d.toDateString()}`}>
              <span className="cal-num">{d.getDate()}</span>
              <span className="cal-month">{d.toLocaleDateString('en-GB',{month:'short'})}</span>
              <span className="cal-stars">
                <Star size={20} className={v.dtap?'on':(v.ptap?'planned':'')} fill={v.dtap?'currentColor':'none'}/>
                <Star size={20} className={v.dreg?'on':(v.preg?'planned':'')} fill={v.dreg?'currentColor':'none'}/>
              </span>
            </button>
          })}
        </div>
        <p className="cal-key">Gold star = done &nbsp;·&nbsp; Navy outline = planned &nbsp;·&nbsp; First star = tapping &nbsp;·&nbsp; Second = regulation</p>

        <div className="day-panel">
          <h2>{selLabel}</h2>
          {STAR_TYPES.map(t => {
            const done = !!sel['d'+t.key], planned = !!sel['p'+t.key]
            return <div className="day-row" key={t.key}>
              <div className="day-row-text"><strong>{t.label}</strong><small>{t.hint}</small></div>
              <button className={"plan-toggle "+(planned?'on':'')} onClick={()=>flip('p',t.key)} aria-pressed={planned}>
                {planned ? 'Planned ✓' : 'Plan it'}
              </button>
              <button className={"star-button small "+(done?'on':'')} onClick={()=>flip('d',t.key)} aria-pressed={done} disabled={future} aria-label={'Done: '+t.label}>
                <Star size={44} strokeWidth={1.6} fill={done ? 'currentColor' : 'none'}/>
                <small>{done ? 'Done!' : 'Tap when done'}</small>
              </button>
            </div>
          })}
        </div>

        <h2 className="summary-title">{isParent ? 'My' : 'Their'} 8 weeks</h2>
        <div className="eight-weeks">
          {weekStats.map((w,i)=><div key={i} className="eight-week"><span>Week {i+1}</span>
            <div className="eight-bar"><i style={{width:`${Math.min(100,w.done/perWeek*100)}%`}}/></div><strong>{w.done}/{perWeek}</strong></div>)}
        </div>
        <p className="stars-total">Stars collected: <strong>{total}</strong> out of {perWeek*8}</p>
        <small className="stars-note">Your planner is saved on this device.</small>
      </section>
    </main>
  </Layout>
}

function Layout({children}) {
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-mark">JTM</span>
        <span><strong>The Journal Tapping Method™</strong><small>Write It. Tap It. Release It.</small></span>
      </Link>
      <span className="topbar-links"><Link className="stars-link" to="/stars"><Star size={18}/> My Planner</Link>
      <Link className="admin-link" to="/admin"><Settings size={18}/> Content Manager</Link></span>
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
      <Link className="stars-banner" to="/stars"><Star size={34} fill="currentColor"/><span><strong>My 8-Week Planner &amp; Stars</strong><small>Plan your tapping and regulation exercises, then tap a star when you've done them</small></span><span>→</span></Link>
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
  const isDirectVideo = (url) => {
    if (!url) return false
    return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) || url.includes('/video/upload/')
  }
  const embedUrl = embed(videoUrl)
  return <div className="media-block">
    {videoUrl && (embedUrl
      ? <iframe src={embedUrl} title="Lesson video" allowFullScreen />
      : isDirectVideo(videoUrl)
        ? <video controls src={videoUrl} preload="metadata" />
        : <a className="media-button" href={videoUrl} target="_blank" rel="noreferrer"><PlayCircle/> Watch video</a>)}
    {audioUrl && <audio controls src={audioUrl} preload="none" />}
  </div>
}

function blockMeta(block) {
  return BLOCK_TYPES.find(x => x.value === block.kind) || BLOCK_TYPES[0]
}

function actionLabel(kind) {
  return ({
    lesson:'Open lesson', reflection:'Open reflection', somatic:'Start exercise',
    tapping:'Open tapping session', meditation:'Open meditation', music:'Listen',
    action:'Open small step', text:'Open'
  })[kind] || 'Open'
}

function WeekPage() {
  const { number } = useParams()
  const { content, loading } = useContent()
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
    <main className="container lesson-page week-overview-page">
      <div className="page-nav"><Link className="nav-button" to="/"><ChevronLeft size={18}/> Return to Challenge Dashboard</Link></div>
      <div className="lesson-heading">
        <div className="eyebrow">WEEK {week.number}</div>
        <h1>{week.title}</h1>
        <p>{week.description}</p>
      </div>

      <div className="section-list overview-list">
        {(week.blocks || []).map((block, idx) => {
          const meta = blockMeta(block)
          const Icon = meta.icon
          const blockId = block.id || String(idx)
          return <Link className={"overview-card audience-"+(block.audience||'both')} to={`/week/${week.number}/item/${encodeURIComponent(blockId)}`} key={blockId}>
            <div className="section-icon"><Icon size={22}/></div>
            <div className="overview-card-content">
              <div className="section-kicker">
                {block.audience === 'parent' ? 'FOR THE PARENT' :
                 block.audience === 'child' ? 'FOR THE CHILD / TEEN' : 'FOR EVERYONE'}
              </div>
              <h2>{block.title || meta.label}</h2>
              <span className="open-item">{actionLabel(block.kind)} <span>→</span></span>
            </div>
          </Link>
        })}
      </div>

      <button className={"complete-button "+(done?'complete':'')} onClick={toggleDone}>
        <CheckCircle2 size={20}/>{done ? 'Week completed' : 'Mark this week complete'}
      </button>
    </main>
  </Layout>
}

function ItemPage() {
  const { number, blockId } = useParams()
  const { content, loading } = useContent()
  if (loading) return <Layout><div className="loading">Loading…</div></Layout>
  const week = content.weeks.find(w => String(w.number) === String(number))
  if (!week) return <Layout><main className="container"><p>Week not found.</p></main></Layout>
  const decoded = decodeURIComponent(blockId || '')
  const blocks = week.blocks || []
  let block = blocks.find(b => String(b.id) === decoded)
  if (!block && /^\d+$/.test(decoded)) block = blocks[Number(decoded)]
  if (!block) return <Layout><main className="container"><p>Lesson not found.</p></main></Layout>
  const meta = blockMeta(block)
  const Icon = meta.icon

  const Navigation = () => <div className="page-nav item-nav">
    <Link className="nav-button" to={`/week/${week.number}`}><ChevronLeft size={18}/> Back to Week {week.number}</Link>
    <Link className="nav-button dashboard-nav" to="/">Return to Challenge Dashboard</Link>
  </div>

  return <Layout>
    <main className="container lesson-page item-page">
      <Navigation/>
      <section className={"lesson-section individual-item audience-"+(block.audience||'both')}>
        <div className="section-icon"><Icon size={22}/></div>
        <div className="section-content">
          <div className="section-kicker">
            {block.audience === 'parent' ? 'FOR THE PARENT' :
             block.audience === 'child' ? 'FOR THE CHILD / TEEN' : 'FOR EVERYONE'}
          </div>
          <h1>{block.title || meta.label}</h1>
          <LessonAudio audioUrl={block.lessonAudioUrl}/>
          <div className="rich-text">
            {String(block.body || '').split('\n').map((p,i)=><p key={i}>{p}</p>)}
          </div>
          <Media videoUrl={block.videoUrl} audioUrl={block.audioUrl}/>
        </div>
      </section>
      <Navigation/>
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


function UploadField({label, help, accept, value, onChange, password, kind='media'}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const uploadFile = async (file) => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const signResponse = await fetch('/api/media-upload', {
        method: 'POST',
        headers: {'Content-Type':'application/json','x-admin-password': password},
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
          size: file.size,
          kind
        })
      })
      const signed = await signResponse.json()
      if (!signResponse.ok) throw new Error(signed.error || 'Media uploads are not configured yet.')

      const uploadResponse = await fetch(signed.uploadUrl, {
        method: 'PUT',
        headers: {'Content-Type': file.type || 'application/octet-stream'},
        body: file
      })
      if (!uploadResponse.ok) throw new Error('The file could not be uploaded to Cloudflare R2.')
      onChange(signed.mediaUrl)
    } catch (e) {
      setError(e.message || 'The file could not be uploaded.')
    } finally {
      setUploading(false)
    }
  }

  return <div className="upload-field">
    <label>{label}</label>
    {value ? <div className="uploaded-media-card">
      <div className="uploaded-media-info">
        {kind === 'video' ? <Film size={18}/> : <Headphones size={18}/>}
        <div><strong>File connected</strong><small>{value}</small></div>
      </div>
      <button type="button" className="icon-button danger" onClick={()=>onChange('')} title="Remove file"><X size={16}/></button>
    </div> : null}
    <div className="upload-actions">
      <label className="upload-button">
        <UploadCloud size={17}/>{uploading ? 'Uploading…' : value ? 'Replace file' : 'Choose file to upload'}
        <input type="file" accept={accept} disabled={uploading} onChange={e=>uploadFile(e.target.files?.[0])}/>
      </label>
      <span className="or-text">or paste a URL</span>
    </div>
    <input className="url-fallback" placeholder={kind === 'video' ? 'YouTube, Vimeo or direct video URL' : 'Direct audio URL'} value={value||''} onChange={e=>onChange(e.target.value)}/>
    {help && <small className="field-help">{help}</small>}
    {error && <div className="upload-error">{error}</div>}
  </div>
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
  const addParentLesson = (wi) => {
    setContent(prev => ({
      ...prev,
      weeks: prev.weeks.map((week, index) => {
        if (index !== wi) return week

        const blocks = [...(week.blocks || [])]
        const lesson = {
          ...newBlock('lesson'),
          audience: 'parent',
          title: 'Parent Learning — New Lesson'
        }

        // Add directly after the last existing parent lesson. If there are
        // no parent lessons yet, place it at the start of the week's content.
        let insertAt = -1
        blocks.forEach((block, blockIndex) => {
          if ((block.kind || 'lesson') === 'lesson' && (block.audience || 'parent') === 'parent') {
            insertAt = blockIndex
          }
        })

        blocks.splice(insertAt + 1, 0, lesson)
        return { ...week, blocks }
      })
    }))
  }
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
        <p>Use your Netlify admin password to edit lessons and upload lesson audio, videos, meditations, tapping sessions and other media.</p>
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
              <button type="button" className="primary-button" onClick={()=>addParentLesson(wi)}>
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

                <UploadField
                  label="Lesson audio — appears at the top"
                  help="Optional. Upload the spoken version of this lesson. It will appear as ‘Listen to this lesson’ before the written text."
                  accept="audio/*,.mp3,.m4a,.wav,.aac"
                  value={b.lessonAudioUrl||''}
                  onChange={value=>updateBlock(wi,bi,'lessonAudioUrl',value)}
                  password={password}
                  kind="audio"
                />

                <label>Lesson / section text
                  <textarea rows="10" value={b.body||''} onChange={e=>updateBlock(wi,bi,'body',e.target.value)}/>
                </label>

                <div className="media-upload-grid">
                  <UploadField
                    label="Video — appears after the text"
                    help="Upload a video file directly, or paste a YouTube, Vimeo or direct video URL."
                    accept="video/*,.mp4,.mov,.m4v,.webm"
                    value={b.videoUrl||''}
                    onChange={value=>updateBlock(wi,bi,'videoUrl',value)}
                    password={password}
                    kind="video"
                  />
                  <UploadField
                    label="Extra audio — appears after the text"
                    help="For meditations, tapping sessions, somatic practices, frequency music or any other supporting audio."
                    accept="audio/*,.mp3,.m4a,.wav,.aac"
                    value={b.audioUrl||''}
                    onChange={value=>updateBlock(wi,bi,'audioUrl',value)}
                    password={password}
                    kind="audio"
                  />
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
      <Route path="/week/:number/item/:blockId" element={<ItemPage/>}/>
      <Route path="/stars" element={<KidsStars/>}/>
      <Route path="/admin" element={<Admin/>}/>
    </Routes>
  </BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App/>)
