import { useState, useEffect } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'

// ── Tokens ────────────────────────────────────────────────
const C = {
  green:        '#1B6B3A',
  greenDark:    '#14522D',
  greenMid:     '#2E8A52',
  greenLight:   '#E8F3EC',
  greenPale:    '#F3FAF6',
  white:        '#FFFFFF',
  bg:           '#F5F7F6',
  gray50:       '#F0F3F2',
  gray100:      '#E4EAE7',
  gray200:      '#C8D4CE',
  gray400:      '#8AA098',
  gray500:      '#627C72',
  gray700:      '#2E4439',
  black:        '#0D2118',
  red:          '#B83232',
  redBg:        '#FDF0F0',
  redBorder:    '#F0C0C0',
  orange:       '#A84F10',
  orangeBg:     '#FDF5EE',
  orangeBorder: '#F0CEAF',
  yellow:       '#8A6200',
  yellowBg:     '#FDFAEE',
  yellowBorder: '#EDE0A0',
}

// ── SVG Icons (inline, no dependencies) ──────────────────
const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
)
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
)
const ChartIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
)
const AlertIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
)
const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)
const TrashIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
)
const EditIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
)
const DbIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/>
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>
)
const ArrowIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
  </svg>
)
const StatusDot = ({ color }) => (
  <span style={{ display:'inline-block', width:7, height:7, borderRadius:'50%', background: color, flexShrink:0 }}/>
)
const PredictIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 8v4l3 3"/>
  </svg>
)

// ── Badge ─────────────────────────────────────────────────
function Badge({ type, children }) {
  const map = {
    approved:      { bg: C.greenLight,   color: C.green,  border: C.gray200      },
    investigational:{ bg: C.yellowBg,   color: C.yellow, border: C.yellowBorder  },
    experimental:  { bg: C.gray50,      color: C.gray500,border: C.gray200       },
    withdrawn:     { bg: C.redBg,       color: C.red,    border: C.redBorder     },
    illicit:       { bg: C.redBg,       color: C.red,    border: C.redBorder     },
    major:         { bg: C.redBg,       color: C.red,    border: C.redBorder     },
    moderate:      { bg: C.orangeBg,    color: C.orange, border: C.orangeBorder  },
    minor:         { bg: C.yellowBg,    color: C.yellow, border: C.yellowBorder  },
  }
  const s = map[type] || map.experimental
  return (
    <span style={{
      display:'inline-flex', alignItems:'center',
      padding:'2px 8px', borderRadius:5,
      fontSize:'0.68rem', fontWeight:700,
      letterSpacing:'0.05em', textTransform:'uppercase',
      background: s.bg, color: s.color,
      border:`1px solid ${s.border}`,
      whiteSpace:'nowrap',
    }}>
      {children}
    </span>
  )
}

// ── Main App ──────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState('search')
  const [drugs, setDrugs]       = useState([])
  const [search, setSearch]     = useState('')
  const [selected, setSelected] = useState(null)
  const [interactions, setInteractions] = useState([])
  const [stats, setStats]       = useState([])
  const [msg, setMsg]           = useState(null)
  const [edit, setEdit]         = useState(null)
  const [newDrug, setNewDrug]   = useState({ drug_id:'', name:'', type:'', approval_status:'', molecular_weight:'' })
  const [totalCount, setTotalCount] = useState(0)
  const [prediction, setPrediction] = useState(null)
  const [predicting, setPredicting] = useState(false)
  const [predDrug1, setPredDrug1]   = useState('')
  const [predDrug2, setPredDrug2]   = useState('')

  const showMsg = (type, text) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3500)
  }

  const fetchDrugs = async () => {
    try {
      const r = await axios.get(`${API}/drugs?search=${search}`)
      setDrugs(r.data)
    } catch { showMsg('error', 'Could not reach the database.') }
  }

  const fetchInteractions = async (id) => {
    try {
      const r = await axios.get(`${API}/interactions/${id}`)
      setInteractions(r.data)
    } catch { setInteractions([]) }
  }

  const fetchStats = async () => {
    try { const r = await axios.get(`${API}/stats`); setStats(r.data) }
    catch {}
  }

  const fetchTotal = async () => {
    try {
      const r = await axios.get(`${API}/drugs?search=`)
      setTotalCount(r.data.length)
    } catch {}
  }

  useEffect(() => { fetchDrugs(); fetchTotal() }, [])
  useEffect(() => { if (tab === 'stats') fetchStats() }, [tab])

  const selectDrug = (d) => { setSelected(d); setEdit({...d}); fetchInteractions(d.drug_id) }

  const handleInsert = async () => {
    try {
      await axios.post(`${API}/drugs`, newDrug)
      showMsg('success', `${newDrug.name} added to the database.`)
      setNewDrug({ drug_id:'', name:'', type:'', approval_status:'', molecular_weight:'' })
      fetchDrugs()
    } catch { showMsg('error', 'Insert failed. Verify all required fields.') }
  }

  const handleUpdate = async () => {
    try {
      await axios.put(`${API}/drugs/${edit.drug_id}`, edit)
      showMsg('success', `${edit.name} updated successfully.`)
      fetchDrugs()
    } catch { showMsg('error', 'Update failed.') }
  }

  const handleDelete = async (id, name, e) => {
    e.stopPropagation()
    try {
      await axios.delete(`${API}/drugs/${id}`)
      showMsg('success', `${name} removed from the database.`)
      if (selected?.drug_id === id) { setSelected(null); setInteractions([]) }
      fetchDrugs()
    } catch { showMsg('error', 'Delete failed.') }
  }

  const handlePredict = async () => {
  if (!predDrug1 || !predDrug2) {
    showMsg('error', 'Please enter both Drug IDs.')
    return
  }
  setPredicting(true)
  setPrediction(null)
  try {
    const r = await axios.post(`${API}/predict`, {
      drug_id_1: predDrug1,
      drug_id_2: predDrug2
    })
    setPrediction(r.data)
  } catch (e) {
    showMsg('error', e.response?.data?.error || 'Prediction failed.')
  }
  setPredicting(false)
}

  // ── Severity sort order ───────────────────────────────
  const severityOrder = { major:0, moderate:1, minor:2 }
  const sortedInteractions = [...interactions].sort((a,b) =>
    (severityOrder[a.severity]??3) - (severityOrder[b.severity]??3)
  )

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { margin: 0; padding: 0; width: 100%; background: ${C.bg}; }
        body { background: ${C.bg}; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: ${C.gray50}; }
        ::-webkit-scrollbar-thumb { background: ${C.gray200}; border-radius: 10px; }
        input:focus { border-color: ${C.green} !important; outline: none; box-shadow: 0 0 0 3px ${C.greenLight}; }
        .row-hover:hover { background: ${C.gray50} !important; }
        .row-selected { background: ${C.greenPale} !important; }
        .btn-nav:hover { background: ${C.gray100} !important; }
        .btn-nav.active { background: ${C.white} !important; color: ${C.green} !important; box-shadow: 0 1px 3px rgba(0,0,0,0.09); }
        .btn-primary:hover { background: ${C.greenDark} !important; }
        .btn-delete:hover { background: ${C.redBg} !important; }
        .btn-save:hover { background: ${C.greenDark} !important; }
      `}</style>

      <div style={{ fontFamily:"'Plus Jakarta Sans', sans-serif", background: C.bg, minHeight:'100vh', color: C.black, fontSize:14 }}>

        {/* ── NAV ─────────────────────────────────────── */}
        <nav style={{
          background: C.white,
          borderBottom: `1px solid ${C.gray100}`,
          height: 54,
          display:'flex', alignItems:'center',
          justifyContent:'space-between',
          padding:'0 32px',
          position:'sticky', top:0, zIndex:100,
        }}>
          {/* Logo */}
          <div style={{ display:'flex', alignItems:'center', gap:9 }}>
            <div style={{
              width:30, height:30,
              background: C.green,
              borderRadius:7,
              display:'flex', alignItems:'center', justifyContent:'center',
              color: C.white,
            }}>
              <DbIcon/>
            </div>
            <div>
              <div style={{ fontWeight:800, fontSize:'0.95rem', color: C.black, letterSpacing:'-0.3px', lineHeight:1.1 }}>RxSentinel</div>
              <div style={{ fontSize:'0.6rem', color: C.gray400, fontWeight:500, letterSpacing:'0.07em', textTransform:'uppercase' }}>Drug Safety Intelligence</div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display:'flex', gap:2, background: C.gray50, borderRadius:8, padding:3, border:`1px solid ${C.gray100}` }}>
            {[
              { id:'search', label:'Search & Manage', icon:<SearchIcon/> },
              { id:'insert', label:'Add Drug',        icon:<PlusIcon/>   },
              { id:'stats',  label:'Analytics',       icon:<ChartIcon/>  },
              { id:'predict', label:'AI Prediction',   icon:<PredictIcon/> },
            ].map(t => (
              <button
                key={t.id}
                className={`btn-nav${tab===t.id?' active':''}`}
                onClick={() => setTab(t.id)}
                style={{
                  display:'flex', alignItems:'center', gap:6,
                  padding:'5px 14px', borderRadius:6, border:'none',
                  cursor:'pointer', fontFamily:'inherit',
                  fontWeight: tab===t.id ? 700 : 500,
                  fontSize:'0.8rem',
                  color: tab===t.id ? C.green : C.gray500,
                  background:'transparent',
                  transition:'all 0.12s',
                  letterSpacing:'-0.1px',
                }}
              >
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {/* Status */}
          <div style={{
            display:'flex', alignItems:'center', gap:6,
            fontSize:'0.75rem', fontWeight:600,
            color: C.green, background: C.greenLight,
            padding:'5px 12px', borderRadius:20,
            border:`1px solid ${C.gray200}`,
          }}>
            <StatusDot color={C.green}/>
            Database Connected
          </div>
        </nav>

        {/* ── HERO (search tab only) ───────────────────── */}
        {tab === 'search' && (
          <div style={{
            background:`linear-gradient(150deg, ${C.green} 0%, ${C.greenDark} 100%)`,
            padding:'28px 32px 24px',
            color: C.white,
            position:'relative', overflow:'hidden',
          }}>
            {/* Subtle grid overlay */}
            <div style={{
              position:'absolute', inset:0,
              backgroundImage:`linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
                               linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)`,
              backgroundSize:'32px 32px',
            }}/>
            <div style={{ position:'relative', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
              <div>
                <div style={{ fontSize:'0.65rem', fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'rgba(255,255,255,0.6)', marginBottom:8 }}>
                  Clinical Intelligence Platform
                </div>
                <div style={{ fontSize:'1.7rem', fontWeight:800, lineHeight:1.15, letterSpacing:'-1px', marginBottom:6 }}>
                  Drug Interaction<br/>Safety Intelligence
                </div>
                <div style={{ fontSize:'0.83rem', color:'rgba(255,255,255,0.7)', lineHeight:1.6 }}>
                  Search, analyze, and manage drug safety data across 19,000+ compounds.
                </div>
              </div>
              <div style={{ display:'flex', gap:28, alignItems:'center' }}>
                {[
                  { num: totalCount > 0 ? totalCount.toLocaleString() : drugs.length.toLocaleString(), label:'Drugs Indexed' },
                  { num:'2.9M+', label:'Interactions'    },
                  { num:'9',     label:'Database Tables' },
                ].map((s, i) => (
                  <div key={i} style={{ textAlign:'right' }}>
                    <div style={{ fontSize:'1.5rem', fontWeight:800, lineHeight:1, letterSpacing:'-1px' }}>{s.num}</div>
                    <div style={{ fontSize:'0.65rem', color:'rgba(255,255,255,0.6)', fontWeight:500, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:4 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── PAGE CONTENT ────────────────────────────── */}
        <div style={{ padding:'20px 32px' }}>

          {/* Alert */}
          {msg && (
            <div style={{
              display:'flex', alignItems:'center', gap:8,
              padding:'10px 14px', borderRadius:8, marginBottom:16,
              fontSize:'0.835rem', fontWeight:500,
              background: msg.type==='success' ? C.greenLight : C.redBg,
              color: msg.type==='success' ? C.green : C.red,
              border:`1px solid ${msg.type==='success' ? C.gray200 : C.redBorder}`,
            }}>
              {msg.type==='success' ? <CheckIcon/> : <AlertIcon/>}
              {msg.text}
            </div>
          )}

          {/* ══ SEARCH TAB ════════════════════════════════ */}
          {tab === 'search' && (
            <>
              {/* Search bar */}
              <div style={{ display:'flex', gap:8, marginBottom:16 }}>
                <div style={{ flex:1, position:'relative', display:'flex', alignItems:'center' }}>
                  <span style={{ position:'absolute', left:12, color: C.gray400, display:'flex', pointerEvents:'none' }}>
                    <SearchIcon/>
                  </span>
                  <input
                    style={{
                      width:'100%', padding:'9px 12px 9px 36px',
                      borderRadius:9, border:`1.5px solid ${C.gray200}`,
                      fontSize:'0.875rem', background: C.white,
                      color: C.black, fontFamily:'inherit',
                      transition:'border-color 0.15s, box-shadow 0.15s',
                    }}
                    placeholder="Search by drug name or ID..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => e.key==='Enter' && fetchDrugs()}
                  />
                </div>
                <button
                  className="btn-primary"
                  onClick={fetchDrugs}
                  style={{
                    display:'flex', alignItems:'center', gap:7,
                    padding:'9px 20px', background: C.green,
                    color: C.white, border:'none', borderRadius:9,
                    fontWeight:600, fontSize:'0.845rem',
                    cursor:'pointer', fontFamily:'inherit',
                    transition:'background 0.15s', whiteSpace:'nowrap',
                  }}
                >
                  <SearchIcon/> Search
                </button>
              </div>

              {/* Two column layout */}
              <div style={{ display:'grid', gridTemplateColumns:'minmax(0, 480px) minmax(0, 1fr)', gap:14, alignItems:'start' }}>

                {/* Left — Drug list */}
                <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                  {/* Card header */}
                  <div style={{
                    padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`,
                    display:'flex', alignItems:'center', justifyContent:'space-between',
                  }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>
                      <div style={{ width:24, height:24, background: C.greenLight, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color: C.green }}>
                        <DbIcon/>
                      </div>
                      Drug Database
                    </div>
                    <span style={{ fontSize:'0.7rem', fontWeight:600, color: C.gray500, background: C.gray50, padding:'2px 8px', borderRadius:5, border:`1px solid ${C.gray200}` }}>
                      {drugs.length} results
                    </span>
                  </div>

                  {drugs.length === 0 ? (
                    <div style={{ padding:'40px 20px', textAlign:'center', color: C.gray400 }}>
                      <div style={{ fontSize:'0.835rem', fontWeight:500 }}>No drugs found. Try a different search term.</div>
                    </div>
                  ) : (
                    <div style={{ maxHeight:'calc(100vh - 280px)', overflowY:'auto' }}>
                      <table style={{ width:'100%', borderCollapse:'collapse' }}>
                        <thead style={{ position:'sticky', top:0 }}>
                          <tr>
                            {['Drug ID','Name','Status',''].map(h => (
                              <th key={h} style={{
                                padding:'8px 12px', textAlign:'left',
                                fontSize:'0.66rem', fontWeight:700,
                                color: C.gray400, letterSpacing:'0.08em',
                                textTransform:'uppercase', background: C.gray50,
                                borderBottom:`1px solid ${C.gray100}`,
                              }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {drugs.map(d => (
                            <tr
                              key={d.drug_id}
                              className={`row-hover${selected?.drug_id===d.drug_id?' row-selected':''}`}
                              onClick={() => selectDrug(d)}
                              style={{ cursor:'pointer', background: selected?.drug_id===d.drug_id ? C.greenPale : C.white, transition:'background 0.1s' }}
                            >
                              <td style={{ padding:'9px 12px', fontFamily:'monospace', fontSize:'0.75rem', color: C.green, fontWeight:700 }}>{d.drug_id}</td>
                              <td style={{ padding:'9px 12px', fontSize:'0.835rem', fontWeight:600, color: C.black, maxWidth:140, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{d.name}</td>
                              <td style={{ padding:'9px 12px' }}><Badge type={d.approval_status}>{d.approval_status}</Badge></td>
                              <td style={{ padding:'9px 12px' }}>
                                <button
                                  className="btn-delete"
                                  onClick={e => handleDelete(d.drug_id, d.name, e)}
                                  style={{
                                    display:'inline-flex', alignItems:'center', gap:4,
                                    padding:'4px 9px', background:'transparent',
                                    color: C.red, border:`1px solid ${C.redBorder}`,
                                    borderRadius:6, fontSize:'0.72rem', fontWeight:600,
                                    cursor:'pointer', fontFamily:'inherit', transition:'background 0.12s',
                                  }}
                                >
                                  <TrashIcon/> Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Right — Detail panel */}
                <div>
                  {!selected ? (
                    <div style={{
                      background: C.white, borderRadius:10,
                      border:`1px solid ${C.gray100}`,
                      padding:'48px 24px', textAlign:'center', color: C.gray400,
                    }}>
                      <div style={{ width:40, height:40, background: C.gray50, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', border:`1px solid ${C.gray100}` }}>
                        <DbIcon/>
                      </div>
                      <div style={{ fontSize:'0.845rem', fontWeight:500 }}>Select a drug record to view its profile and interactions.</div>
                    </div>
                  ) : (
                    <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

                      {/* Drug profile */}
                      <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                        <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                          <div style={{ fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>{selected.name}</div>
                          <Badge type={selected.approval_status}>{selected.approval_status}</Badge>
                        </div>
                        <div style={{ padding:'14px' }}>
                          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))', gap:8, marginBottom: selected.description ? 12 : 0 }}>
                            {[
                              { label:'Drug ID',       value: selected.drug_id    },
                              { label:'Classification',value: selected.type       },
                              { label:'Mol. Weight',   value: selected.molecular_weight ? `${selected.molecular_weight} g/mol` : '—' },
                              { label:'Half Life',     value: selected.half_life || '—' },
                            ].map(item => (
                              <div key={item.label} style={{ background: C.gray50, borderRadius:7, padding:'8px 10px', border:`1px solid ${C.gray100}` }}>
                                <div style={{ fontSize:'0.62rem', fontWeight:700, color: C.gray400, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>{item.label}</div>
                                <div style={{ fontSize:'0.815rem', fontWeight:600, color: C.gray700, overflow:'hidden', textOverflow:'ellipsis', whiteSpace: item.label === 'Half Life' ? 'normal' : 'nowrap' }}>{item.value || '—'}</div>
                              </div>
                            ))}
                          </div>
                          {selected.description && (
                            <div style={{ fontSize:'0.805rem', color: C.gray500, lineHeight:1.6, background: C.gray50, borderRadius:7, padding:'9px 11px', border:`1px solid ${C.gray100}` }}>
                              {selected.description}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Edit record */}
                      <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                        <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, display:'flex', alignItems:'center', gap:7, fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>
                          <div style={{ width:24, height:24, background: C.greenLight, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color: C.green }}>
                            <EditIcon/>
                          </div>
                          Edit Record
                        </div>
                        <div style={{ padding:'12px 14px' }}>
                          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:8 }}>
                            {[
                              { key:'name',             label:'Drug Name'        },
                              { key:'type',             label:'Classification'   },
                              { key:'approval_status',  label:'Approval Status'  },
                              { key:'molecular_weight', label:'Molecular Weight' },
                            ].map(f => (
                              <div key={f.key}>
                                <label style={{ display:'block', fontSize:'0.65rem', fontWeight:700, color: C.gray500, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>{f.label}</label>
                                <input
                                  style={{ width:'100%', padding:'7px 10px', borderRadius:7, border:`1.5px solid ${C.gray200}`, fontSize:'0.835rem', background: C.white, color: C.black, fontFamily:'inherit' }}
                                  value={edit?.[f.key] || ''}
                                  onChange={e => setEdit({...edit, [f.key]: e.target.value})}
                                />
                              </div>
                            ))}
                          </div>
                          <button
                            className="btn-save"
                            onClick={handleUpdate}
                            style={{
                              width:'100%', padding:'8px', background: C.green,
                              color: C.white, border:'none', borderRadius:8,
                              fontWeight:700, fontSize:'0.835rem',
                              cursor:'pointer', fontFamily:'inherit',
                              transition:'background 0.15s',
                            }}
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>

                      {/* Interactions */}
                      <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                        <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:7, fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>
                            <div style={{ width:24, height:24, background: C.redBg, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color: C.red }}>
                              <AlertIcon/>
                            </div>
                            Known Drug Interactions
                          </div>
                          <span style={{
                            fontSize:'0.7rem', fontWeight:600, padding:'2px 8px', borderRadius:5,
                            background: interactions.length > 0 ? C.redBg : C.gray50,
                            color: interactions.length > 0 ? C.red : C.gray400,
                            border:`1px solid ${interactions.length > 0 ? C.redBorder : C.gray200}`,
                          }}>
                            {interactions.length} interactions
                          </span>
                        </div>
                        <div style={{ padding:'12px 14px', maxHeight:280, overflowY:'auto' }}>
                          {sortedInteractions.length === 0 ? (
                            <div style={{ textAlign:'center', padding:'20px', color: C.gray400, fontSize:'0.82rem' }}>
                              No documented interactions found for this drug.
                            </div>
                          ) : (
                            sortedInteractions.map(i => (
                              <div
                                key={i.interaction_id}
                                style={{
                                  borderRadius:8, padding:'10px 12px', marginBottom:8,
                                  background: i.severity==='major' ? C.redBg : i.severity==='moderate' ? C.orangeBg : C.yellowBg,
                                  border:`1px solid ${i.severity==='major' ? C.redBorder : i.severity==='moderate' ? C.orangeBorder : C.yellowBorder}`,
                                }}
                              >
                                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:5 }}>
                                  <div style={{ display:'flex', alignItems:'center', gap:6, fontWeight:700, fontSize:'0.835rem', color: C.black }}>
                                    <span>{i.drug1_name}</span>
                                    <span style={{ color: C.gray400, display:'flex' }}><ArrowIcon/></span>
                                    <span>{i.drug2_name}</span>
                                  </div>
                                  <Badge type={i.severity}>{i.severity}</Badge>
                                </div>
                                <div style={{ fontSize:'0.785rem', color: C.gray500, lineHeight:1.55 }}>{i.description}</div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ══ INSERT TAB ════════════════════════════════ */}
          {tab === 'insert' && (
            <div style={{ maxWidth:500, margin:'0 auto' }}>
              <div style={{ marginBottom:16 }}>
                <div style={{ fontSize:'1.1rem', fontWeight:800, color: C.black, letterSpacing:'-0.3px', marginBottom:3 }}>Add New Drug Record</div>
                <div style={{ fontSize:'0.82rem', color: C.gray400 }}>Insert a new compound into the RxSentinel database.</div>
              </div>
              <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, fontWeight:700, fontSize:'0.82rem', color: C.gray700, display:'flex', alignItems:'center', gap:7 }}>
                  <div style={{ width:24, height:24, background: C.greenLight, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color: C.green }}>
                    <PlusIcon/>
                  </div>
                  New Drug Entry
                </div>
                <div style={{ padding:'16px 14px' }}>
                  {[
                    { key:'drug_id',          label:'DrugBank ID',       placeholder:'e.g. DB00001'        },
                    { key:'name',             label:'Drug Name',         placeholder:'e.g. Acetaminophen'  },
                    { key:'type',             label:'Classification',    placeholder:'e.g. Small Molecule' },
                    { key:'approval_status',  label:'Approval Status',   placeholder:'e.g. approved'       },
                    { key:'molecular_weight', label:'Molecular Weight',  placeholder:'e.g. 151.16'         },
                  ].map(f => (
                    <div key={f.key} style={{ marginBottom:10 }}>
                      <label style={{ display:'block', fontSize:'0.65rem', fontWeight:700, color: C.gray500, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>{f.label}</label>
                      <input
                        style={{ width:'100%', padding:'8px 11px', borderRadius:7, border:`1.5px solid ${C.gray200}`, fontSize:'0.855rem', background: C.white, color: C.black, fontFamily:'inherit' }}
                        placeholder={f.placeholder}
                        value={newDrug[f.key]}
                        onChange={e => setNewDrug({...newDrug, [f.key]: e.target.value})}
                      />
                    </div>
                  ))}
                  <button
                    className="btn-save"
                    onClick={handleInsert}
                    style={{
                      width:'100%', padding:'9px', background: C.green,
                      color: C.white, border:'none', borderRadius:8,
                      fontWeight:700, fontSize:'0.855rem',
                      cursor:'pointer', fontFamily:'inherit',
                      marginTop:4, transition:'background 0.15s',
                    }}
                  >
                    Add to Database
                  </button>
                </div>
              </div>
            </div>
          )}

            

          {/* ══ STATS TAB ═════════════════════════════════ */}
          {tab === 'stats' && (
            <div>
              <div style={{ marginBottom:16 }}>
                <div style={{ fontSize:'1.1rem', fontWeight:800, color: C.black, letterSpacing:'-0.3px', marginBottom:3 }}>Database Analytics</div>
                <div style={{ fontSize:'0.82rem', color: C.gray400 }}>Aggregate statistics across the RxSentinel drug database.</div>
              </div>

              {/* Stat cards */}
              <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:16 }}>
                {[
                  { label:'Total Drugs',        value:'19,842',   icon:<DbIcon/>    },
                  { label:'Total Interactions', value:'2,911,156',icon:<AlertIcon/> },
                  { label:'Bio Entities',       value:'5,449',    icon:<ChartIcon/> },
                  { label:'Database Tables',    value:'9',        icon:<DbIcon/>    },
                ].map((s,i) => (
                  <div key={i} style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, padding:'14px 16px' }}>
                    <div style={{ width:32, height:32, background: C.greenLight, borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color: C.green, marginBottom:10 }}>
                      {s.icon}
                    </div>
                    <div style={{ fontSize:'1.4rem', fontWeight:800, color: C.black, letterSpacing:'-0.5px', lineHeight:1 }}>{s.value}</div>
                    <div style={{ fontSize:'0.72rem', color: C.gray400, fontWeight:500, marginTop:4 }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Approval status table */}
              <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden' }}>
                <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>
                  Drug Count by Approval Status
                </div>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr>
                      {['Approval Status','Count','Distribution'].map(h => (
                        <th key={h} style={{ padding:'8px 14px', textAlign:'left', fontSize:'0.66rem', fontWeight:700, color: C.gray400, letterSpacing:'0.08em', textTransform:'uppercase', background: C.gray50, borderBottom:`1px solid ${C.gray100}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map((s,i) => {
                      const total = stats.reduce((a,x) => a + parseInt(x.count), 0)
                      const pct   = Math.round((s.count/total)*100)
                      return (
                        <tr key={i} style={{ borderBottom:`1px solid ${C.gray50}` }}>
                          <td style={{ padding:'10px 14px' }}><Badge type={s.approval_status}>{s.approval_status}</Badge></td>
                          <td style={{ padding:'10px 14px', fontWeight:700, fontSize:'0.875rem', color: C.green }}>{parseInt(s.count).toLocaleString()}</td>
                          <td style={{ padding:'10px 14px' }}>
                            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                              <div style={{ flex:1, background: C.gray100, borderRadius:3, height:6, overflow:'hidden' }}>
                                <div style={{ width:`${pct}%`, background:`linear-gradient(90deg, ${C.green}, ${C.greenMid})`, height:'100%', borderRadius:3 }}/>
                              </div>
                              <span style={{ fontSize:'0.75rem', fontWeight:600, color: C.gray500, minWidth:32 }}>{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PREDICT TAB */}
          {tab === 'predict' && (
            <div style={{ maxWidth:640, margin:'0 auto' }}>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontSize:'1.1rem', fontWeight:800, color: C.black, letterSpacing:'-0.3px', marginBottom:3 }}>
                  AI Interaction Prediction
                </div>
                <div style={{ fontSize:'0.82rem', color: C.gray400 }}>
                  Enter two DrugBank IDs to predict their interaction probability using the trained Graph Neural Network.
                </div>
              </div>

              {/* Input card */}
              <div style={{ background: C.white, borderRadius:10, border:`1px solid ${C.gray100}`, overflow:'hidden', marginBottom:16 }}>
                <div style={{ padding:'11px 14px', borderBottom:`1px solid ${C.gray50}`, fontWeight:700, fontSize:'0.82rem', color: C.gray700, display:'flex', alignItems:'center', gap:7 }}>
                  <div style={{ width:24, height:24, background: C.greenLight, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color: C.green }}>
                    <PredictIcon/>
                  </div>
                  Drug Pair Input
                </div>
                <div style={{ padding:'16px 14px' }}>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 40px 1fr', gap:10, alignItems:'end', marginBottom:12 }}>
                    <div>
                      <label style={{ display:'block', fontSize:'0.65rem', fontWeight:700, color: C.gray500, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>
                        Drug 1 — DrugBank ID
                      </label>
                      <input
                        style={{ width:'100%', padding:'9px 11px', borderRadius:7, border:`1.5px solid ${C.gray200}`, fontSize:'0.875rem', background: C.white, color: C.black, fontFamily:'inherit' }}
                        placeholder="e.g. DB00001"
                        value={predDrug1}
                        onChange={e => setPredDrug1(e.target.value.trim())}
                      />
                    </div>
                    <div style={{ textAlign:'center', fontSize:'0.8rem', fontWeight:700, color: C.gray400, paddingBottom:8 }}>
                      vs
                    </div>
                    <div>
                      <label style={{ display:'block', fontSize:'0.65rem', fontWeight:700, color: C.gray500, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>
                        Drug 2 — DrugBank ID
                      </label>
                      <input
                        style={{ width:'100%', padding:'9px 11px', borderRadius:7, border:`1.5px solid ${C.gray200}`, fontSize:'0.875rem', background: C.white, color: C.black, fontFamily:'inherit' }}
                        placeholder="e.g. DB00002"
                        value={predDrug2}
                        onChange={e => setPredDrug2(e.target.value.trim())}
                      />
                    </div>
                  </div>
                  <button
                    className="btn-save"
                    onClick={handlePredict}
                    disabled={predicting}
                    style={{
                      width:'100%', padding:'10px', background: predicting ? C.gray400 : C.green,
                      color: C.white, border:'none', borderRadius:8,
                      fontWeight:700, fontSize:'0.875rem',
                      cursor: predicting ? 'not-allowed' : 'pointer',
                      fontFamily:'inherit', transition:'background 0.15s',
                    }}
                  >
                    {predicting ? 'Running GNN Model...' : 'Predict Interaction'}
                  </button>
                </div>
              </div>

              {/* Result card */}
              {prediction && (
                <div style={{
                  background: C.white, borderRadius:10, overflow:'hidden',
                  border:`1px solid ${
                    prediction.risk_level === 'High'     ? C.redBorder :
                    prediction.risk_level === 'Moderate' ? C.orangeBorder :
                    C.gray200
                  }`,
                }}>
                  <div style={{
                    padding:'11px 14px',
                    borderBottom:`1px solid ${C.gray100}`,
                    display:'flex', alignItems:'center', justifyContent:'space-between',
                  }}>
                    <div style={{ fontWeight:700, fontSize:'0.82rem', color: C.gray700 }}>Prediction Result</div>
                    <Badge type={
                      prediction.risk_level === 'High'     ? 'major'    :
                      prediction.risk_level === 'Moderate' ? 'moderate' : 'minor'
                    }>
                      {prediction.risk_level} Risk
                    </Badge>
                  </div>
                  <div style={{ padding:'20px 14px' }}>

                    {/* Probability bar */}
                    <div style={{ marginBottom:20 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:8 }}>
                        <span style={{ fontSize:'0.72rem', fontWeight:700, color: C.gray400, textTransform:'uppercase', letterSpacing:'0.07em' }}>
                          Interaction Probability
                        </span>
                        <span style={{ fontSize:'1.8rem', fontWeight:800, color:
                          prediction.risk_level === 'High'     ? C.red    :
                          prediction.risk_level === 'Moderate' ? C.orange : C.green,
                          letterSpacing:'-1px',
                        }}>
                          {prediction.percentage}
                        </span>
                      </div>
                      <div style={{ background: C.gray100, borderRadius:6, height:10, overflow:'hidden' }}>
                        <div style={{
                          width: prediction.percentage,
                          height:'100%', borderRadius:6,
                          background:
                            prediction.risk_level === 'High'     ? `linear-gradient(90deg, ${C.red}, #E05555)`    :
                            prediction.risk_level === 'Moderate' ? `linear-gradient(90deg, ${C.orange}, #D4814A)` :
                            `linear-gradient(90deg, ${C.green}, ${C.greenMid})`,
                          transition:'width 0.6s ease',
                        }}/>
                      </div>
                    </div>

                    {/* Drug pair */}
                    <div style={{ display:'grid', gridTemplateColumns:'1fr auto 1fr', gap:10, alignItems:'center', marginBottom:16 }}>
                      <div style={{ background: C.gray50, borderRadius:8, padding:'10px 12px', border:`1px solid ${C.gray100}` }}>
                        <div style={{ fontSize:'0.62rem', fontWeight:700, color: C.gray400, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>Drug 1</div>
                        <div style={{ fontFamily:'monospace', fontSize:'0.9rem', fontWeight:700, color: C.green }}>{prediction.drug_id_1}</div>
                      </div>
                      <div style={{ fontSize:'0.8rem', fontWeight:700, color: C.gray400, textAlign:'center' }}>vs</div>
                      <div style={{ background: C.gray50, borderRadius:8, padding:'10px 12px', border:`1px solid ${C.gray100}` }}>
                        <div style={{ fontSize:'0.62rem', fontWeight:700, color: C.gray400, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>Drug 2</div>
                        <div style={{ fontFamily:'monospace', fontSize:'0.9rem', fontWeight:700, color: C.green }}>{prediction.drug_id_2}</div>
                      </div>
                    </div>

                    {/* Interpretation */}
                    <div style={{
                      padding:'12px 14px', borderRadius:8, fontSize:'0.83rem', lineHeight:1.6,
                      background:
                        prediction.risk_level === 'High'     ? C.redBg    :
                        prediction.risk_level === 'Moderate' ? C.orangeBg : C.greenLight,
                      color:
                        prediction.risk_level === 'High'     ? C.red    :
                        prediction.risk_level === 'Moderate' ? C.orange : C.green,
                      border:`1px solid ${
                        prediction.risk_level === 'High'     ? C.redBorder    :
                        prediction.risk_level === 'Moderate' ? C.orangeBorder : C.gray200
                      }`,
                    }}>
                      {prediction.risk_level === 'High' &&
                        'The GNN model predicts a high probability of interaction between these two drugs. Clinical review is strongly recommended before co-administration.'}
                      {prediction.risk_level === 'Moderate' &&
                        'The GNN model predicts a moderate probability of interaction. Monitor closely if these drugs are co-administered.'}
                      {prediction.risk_level === 'Low' &&
                        'The GNN model predicts a low probability of interaction. These drugs are unlikely to interact based on their molecular and pharmacological profiles.'}
                    </div>

                    <div style={{ marginTop:12, fontSize:'0.72rem', color: C.gray400, textAlign:'center' }}>
                      This prediction is generated by a Graph Neural Network trained on DrugBank interaction data and is intended for research purposes only.
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}