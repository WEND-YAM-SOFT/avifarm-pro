import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import Login from './Login'

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const today = new Date(); today.setHours(0,0,0,0)
function daysUntil(d) { const x = new Date(d); x.setHours(0,0,0,0); return Math.round((x-today)/86400000) }
function prixParType(cfg, type) { return type==='Démarrage'?cfg.prixDemarrage:type==='Croissance'?cfg.prixCroissance:type==='Finition'?cfg.prixFinition:0 }
function coutAlim(cfg, alim) { return alim.reduce((s,a)=>s+a.quantite*prixParType(cfg,a.type),0) }
function alertColor(days) {
  if (days<0)  return { bg:'#fee2e2', text:'#be123c', icon:'🚨' }
  if (days===0) return { bg:'#fff7ed', text:'#c2410c', icon:'⚠️' }
  if (days<=3)  return { bg:'#fef9c3', text:'#92400e', icon:'🔔' }
  return { bg:'#dbeafe', text:'#1d4ed8', icon:'📅' }
}

const TABS = ['Dashboard','Alimentation','Prophylaxie','Mortalité','Prise de poids','Ventes & Dépenses','Configuration','Admin']
const ICONS = { Dashboard:'🏠', Alimentation:'🌾', Prophylaxie:'💉', Mortalité:'📉', 'Prise de poids':'⚖️', 'Ventes & Dépenses':'💰', Configuration:'⚙️', Admin:'👑' }

const DEFAULT_CONFIG = { prixDemarrage:300, prixCroissance:280, prixFinition:260 }
const EMPTY_BANDE = (id, nom) => ({
  id, nom, lot:'', dateEntree:'', effectifInitial:0, mortalite:0, ageJours:0, statut:'active',
  alimentation:[], prophylaxie:[], ventes:[], depenses:[], mortalites:[], pesees:[], prochainePesee:'',
  historique:[], // archived cycles
})

const DEFAULT_BANDES = [
  { id:1, nom:'Bande A', lot:'Lot 2024-01', dateEntree:'2024-03-01', effectifInitial:2000, mortalite:42, ageJours:38, statut:'active',
    alimentation:[{date:'2024-04-05',type:'Démarrage',quantite:120},{date:'2024-04-06',type:'Croissance',quantite:160}],
    prophylaxie:[
      {date:'2024-03-02',acte:'Newcastle (vaccin)',produit:'Lasota',dose:'2000 doses',cout:12000,statut:'fait'},
      {date:'2026-05-07',acte:'Rappel Newcastle',produit:'Lasota',dose:'2000 doses',cout:12000,statut:'planifié'},
    ],
    ventes:[{date:'2024-04-01',quantite:200,prixUnit:2800,acheteur:'Marché central'}],
    depenses:[{date:'2024-03-01',categorie:'Poussins',montant:600000},{date:'2024-03-01',categorie:'Litière',montant:45000}],
    mortalites:[{date:'2024-03-05',nombre:8,cause:'Stress transport'},{date:'2024-03-14',nombre:15,cause:'Maladie respiratoire'}],
    pesees:[{semaine:1,date:'2024-03-08',poidsMoyen:180,objectif:170},{semaine:2,date:'2024-03-15',poidsMoyen:410,objectif:400}],
    prochainePesee:'2026-05-13', historique:[],
  },
  { id:2, nom:'Bande B', lot:'Lot 2024-02', dateEntree:'2024-03-20', effectifInitial:1500, mortalite:18, ageJours:19, statut:'active',
    alimentation:[{date:'2024-04-06',type:'Démarrage',quantite:80}],
    prophylaxie:[{date:'2026-05-10',acte:'Gumboro (vaccin)',produit:'Bursine',dose:'1500 doses',cout:10500,statut:'planifié'}],
    ventes:[], depenses:[{date:'2024-03-20',categorie:'Poussins',montant:450000}],
    mortalites:[{date:'2024-03-22',nombre:10,cause:'Stress transport'}],
    pesees:[{semaine:1,date:'2024-03-27',poidsMoyen:165,objectif:170}],
    prochainePesee:'2026-05-10', historique:[],
  },
]

// ─── UI ATOMS ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color, icon }) {
  return (
    <div style={{ background:'#fff', border:`2px solid ${color}22`, borderRadius:14, padding:'16px 18px', display:'flex', flexDirection:'column', gap:3, position:'relative', overflow:'hidden', boxShadow:`0 2px 10px ${color}11` }}>
      <div style={{ position:'absolute', top:8, right:12, fontSize:24, opacity:0.13 }}>{icon}</div>
      <span style={{ fontSize:10, fontWeight:700, color:'#94a3b8', letterSpacing:1, textTransform:'uppercase' }}>{label}</span>
      <span style={{ fontSize:26, fontWeight:800, color, fontFamily:"'Playfair Display', serif", lineHeight:1.1 }}>{value}</span>
      {sub && <span style={{ fontSize:11, color:'#64748b' }}>{sub}</span>}
    </div>
  )
}
function Badge({ children, color='#e2e8f0', textColor='#475569' }) {
  return <span style={{ background:color, color:textColor, borderRadius:99, padding:'2px 9px', fontSize:11, fontWeight:700, display:'inline-block' }}>{children}</span>
}
function ProgressBar({ value, max, color }) {
  return (
    <div style={{ background:'#f1f5f9', borderRadius:99, height:7, overflow:'hidden' }}>
      <div style={{ width:`${Math.min(100,Math.round((value/max)*100))}%`, background:color, height:'100%', borderRadius:99, transition:'width 0.5s' }} />
    </div>
  )
}
const btnStyle = (bg, small) => ({ background:bg, color:bg==='#e2e8f0'?'#475569':bg==='#fff0f0'?'#dc2626':'#fff', border:bg==='#fff0f0'?'1.5px solid #fca5a5':'none', borderRadius:9, padding:small?'5px 11px':'9px 18px', fontWeight:700, fontSize:small?11:13, cursor:'pointer' })
const iStyle = { padding:'6px 9px', borderRadius:7, border:'1.5px solid #6ee7a0', fontSize:12, fontFamily:'inherit', outline:'none', background:'#f0fdf4', width:'100%', boxSizing:'border-box' }
const inputStyle = { width:'100%', padding:'9px 13px', borderRadius:9, border:'1.5px solid #e2e8f0', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }

// ─── EDITABLE TABLE ───────────────────────────────────────────────────────────
function EditableTable({ headers, columns, rows, editingRow, editDraft, onEdit, onSave, onDelete, onCancel, empty, addButton, canEdit=true }) {
  return (
    <div style={{ background:'#fff', borderRadius:14, border:'1.5px solid #e2e8f0', overflow:'hidden' }}>
      {addButton && <div style={{ padding:'10px 14px', borderBottom:'1px solid #f1f5f9', display:'flex', gap:8 }}>{addButton}</div>}
      <div style={{ overflowX:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12, minWidth:380 }}>
          <thead>
            <tr style={{ background:'#f8fafc' }}>
              {headers.map(h=><th key={h} style={{ padding:'9px 12px', textAlign:'left', fontWeight:700, color:'#64748b', fontSize:10, letterSpacing:0.5, textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>)}
              {canEdit && <th style={{ padding:'9px 12px', textAlign:'center', fontWeight:700, color:'#64748b', fontSize:10, textTransform:'uppercase' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length===0
              ? <tr><td colSpan={headers.length+(canEdit?1:0)} style={{ padding:18, color:'#94a3b8', textAlign:'center' }}>{empty||'Aucune donnée'}</td></tr>
              : rows.map((row,i) => (
                <tr key={i} style={{ borderTop:'1px solid #f1f5f9', background:editingRow===i?'#f0fdf4':i%2===0?'#fff':'#fafbfc', transition:'background 0.2s' }}>
                  {editingRow===i
                    ? columns.map((col,j)=>(
                      <td key={j} style={{ padding:'7px 10px' }}>
                        {col.type==='select'
                          ? <select value={editDraft[col.key]??''} onChange={e=>onEdit({...editDraft,[col.key]:e.target.value})} style={iStyle}>
                              {col.options.map(o=><option key={o}>{o}</option>)}
                            </select>
                          : <input type={col.type||'text'} value={editDraft[col.key]??''} onChange={e=>onEdit({...editDraft,[col.key]:e.target.value})} style={iStyle} />
                        }
                      </td>
                    ))
                    : columns.map((col,j)=>(
                      <td key={j} style={{ padding:'9px 12px', color:'#1e293b' }}>
                        {col.render?col.render(row):row[col.key]}
                      </td>
                    ))
                  }
                  {canEdit && (
                    <td style={{ padding:'7px 10px', textAlign:'center', whiteSpace:'nowrap' }}>
                      {editingRow===i
                        ? <><button onClick={()=>onSave(i,editDraft)} style={{...btnStyle('#16a34a',true),marginRight:4}}>✓ Sauver</button><button onClick={onCancel} style={btnStyle('#e2e8f0',true)}>✕</button></>
                        : <><button onClick={()=>onEdit(i)} style={{...btnStyle('#e2e8f0',true),marginRight:4}}>✏️</button><button onClick={()=>onDelete(i)} style={btnStyle('#fff0f0',true)}>🗑</button></>
                      }
                    </td>
                  )}
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
const modalConfigs = {
  alimentation: { title:'➕ Nouvelle entrée alimentation', fields:[{key:'date',label:'Date',type:'date'},{key:'type',label:'Type',type:'select',options:['Démarrage','Croissance','Finition']},{key:'quantite',label:'Quantité (kg)',type:'number'}] },
  prophylaxie:  { title:'➕ Nouvel acte sanitaire',       fields:[{key:'date',label:'Date',type:'date'},{key:'acte',label:'Acte',type:'text'},{key:'produit',label:'Produit',type:'text'},{key:'dose',label:'Dose',type:'text'},{key:'cout',label:'Coût (FCFA)',type:'number'},{key:'statut',label:'Statut',type:'select',options:['fait','planifié']}] },
  mortalite:    { title:'➕ Déclarer une mortalité',       fields:[{key:'date',label:'Date',type:'date'},{key:'nombre',label:'Nombre de morts',type:'number'},{key:'cause',label:'Cause',type:'text'}] },
  vente:        { title:'➕ Enregistrer une vente',        fields:[{key:'date',label:'Date',type:'date'},{key:'quantite',label:'Quantité',type:'number'},{key:'prixUnit',label:'Prix unitaire (FCFA)',type:'number'},{key:'acheteur',label:'Acheteur',type:'text'}] },
  depense:      { title:'➕ Enregistrer une dépense',      fields:[{key:'date',label:'Date',type:'date'},{key:'categorie',label:'Catégorie',type:'select',options:['Poussins','Aliment','Médicaments','Litière','Main d\'œuvre','Transport','Autre']},{key:'montant',label:'Montant (FCFA)',type:'number'}] },
  pesee:        { title:'⚖️ Nouvelle prise de poids',      fields:[{key:'date',label:'Date',type:'date'},{key:'semaine',label:'Semaine',type:'number'},{key:'poidsMoyen',label:'Poids moyen (g)',type:'number'},{key:'objectif',label:'Objectif (g)',type:'number'}] },
}

function Modal({ type, formData, setFormData, onSave, onClose, config }) {
  const cfg = modalConfigs[type]
  return (
    <div style={{ position:'fixed', inset:0, background:'#0008', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:18, padding:24, width:'100%', maxWidth:400, boxShadow:'0 24px 64px #0005' }}>
        <div style={{ fontWeight:800, fontSize:15, marginBottom:16, color:'#1e293b' }}>{cfg.title}</div>
        {type==='alimentation' && formData.type && formData.quantite && (
          <div style={{ background:'#f0fdf4', borderRadius:10, padding:'10px 14px', marginBottom:14, border:'1.5px solid #bbf7d0' }}>
            <span style={{ fontSize:12, color:'#065f46' }}>💡 Coût : <b>{(Number(formData.quantite)*prixParType(config,formData.type)).toLocaleString()} FCFA</b></span>
          </div>
        )}
        {cfg.fields.map(f=>(
          <div key={f.key} style={{ marginBottom:11 }}>
            <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>{f.label}</label>
            {f.type==='select'
              ? <select value={formData[f.key]||''} onChange={e=>setFormData(p=>({...p,[f.key]:e.target.value}))} style={inputStyle}>
                  <option value=''>Choisir...</option>
                  {f.options.map(o=><option key={o}>{o}</option>)}
                </select>
              : <input type={f.type} value={formData[f.key]||''} onChange={e=>setFormData(p=>({...p,[f.key]:e.target.value}))} style={inputStyle} />
            }
          </div>
        ))}
        <div style={{ display:'flex', gap:8, marginTop:16 }}>
          <button onClick={onSave} style={btnStyle('#14291e')}>Enregistrer</button>
          <button onClick={onClose} style={btnStyle('#e2e8f0')}>Annuler</button>
        </div>
      </div>
    </div>
  )
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession]   = useState(null)
  const [userRole, setUserRole] = useState('user') // 'admin' | 'user'
  const [userName, setUserName] = useState('')
  const [authLoading, setAuthLoading] = useState(true)

  const [tab, setTab]           = useState('Dashboard')
  const [bandes, setBandes]     = useState(DEFAULT_BANDES)
  const [selBande, setSelBande] = useState(0)
  const [config, setConfig]     = useState(DEFAULT_CONFIG)
  const [configDraft, setConfigDraft] = useState(DEFAULT_CONFIG)
  const [showModal, setShowModal] = useState(null)
  const [formData, setFormData] = useState({})
  const [configSaved, setConfigSaved] = useState(false)
  const [editState, setEditState] = useState({})

  // Clôture & historique
  const [showCloture, setShowCloture]       = useState(false)
  const [clotureForm, setClotureForm]       = useState({ dateFin:"", lot:"", effectifInitial:"", dateEntree:"" })
  const [showHistorique, setShowHistorique] = useState(false)
  const [selectedCycle, setSelectedCycle]   = useState(null)
  const [showChangePwd, setShowChangePwd]   = useState(false)
  const [pwdForm, setPwdForm]               = useState({ current:'', next:'', confirm:'' })
  const [pwdError, setPwdError]             = useState('')
  const [pwdSuccess, setPwdSuccess]         = useState('')
  const [pwdLoading, setPwdLoading]         = useState(false)

  // Team management (admin)
  const [teamMembers, setTeamMembers] = useState([
    { id:1, email:'admin@avifarm.com', nom:'Administrateur', role:'admin', actif:true },
    { id:2, email:'employe1@avifarm.com', nom:'Jean Dupont', role:'user', actif:true },
    { id:3, email:'employe2@avifarm.com', nom:'Marie Claire', role:'user', actif:true },
  ])
  const [newMember, setNewMember] = useState({ email:'', nom:'', role:'user' })
  const [memberSaved, setMemberSaved] = useState(false)

  // ── Auth listener ──────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadUserProfile(session.user)
      setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) loadUserProfile(session.user)
      else { setUserRole('user'); setUserName('') }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function loadUserProfile(user) {
    // Check user_metadata for role (set by admin via Supabase dashboard)
    const role = user.user_metadata?.role || 'user'
    const nom  = user.user_metadata?.nom  || user.email
    setUserRole(role)
    setUserName(nom)

    // Load config from Supabase if exists
    const { data } = await supabase.from('config').select('*').single()
    if (data) {
      setConfig(data)
      setConfigDraft(data)
    }

    // Load bandes from Supabase if exists
    const { data: bandesData } = await supabase.from('bandes').select('*').order('id')
    if (bandesData && bandesData.length > 0) {
      setBandes(bandesData.map(b => ({ ...b, ...b.data })))
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  async function handleChangePwd(e) {
    e.preventDefault()
    setPwdError(''); setPwdSuccess('')
    if (pwdForm.next.length < 8) { setPwdError('Le mot de passe doit contenir au moins 8 caractères.'); return }
    if (pwdForm.next !== pwdForm.confirm) { setPwdError('Les mots de passe ne correspondent pas.'); return }
    setPwdLoading(true)
    // Re-authenticate first
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: session.user.email, password: pwdForm.current })
    if (signInError) { setPwdError('Mot de passe actuel incorrect.'); setPwdLoading(false); return }
    const { error } = await supabase.auth.updateUser({ password: pwdForm.next })
    if (error) setPwdError('Erreur lors du changement. Réessayez.')
    else { setPwdSuccess('✅ Mot de passe changé avec succès !'); setPwdForm({ current:'', next:'', confirm:'' }); setTimeout(() => { setShowChangePwd(false); setPwdSuccess('') }, 2000) }
    setPwdLoading(false)
  }

  // ── Data helpers ───────────────────────────────────────────────────────────
  function updateBande(fn) {
    setBandes(prev => {
      const updated = prev.map((b,i) => i===selBande ? fn(b) : b)
      // Save to Supabase
      const b = updated[selBande]
      supabase.from('bandes').upsert({ id:b.id, nom:b.nom, lot:b.lot, data:b }).then()
      return updated
    })
  }

  function startEdit(key, idx, row) { setEditState(s=>({...s,[key]:{row:idx,draft:{...row}}})) }
  function cancelEdit(key) { setEditState(s=>{const n={...s};delete n[key];return n}) }
  function updateDraft(key, draft) { setEditState(s=>({...s,[key]:{...s[key],draft}})) }

  function addEntry(type, entry) {
    updateBande(b => {
      if (type==='alimentation') return {...b, alimentation:[...b.alimentation,{...entry,quantite:Number(entry.quantite)}]}
      if (type==='prophylaxie')  return {...b, prophylaxie:[...b.prophylaxie,{...entry,cout:Number(entry.cout)}]}
      if (type==='mortalite')    { const nb=Number(entry.nombre); return {...b,mortalite:b.mortalite+nb,mortalites:[...b.mortalites,{...entry,nombre:nb}]} }
      if (type==='vente')        return {...b, ventes:[...b.ventes,{...entry,quantite:Number(entry.quantite),prixUnit:Number(entry.prixUnit)}]}
      if (type==='depense')      return {...b, depenses:[...b.depenses,{...entry,montant:Number(entry.montant)}]}
      if (type==='pesee')        return {...b, pesees:[...b.pesees,{...entry,semaine:Number(entry.semaine),poidsMoyen:Number(entry.poidsMoyen),objectif:Number(entry.objectif)}]}
      return b
    })
    setShowModal(null); setFormData({})
  }

  function saveEdit(field, numFields, idx, draft) {
    updateBande(b => {
      const arr=[...b[field]]; const parsed={...draft}
      numFields.forEach(k=>{ parsed[k]=Number(parsed[k]) })
      if (field==='mortalites') { const old=arr[idx].nombre; arr[idx]=parsed; return {...b,mortalites:arr,mortalite:b.mortalite-old+parsed.nombre} }
      arr[idx]=parsed; return {...b,[field]:arr}
    })
    cancelEdit(`${field}_${selBande}`)
  }

  function deleteEntry(field, idx) {
    updateBande(b => {
      const arr=[...b[field]]
      if (field==='mortalites') { const nb=arr[idx].nombre; arr.splice(idx,1); return {...b,mortalites:arr,mortalite:b.mortalite-nb} }
      arr.splice(idx,1); return {...b,[field]:arr}
    })
    cancelEdit(`${field}_${selBande}`)
  }

  async function saveConfig() {
    setConfig({...configDraft})
    await supabase.from('config').upsert({id:1,...configDraft})
    setConfigSaved(true); setTimeout(()=>setConfigSaved(false),2500)
  }

  // ── Clôturer une bande et créer un nouveau cycle ──────────────────────────
  function cloturerBande() {
    const b = bandes[selBande]
    const totalAlimCycle = coutAlim(config, b.alimentation)
    const totalVentesCycle = b.ventes.reduce((s,v)=>s+v.quantite*v.prixUnit, 0)
    const totalDepCycle = b.depenses.reduce((s,d)=>s+d.montant,0) + totalAlimCycle + b.prophylaxie.filter(p=>p.statut==="fait").reduce((s,p)=>s+p.cout,0)
    const cycle = {
      lot: b.lot, dateEntree: b.dateEntree, dateFin: clotureForm.dateFin,
      effectifInitial: b.effectifInitial, mortalite: b.mortalite,
      alimentation: b.alimentation, prophylaxie: b.prophylaxie,
      ventes: b.ventes, depenses: b.depenses, mortalites: b.mortalites, pesees: b.pesees,
      totalAlim: totalAlimCycle, totalVentes: totalVentesCycle, totalDepenses: totalDepCycle,
      benefice: totalVentesCycle - totalDepCycle,
      clotureLe: new Date().toISOString().slice(0,10),
    }
    setBandes(prev => prev.map((band, i) => {
      if (i !== selBande) return band
      return {
        ...band,
        historique: [...(band.historique||[]), cycle],
        lot: clotureForm.lot, dateEntree: clotureForm.dateEntree,
        effectifInitial: Number(clotureForm.effectifInitial), mortalite: 0, ageJours: 0,
        statut: "active", alimentation: [], prophylaxie: [], ventes: [],
        depenses: [], mortalites: [], pesees: [], prochainePesee: ""
      }
    }))
    setShowCloture(false)
    setClotureForm({ dateFin:"", lot:"", effectifInitial:"", dateEntree:"" })
    setTab("Dashboard")
  }

  function makeEditTable(field, numFields, columns, headers, addBtn, empty) {
    const key=`${field}_${selBande}`
    const es=editState[key]
    const canEdit = userRole==='admin' || ['alimentation','mortalites','pesees','ventes','depenses'].includes(field)
    return (
      <EditableTable
        headers={headers} columns={columns} rows={bande[field]}
        editingRow={es?es.row:null} editDraft={es?es.draft:{}}
        onEdit={arg=>{ if(typeof arg==='number') startEdit(key,arg,bande[field][arg]); else updateDraft(key,arg) }}
        onSave={(idx,draft)=>saveEdit(field,numFields,idx,draft)}
        onDelete={idx=>deleteEntry(field,idx)}
        onCancel={()=>cancelEdit(key)}
        empty={empty} addButton={addBtn} canEdit={canEdit}
      />
    )
  }

  // ── Computed values ────────────────────────────────────────────────────────
  const bande = bandes[selBande]
  const effectifActuel  = bande.effectifInitial - bande.mortalite
  const tauxMortalite   = ((bande.mortalite/bande.effectifInitial)*100).toFixed(1)
  const totalAlim       = coutAlim(config, bande.alimentation)
  const totalVentes     = bande.ventes.reduce((s,v)=>s+v.quantite*v.prixUnit,0)
  const totalDepManuel  = bande.depenses.reduce((s,d)=>s+d.montant,0)
  const totalSanitaire  = bande.prophylaxie.filter(p=>p.statut==='fait').reduce((s,p)=>s+p.cout,0)
  const totalDepenses   = totalDepManuel+totalAlim+totalSanitaire
  const benefice        = totalVentes-totalDepenses
  const maxPoids        = bande.pesees.length?Math.max(...bande.pesees.flatMap(p=>[p.poidsMoyen,p.objectif])):2000

  const allProphAlerts = bandes.flatMap(b=>b.prophylaxie.filter(p=>p.statut==='planifié').map(p=>({...p,bandeName:b.nom,days:daysUntil(p.date)}))).sort((a,b)=>a.days-b.days)
  const nextProphAlert = allProphAlerts[0]||null
  const allPeseeAlerts = bandes.filter(b=>b.prochainePesee).map(b=>({bandeName:b.nom,date:b.prochainePesee,days:daysUntil(b.prochainePesee)})).sort((a,b)=>a.days-b.days)
  const nextPeseeAlert = allPeseeAlerts[0]||null

  const visibleTabs = TABS.filter(t => t !== 'Admin' || userRole === 'admin')

  // ── Loading / Auth gate ────────────────────────────────────────────────────
  if (authLoading) return (
    <div style={{ minHeight:'100vh', background:'#0a1f13', display:'flex', alignItems:'center', justifyContent:'center', color:'#6ee7a0', fontSize:24 }}>
      🐔 Chargement...
    </div>
  )
  if (!session) return <Login />

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight:'100vh', background:'#f1f5f1', fontFamily:"'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@700;800&display=swap');
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes slideIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
        * { box-sizing:border-box }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{ background:'linear-gradient(135deg,#14291e 0%,#1e4530 55%,#2a5e40 100%)', padding:'0 16px', boxShadow:'0 4px 24px #0004', position:'sticky', top:0, zIndex:100 }}>
        <div style={{ maxWidth:980, margin:'0 auto' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 0 0', flexWrap:'wrap', gap:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ fontSize:28 }}>🐔</span>
              <div>
                <div style={{ color:'#fff', fontWeight:800, fontSize:17, fontFamily:"'Playfair Display', serif" }}>AviFarm Pro</div>
                <div style={{ color:'#7fb899', fontSize:10 }}>Gestion d'élevage avicole</div>
              </div>
            </div>
            {/* Bandes */}
            <div style={{ display:'flex', gap:6, flexWrap:'wrap', flex:1, justifyContent:'center' }}>
              {bandes.map((b,i)=>(
                <button key={b.id} onClick={()=>setSelBande(i)} style={{ background:selBande===i?'#6ee7a0':'#ffffff18', color:selBande===i?'#14291e':'#fff', border:'none', borderRadius:99, padding:'5px 14px', fontWeight:700, fontSize:11, cursor:'pointer' }}>
                  {b.nom}
                </button>
              ))}
            </div>
            {/* User info */}
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ textAlign:'right' }}>
                <div style={{ color:'#fff', fontSize:12, fontWeight:600 }}>{userName}</div>
                <div style={{ display:'inline-block', background:userRole==='admin'?'#6ee7a0':'#ffffff30', color:userRole==='admin'?'#14291e':'#a7c4b0', borderRadius:99, padding:'1px 8px', fontSize:10, fontWeight:700 }}>
                  {userRole==='admin'?'👑 Admin':'👤 Utilisateur'}
                </div>
              </div>
              <button onClick={() => setShowChangePwd(true)} style={{ background:'#ffffff15', border:'1px solid #ffffff25', borderRadius:8, color:'#a7c4b0', padding:'6px 12px', fontWeight:600, fontSize:11, cursor:'pointer' }}>
                🔑 MP
              </button>
              <button onClick={handleLogout} style={{ background:'#ffffff15', border:'1px solid #ffffff25', borderRadius:8, color:'#a7c4b0', padding:'6px 12px', fontWeight:600, fontSize:11, cursor:'pointer' }}>
                Déconnexion
              </button>
            </div>
          </div>
          {/* TABS */}
          <div style={{ display:'flex', overflowX:'auto', marginTop:10 }}>
            {visibleTabs.map(t=>(
              <button key={t} onClick={()=>setTab(t)} style={{ background:'none', border:'none', cursor:'pointer', color:tab===t?'#6ee7a0':'#7fb899', fontWeight:tab===t?700:500, fontSize:11, padding:'9px 11px', borderBottom:tab===t?'2.5px solid #6ee7a0':'2.5px solid transparent', whiteSpace:'nowrap', display:'flex', alignItems:'center', gap:4 }}>
                {ICONS[t]} {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth:980, margin:'0 auto', padding:'18px 14px' }}>

        {/* BANDE INFO */}
        <div style={{ background:'#fff', borderRadius:12, padding:'9px 16px', border:'1.5px solid #e2e8f0', display:'flex', gap:16, flexWrap:'wrap', marginBottom:18, alignItems:'center' }}>
          <span style={{ fontSize:12, color:'#64748b' }}>📅 <b>{bande.dateEntree}</b></span>
          <span style={{ fontSize:12, color:'#64748b' }}>🐣 <b>{bande.ageJours}j</b></span>
          <span style={{ fontSize:12, color:'#64748b' }}>🐔 <b>{bande.effectifInitial.toLocaleString()}</b> poussins</span>
          <Badge color='#d1fae5' textColor='#065f46'>{bande.statut}</Badge>
          <span style={{ fontSize:11, color:'#94a3b8', marginLeft:'auto' }}>{bande.lot}</span>
          <div style={{ display:'flex', gap:6, marginLeft:'auto' }}>
            {(bande.historique||[]).length > 0 && (
              <button onClick={()=>{ setShowHistorique(true); setSelectedCycle(null) }} style={{ background:'#dbeafe', border:'none', borderRadius:8, color:'#1d4ed8', padding:'5px 12px', fontWeight:700, fontSize:11, cursor:'pointer' }}>
                📦 Historique ({(bande.historique||[]).length})
              </button>
            )}
            {userRole==='admin' && (
              <button onClick={()=>setShowCloture(true)} style={{ background:'#fee2e2', border:'1.5px solid #fca5a5', borderRadius:8, color:'#be123c', padding:'5px 12px', fontWeight:700, fontSize:11, cursor:'pointer' }}>
                🔒 Clôturer la bande
              </button>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════ DASHBOARD */}
        {tab==='Dashboard' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))', gap:12, marginBottom:18 }}>
              <StatCard icon='🐔' label='Effectif actuel' value={effectifActuel.toLocaleString()} sub={`/ ${bande.effectifInitial}`} color='#16a34a' />
              <StatCard icon='💀' label='Mortalité' value={`${tauxMortalite}%`} sub={`${bande.mortalite} perdus`} color='#dc2626' />
              <StatCard icon='🌾' label='Aliment total' value={`${bande.alimentation.reduce((s,a)=>s+a.quantite,0)} kg`} sub={`${(totalAlim/1000).toFixed(0)}k FCFA`} color='#d97706' />
              <StatCard icon='💰' label='Solde estimé' value={`${benefice>=0?'+':''}${(benefice/1000).toFixed(0)}k`} sub='FCFA' color={benefice>=0?'#2563eb':'#dc2626'} />
            </div>
            {/* DUAL ALERTS */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:18 }}>
              {[
                { title:'💉 Prochaine prophylaxie', alert:nextProphAlert, sub:a=>`${a.bandeName} · ${a.produit} · ${a.date}`, main:a=>a.acte },
                { title:'⚖️ Prochaine prise de poids', alert:nextPeseeAlert, sub:a=>`${a.bandeName} · ${a.date}`, main:()=>'Pesée hebdomadaire' },
              ].map(({title,alert,sub,main})=>{
                const c=alert?alertColor(alert.days):null
                return (
                  <div key={title} style={{ background:'#fff', borderRadius:14, border:'1.5px solid #e2e8f0', padding:16 }}>
                    <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:10 }}>{title}</div>
                    {alert ? (
                      <div style={{ background:c.bg, borderRadius:10, padding:'12px 14px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:5 }}>
                          <span style={{ fontSize:17 }}>{c.icon}</span>
                          <span style={{ fontWeight:800, color:c.text, fontSize:13 }}>{alert.days<0?`Retard ${Math.abs(alert.days)}j`:alert.days===0?'Aujourd\'hui !': `Dans ${alert.days}j`}</span>
                        </div>
                        <div style={{ fontWeight:600, color:'#1e293b', fontSize:13 }}>{main(alert)}</div>
                        <div style={{ fontSize:11, color:'#64748b', marginTop:3 }}>{sub(alert)}</div>
                      </div>
                    ) : <div style={{ color:'#94a3b8', fontSize:13, textAlign:'center', padding:'18px 0' }}>✅ Aucun prévu</div>}
                  </div>
                )
              })}
            </div>
            {/* CHARTS */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <div style={{ background:'#fff', borderRadius:14, padding:16, border:'1.5px solid #e2e8f0' }}>
                <div style={{ fontWeight:700, fontSize:13, marginBottom:12, color:'#1e293b' }}>📉 Mortalités</div>
                <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:60 }}>
                  {bande.mortalites.map((m,i)=>{ const max=Math.max(...bande.mortalites.map(x=>x.nombre)); return (
                    <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
                      <span style={{ fontSize:9, fontWeight:700, color:'#dc2626' }}>{m.nombre}</span>
                      <div style={{ width:'100%', background:'#fee2e2', borderRadius:4, height:`${(m.nombre/max)*44}px`, minHeight:4 }} />
                      <span style={{ fontSize:8, color:'#94a3b8' }}>{m.date.slice(5)}</span>
                    </div>
                  )})}
                </div>
              </div>
              {bande.pesees.length>0 && (
                <div style={{ background:'#fff', borderRadius:14, padding:16, border:'1.5px solid #e2e8f0' }}>
                  <div style={{ fontWeight:700, fontSize:13, marginBottom:12, color:'#1e293b' }}>⚖️ Croissance</div>
                  <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:60 }}>
                    {bande.pesees.map((p,i)=>{ const ok=p.poidsMoyen>=p.objectif; return (
                      <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
                        <span style={{ fontSize:9, fontWeight:700, color:ok?'#16a34a':'#dc2626' }}>{p.poidsMoyen}g</span>
                        <div style={{ width:'100%', position:'relative' }}>
                          <div style={{ background:ok?'#bbf7d0':'#fee2e2', borderRadius:4, height:`${(p.poidsMoyen/maxPoids)*44}px`, minHeight:4 }} />
                          <div style={{ position:'absolute', bottom:`${(p.objectif/maxPoids)*44}px`, left:0, right:0, height:2, background:'#94a3b8' }} />
                        </div>
                        <span style={{ fontSize:8, color:'#94a3b8' }}>S{p.semaine}</span>
                      </div>
                    )})}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════ ALIMENTATION */}
        {tab==='Alimentation' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:12 }}>🌾 Suivi alimentation</div>
            <div style={{ background:'#fffbeb', borderRadius:12, padding:'10px 16px', border:'1.5px solid #fde68a', marginBottom:14, display:'flex', gap:16, flexWrap:'wrap', alignItems:'center' }}>
              <span style={{ fontSize:12, fontWeight:700, color:'#92400e' }}>💡 Prix :</span>
              <span style={{ fontSize:12, color:'#78350f' }}>Démarrage <b>{config.prixDemarrage} F/kg</b></span>
              <span style={{ fontSize:12, color:'#78350f' }}>Croissance <b>{config.prixCroissance} F/kg</b></span>
              <span style={{ fontSize:12, color:'#78350f' }}>Finition <b>{config.prixFinition} F/kg</b></span>
              {userRole==='admin' && <button onClick={()=>setTab('Configuration')} style={{...btnStyle('#d97706',true),marginLeft:'auto'}}>⚙️ Modifier prix</button>}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:14 }}>
              <StatCard icon='🌾' label='Total consommé' value={`${bande.alimentation.reduce((s,a)=>s+a.quantite,0)} kg`} color='#d97706' />
              <StatCard icon='💵' label='Coût calculé' value={`${(totalAlim/1000).toFixed(0)}k FCFA`} color='#2563eb' />
              <StatCard icon='🐔' label='Kg / sujet' value={`${(bande.alimentation.reduce((s,a)=>s+a.quantite,0)/effectifActuel).toFixed(2)} kg`} color='#7c3aed' />
            </div>
            {makeEditTable('alimentation',['quantite'],
              [
                {key:'date',type:'date',render:r=>r.date},
                {key:'type',type:'select',options:['Démarrage','Croissance','Finition'],render:r=><Badge color={r.type==='Démarrage'?'#dbeafe':r.type==='Croissance'?'#d1fae5':'#fef9c3'} textColor={r.type==='Démarrage'?'#1d4ed8':r.type==='Croissance'?'#065f46':'#92400e'}>{r.type}</Badge>},
                {key:'quantite',type:'number',render:r=>r.quantite},
                {key:'_prix',render:r=>`${prixParType(config,r.type)} F`},
                {key:'_cout',render:r=><b>{(r.quantite*prixParType(config,r.type)).toLocaleString()} F</b>},
              ],
              ['Date','Type','Qté (kg)','Prix/kg','Coût FCFA'],
              <button onClick={()=>setShowModal('alimentation')} style={btnStyle('#d97706',true)}>➕ Ajouter</button>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ PROPHYLAXIE */}
        {tab==='Prophylaxie' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:12 }}>💉 Programme sanitaire</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:14 }}>
              <StatCard icon='✅' label='Actes réalisés' value={bande.prophylaxie.filter(p=>p.statut==='fait').length} color='#16a34a' />
              <StatCard icon='📅' label='Planifiés' value={bande.prophylaxie.filter(p=>p.statut==='planifié').length} color='#d97706' />
              <StatCard icon='💊' label='Coût sanitaire' value={`${(totalSanitaire/1000).toFixed(0)}k FCFA`} color='#7c3aed' />
            </div>
            {makeEditTable('prophylaxie',['cout'],
              [
                {key:'date',type:'date',render:r=>r.date},
                {key:'acte',type:'text',render:r=>r.acte},
                {key:'produit',type:'text',render:r=>r.produit},
                {key:'dose',type:'text',render:r=>r.dose},
                {key:'cout',type:'number',render:r=>`${r.cout.toLocaleString()} F`},
                {key:'statut',type:'select',options:['fait','planifié'],render:r=><Badge color={r.statut==='fait'?'#d1fae5':'#fef9c3'} textColor={r.statut==='fait'?'#065f46':'#92400e'}>{r.statut}</Badge>},
                {key:'_delai',render:r=>{ if(r.statut!=='planifié') return <Badge color='#f1f5f9' textColor='#94a3b8'>—</Badge>; const d=daysUntil(r.date),c=alertColor(d); return <Badge color={c.bg} textColor={c.text}>{d<0?`Retard ${Math.abs(d)}j`:d===0?'Auj.':`J-${d}`}</Badge> }},
              ],
              ['Date','Acte','Produit','Dose','Coût','Statut','Délai'],
              <button onClick={()=>setShowModal('prophylaxie')} style={btnStyle('#7c3aed',true)}>➕ Ajouter</button>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ MORTALITE */}
        {tab==='Mortalité' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:12 }}>📉 Suivi de la mortalité</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:14 }}>
              <StatCard icon='💀' label='Total morts' value={bande.mortalite} color='#dc2626' />
              <StatCard icon='📊' label='Taux' value={`${tauxMortalite}%`} sub='Norme < 5%' color={parseFloat(tauxMortalite)>5?'#dc2626':'#16a34a'} />
              <StatCard icon='🐔' label='Survivants' value={effectifActuel.toLocaleString()} color='#16a34a' />
            </div>
            <div style={{ background:'#fff', borderRadius:14, padding:14, border:'1.5px solid #e2e8f0', marginBottom:14 }}>
              <ProgressBar value={effectifActuel} max={bande.effectifInitial} color='#16a34a' />
              <div style={{ display:'flex', justifyContent:'space-between', marginTop:5, fontSize:11, color:'#94a3b8' }}>
                <span>{effectifActuel} survivants</span><span>{(100-parseFloat(tauxMortalite)).toFixed(1)}%</span>
              </div>
            </div>
            {makeEditTable('mortalites',['nombre'],
              [
                {key:'date',type:'date',render:r=>r.date},
                {key:'nombre',type:'number',render:r=><span style={{color:'#dc2626',fontWeight:700}}>{r.nombre}</span>},
                {key:'cause',type:'text',render:r=>r.cause},
              ],
              ['Date','Nombre','Cause'],
              <button onClick={()=>setShowModal('mortalite')} style={btnStyle('#dc2626',true)}>➕ Déclarer</button>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ PRISE DE POIDS */}
        {tab==='Prise de poids' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:12 }}>⚖️ Prise de poids hebdomadaire</div>
            <div style={{ background:'#fff', borderRadius:14, border:'1.5px solid #e2e8f0', padding:14, marginBottom:14, display:'flex', alignItems:'center', gap:14, flexWrap:'wrap' }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:4 }}>📅 Prochaine pesée</div>
                {bande.prochainePesee && (()=>{ const d=daysUntil(bande.prochainePesee); return <div style={{fontSize:12,color:'#64748b'}}><b>{bande.prochainePesee}</b> · <b style={{color:d<=1?'#dc2626':'#16a34a'}}>{d<0?`Retard ${Math.abs(d)}j`:d===0?'Aujourd\'hui !':`Dans ${d}j`}</b></div> })()}
              </div>
              <input type='date' value={bande.prochainePesee||''} onChange={e=>updateBande(b=>({...b,prochainePesee:e.target.value}))} style={{...inputStyle,width:150}} />
            </div>
            {bande.pesees.length>0 && (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:14 }}>
                  <StatCard icon='⚖️' label='Dernière pesée' value={`${bande.pesees.at(-1).poidsMoyen}g`} sub={`Semaine ${bande.pesees.at(-1).semaine}`} color='#0e7490' />
                  <StatCard icon='📈' label='Objectif' value={`${bande.pesees.at(-1).objectif}g`} color='#7c3aed' />
                  <StatCard icon={bande.pesees.at(-1).poidsMoyen>=bande.pesees.at(-1).objectif?'✅':'⚠️'} label='Performance' value={`${((bande.pesees.at(-1).poidsMoyen/bande.pesees.at(-1).objectif)*100).toFixed(0)}%`} color={bande.pesees.at(-1).poidsMoyen>=bande.pesees.at(-1).objectif?'#16a34a':'#dc2626'} />
                </div>
                <div style={{ background:'#fff', borderRadius:14, padding:16, border:'1.5px solid #e2e8f0', marginBottom:14 }}>
                  <div style={{ fontWeight:700, fontSize:13, marginBottom:12, color:'#1e293b' }}>Courbe de croissance</div>
                  <div style={{ display:'flex', alignItems:'flex-end', gap:12, height:90 }}>
                    {bande.pesees.map((p,i)=>{ const ok=p.poidsMoyen>=p.objectif; return (
                      <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                        <span style={{ fontSize:10, fontWeight:700, color:ok?'#16a34a':'#dc2626' }}>{p.poidsMoyen}g</span>
                        <div style={{ width:'100%', position:'relative' }}>
                          <div style={{ background:ok?'#bbf7d0':'#fee2e2', borderRadius:5, height:`${(p.poidsMoyen/maxPoids)*75}px`, minHeight:6, border:`1.5px solid ${ok?'#16a34a':'#dc2626'}` }} />
                          <div style={{ position:'absolute', bottom:`${(p.objectif/maxPoids)*75-1}px`, left:0, right:0, height:2, background:'#94a3b8' }} />
                        </div>
                        <span style={{ fontSize:9, color:'#64748b', fontWeight:600 }}>S{p.semaine}</span>
                      </div>
                    )})}
                  </div>
                </div>
              </>
            )}
            {makeEditTable('pesees',['semaine','poidsMoyen','objectif'],
              [
                {key:'semaine',type:'number',render:r=><b>S{r.semaine}</b>},
                {key:'date',type:'date',render:r=>r.date},
                {key:'poidsMoyen',type:'number',render:r=>{ const ok=r.poidsMoyen>=r.objectif; return <b style={{color:ok?'#16a34a':'#dc2626'}}>{r.poidsMoyen}g</b> }},
                {key:'objectif',type:'number',render:r=>`${r.objectif}g`},
                {key:'_ecart',render:r=>{ const e=r.poidsMoyen-r.objectif; return <span style={{color:e>=0?'#16a34a':'#dc2626',fontWeight:700}}>{e>=0?'+':''}{e}g</span> }},
                {key:'_statut',render:r=>{ const ok=r.poidsMoyen>=r.objectif; return <Badge color={ok?'#d1fae5':'#fee2e2'} textColor={ok?'#065f46':'#be123c'}>{ok?'✅ Conforme':'⚠️ En retard'}</Badge> }},
              ],
              ['Semaine','Date','Poids réel','Objectif','Écart','Statut'],
              <button onClick={()=>setShowModal('pesee')} style={btnStyle('#0e7490',true)}>➕ Pesée</button>,
              'Aucune pesée enregistrée'
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ VENTES & DEPENSES */}
        {tab==='Ventes & Dépenses' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:18 }}>
              <StatCard icon='📈' label='Total ventes' value={`${(totalVentes/1000).toFixed(0)}k FCFA`} color='#16a34a' />
              <StatCard icon='📉' label='Total dépenses' value={`${(totalDepenses/1000).toFixed(0)}k FCFA`} color='#dc2626' />
              <StatCard icon='💰' label='Solde' value={`${benefice>=0?'+':''}${(benefice/1000).toFixed(0)}k`} sub='FCFA' color={benefice>=0?'#2563eb':'#dc2626'} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:16 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:10 }}>📈 Ventes</div>
                {makeEditTable('ventes',['quantite','prixUnit'],
                  [{key:'date',type:'date',render:r=>r.date},{key:'quantite',type:'number',render:r=>r.quantite},{key:'prixUnit',type:'number',render:r=>`${r.prixUnit.toLocaleString()} F`},{key:'acheteur',type:'text',render:r=>r.acheteur},{key:'_total',render:r=><b>{(r.quantite*r.prixUnit).toLocaleString()} F</b>}],
                  ['Date','Qté','Prix/u','Acheteur','Total'],
                  <button onClick={()=>setShowModal('vente')} style={btnStyle('#16a34a',true)}>➕ Vente</button>,
                  'Aucune vente'
                )}
              </div>
              <div>
                <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:10 }}>📉 Dépenses</div>
                {makeEditTable('depenses',['montant'],
                  [{key:'date',type:'date',render:r=>r.date},{key:'categorie',type:'select',options:['Poussins','Aliment','Médicaments','Litière','Main d\'œuvre','Transport','Autre'],render:r=>r.categorie},{key:'montant',type:'number',render:r=>`${r.montant.toLocaleString()} F`}],
                  ['Date','Catégorie','Montant'],
                  <button onClick={()=>setShowModal('depense')} style={btnStyle('#dc2626',true)}>➕ Dépense</button>
                )}
              </div>
            </div>
            <div style={{ background:'#fff', borderRadius:14, border:'1.5px solid #e2e8f0', padding:16 }}>
              <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:'#1e293b' }}>📊 Détail des charges</div>
              {[{label:'Aliment (calculé)',val:totalAlim,color:'#d97706'},{label:'Soins sanitaires',val:totalSanitaire,color:'#7c3aed'},{label:'Autres dépenses',val:totalDepManuel,color:'#64748b'}].map(item=>(
                <div key={item.label} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
                  <span style={{ fontSize:12, color:'#64748b', width:140 }}>{item.label}</span>
                  <div style={{ flex:1, background:'#f1f5f9', borderRadius:99, height:7, overflow:'hidden' }}>
                    <div style={{ width:`${Math.min(100,(item.val/totalDepenses)*100)}%`, background:item.color, height:'100%', borderRadius:99 }} />
                  </div>
                  <span style={{ fontSize:12, fontWeight:700, color:item.color, width:110, textAlign:'right' }}>{item.val.toLocaleString()} F</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════ CONFIGURATION (admin only) */}
        {tab==='Configuration' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            {userRole!=='admin' ? (
              <div style={{ background:'#fff', borderRadius:16, border:'1.5px solid #fca5a5', padding:32, textAlign:'center' }}>
                <div style={{ fontSize:48, marginBottom:12 }}>🔒</div>
                <div style={{ fontWeight:700, fontSize:18, color:'#be123c', marginBottom:8 }}>Accès restreint</div>
                <div style={{ color:'#64748b', fontSize:14 }}>Seul l'administrateur peut modifier la configuration.</div>
              </div>
            ) : (
              <>
                <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:16 }}>⚙️ Configuration</div>
                <div style={{ background:'#fff', borderRadius:16, border:'1.5px solid #e2e8f0', padding:24, marginBottom:16 }}>
                  <div style={{ fontWeight:700, fontSize:14, color:'#1e293b', marginBottom:4 }}>🌾 Prix des aliments (FCFA / kg)</div>
                  <div style={{ fontSize:12, color:'#94a3b8', marginBottom:18 }}>Ces prix sont utilisés automatiquement pour calculer les coûts.</div>
                  {[{key:'prixDemarrage',label:'Aliment Démarrage',icon:'🐣',color:'#dbeafe',textColor:'#1d4ed8',desc:'Phase 0 → 10 jours'},{key:'prixCroissance',label:'Aliment Croissance',icon:'🌱',color:'#d1fae5',textColor:'#065f46',desc:'Phase 11 → 28 jours'},{key:'prixFinition',label:'Aliment Finition',icon:'🍗',color:'#fef9c3',textColor:'#92400e',desc:'Phase 29j → abattage'}].map(f=>(
                    <div key={f.key} style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14, flexWrap:'wrap' }}>
                      <div style={{ background:f.color, borderRadius:10, padding:'8px 14px', minWidth:160 }}>
                        <div style={{ fontWeight:700, fontSize:13, color:f.textColor }}>{f.icon} {f.label}</div>
                        <div style={{ fontSize:11, color:f.textColor, opacity:0.7 }}>{f.desc}</div>
                      </div>
                      <input type='number' value={configDraft[f.key]} onChange={e=>setConfigDraft(p=>({...p,[f.key]:Number(e.target.value)}))} style={{...inputStyle,width:130,fontWeight:700,fontSize:15}} />
                      <span style={{ fontSize:13, color:'#64748b' }}>FCFA / kg</span>
                      {configDraft[f.key]!==config[f.key] && <span style={{ fontSize:12, color:'#d97706', fontWeight:700 }}>⚠ Modifié</span>}
                    </div>
                  ))}
                  <div style={{ display:'flex', gap:10, alignItems:'center', marginTop:8 }}>
                    <button onClick={saveConfig} style={btnStyle('#14291e')}>💾 Enregistrer</button>
                    <button onClick={()=>setConfigDraft(config)} style={btnStyle('#e2e8f0',true)}>Annuler</button>
                    {configSaved && <span style={{ fontSize:13, color:'#16a34a', fontWeight:700 }}>✅ Enregistré !</span>}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ ADMIN PANEL */}
        {tab==='Admin' && userRole==='admin' && (
          <div style={{ animation:'fadeIn 0.3s ease' }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#1e293b', marginBottom:16 }}>👑 Panneau Administrateur</div>

            {/* INVITE */}
            <div style={{ background:'#fff', borderRadius:16, border:'1.5px solid #e2e8f0', padding:24, marginBottom:16 }}>
              <div style={{ fontWeight:700, fontSize:14, color:'#1e293b', marginBottom:4 }}>➕ Inviter un membre</div>
              <div style={{ fontSize:12, color:'#94a3b8', marginBottom:16 }}>Créez le compte dans Supabase puis renseignez ici les informations pour votre registre.</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:10, alignItems:'end', flexWrap:'wrap' }}>
                <div>
                  <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>Nom complet</label>
                  <input value={newMember.nom} onChange={e=>setNewMember(p=>({...p,nom:e.target.value}))} style={inputStyle} placeholder='Jean Dupont' />
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>Email</label>
                  <input type='email' value={newMember.email} onChange={e=>setNewMember(p=>({...p,email:e.target.value}))} style={inputStyle} placeholder='jean@email.com' />
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>Rôle</label>
                  <select value={newMember.role} onChange={e=>setNewMember(p=>({...p,role:e.target.value}))} style={inputStyle}>
                    <option value='user'>👤 Utilisateur</option>
                    <option value='admin'>👑 Admin</option>
                  </select>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, alignItems:'center', marginTop:12 }}>
                <button onClick={()=>{ if(!newMember.email||!newMember.nom) return; setTeamMembers(p=>[...p,{id:Date.now(),...newMember,actif:true}]); setNewMember({email:'',nom:'',role:'user'}); setMemberSaved(true); setTimeout(()=>setMemberSaved(false),2500) }} style={btnStyle('#14291e')}>Ajouter au registre</button>
                {memberSaved && <span style={{ fontSize:13, color:'#16a34a', fontWeight:700 }}>✅ Ajouté !</span>}
              </div>
              <div style={{ background:'#fffbeb', borderRadius:10, padding:'10px 14px', marginTop:14, border:'1.5px solid #fde68a', fontSize:12, color:'#92400e' }}>
                💡 <b>Pour créer un vrai compte :</b> allez dans <b>Supabase → Authentication → Users → Invite user</b>, entrez l'email et définissez le rôle dans les métadonnées.
              </div>
            </div>

            {/* TEAM LIST */}
            <div style={{ background:'#fff', borderRadius:16, border:'1.5px solid #e2e8f0', padding:24 }}>
              <div style={{ fontWeight:700, fontSize:14, color:'#1e293b', marginBottom:14 }}>👥 Équipe ({teamMembers.length} membres)</div>
              {teamMembers.map((m,i)=>(
                <div key={m.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 0', borderBottom:'1px solid #f1f5f9', flexWrap:'wrap' }}>
                  <div style={{ width:36, height:36, borderRadius:'50%', background:m.role==='admin'?'linear-gradient(135deg,#14291e,#2a5e40)':'#e2e8f0', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
                    {m.role==='admin'?'👑':'👤'}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:13, color:'#1e293b' }}>{m.nom}</div>
                    <div style={{ fontSize:12, color:'#64748b' }}>{m.email}</div>
                  </div>
                  <Badge color={m.role==='admin'?'#d1fae5':'#dbeafe'} textColor={m.role==='admin'?'#065f46':'#1d4ed8'}>
                    {m.role==='admin'?'👑 Admin':'👤 Utilisateur'}
                  </Badge>
                  <Badge color={m.actif?'#d1fae5':'#fee2e2'} textColor={m.actif?'#065f46':'#be123c'}>
                    {m.actif?'● Actif':'○ Inactif'}
                  </Badge>
                  <button onClick={()=>setTeamMembers(p=>p.map((x,j)=>j===i?{...x,actif:!x.actif}:x))} style={btnStyle('#e2e8f0',true)}>
                    {m.actif?'Désactiver':'Activer'}
                  </button>
                  <button onClick={()=>setTeamMembers(p=>p.filter((_,j)=>j!==i))} style={btnStyle('#fff0f0',true)}>🗑</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL CHANGEMENT MOT DE PASSE */}
      {showChangePwd && (
        <div style={{ position:'fixed', inset:0, background:'#0009', zIndex:400, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:20, padding:28, width:'100%', maxWidth:420, boxShadow:'0 24px 64px #0005' }}>
            <div style={{ fontSize:28, textAlign:'center', marginBottom:6 }}>🔑</div>
            <div style={{ fontWeight:800, fontSize:17, color:'#1e293b', textAlign:'center', marginBottom:4 }}>Changer mon mot de passe</div>
            <div style={{ fontSize:12, color:'#94a3b8', textAlign:'center', marginBottom:20 }}>Connecté en tant que <b>{session?.user?.email}</b></div>
            <form onSubmit={handleChangePwd}>
              {[
                { key:'current', label:'Mot de passe actuel', placeholder:'••••••••' },
                { key:'next', label:'Nouveau mot de passe', placeholder:'8 caractères minimum' },
                { key:'confirm', label:'Confirmer le nouveau', placeholder:'••••••••' },
              ].map(f => (
                <div key={f.key} style={{ marginBottom:12 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>{f.label}</label>
                  <input type="password" value={pwdForm[f.key]} placeholder={f.placeholder}
                    onChange={e => setPwdForm(p => ({...p, [f.key]: e.target.value}))}
                    style={{ width:'100%', padding:'10px 13px', borderRadius:9, border:'1.5px solid #e2e8f0', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }} />
                </div>
              ))}
              {/* Force indicator */}
              {pwdForm.next && (
                <div style={{ marginBottom:12 }}>
                  <div style={{ background:'#f1f5f9', borderRadius:99, height:5, overflow:'hidden' }}>
                    <div style={{ height:'100%', borderRadius:99, transition:'all 0.3s',
                      width: pwdForm.next.length < 6 ? '25%' : pwdForm.next.length < 8 ? '50%' : pwdForm.next.length < 12 ? '75%' : '100%',
                      background: pwdForm.next.length < 6 ? '#dc2626' : pwdForm.next.length < 8 ? '#d97706' : pwdForm.next.length < 12 ? '#16a34a' : '#6ee7a0'
                    }} />
                  </div>
                  <span style={{ fontSize:10, color: pwdForm.next.length < 8 ? '#dc2626' : '#16a34a', fontWeight:600 }}>
                    {pwdForm.next.length < 6 ? 'Trop court' : pwdForm.next.length < 8 ? 'Faible' : pwdForm.next.length < 12 ? 'Correct' : 'Fort ✓'}
                  </span>
                </div>
              )}
              {pwdError && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:9, padding:'9px 13px', marginBottom:12, color:'#be123c', fontSize:13 }}>⚠️ {pwdError}</div>}
              {pwdSuccess && <div style={{ background:'#d1fae5', border:'1px solid #6ee7a0', borderRadius:9, padding:'9px 13px', marginBottom:12, color:'#065f46', fontSize:13 }}>{pwdSuccess}</div>}
              <div style={{ display:'flex', gap:8, marginTop:16 }}>
                <button type="submit" disabled={pwdLoading} style={{ flex:1, background: pwdLoading ? '#e2e8f0' : '#14291e', color: pwdLoading ? '#94a3b8' : '#fff', border:'none', borderRadius:10, padding:'11px', fontWeight:700, fontSize:13, cursor: pwdLoading ? 'not-allowed' : 'pointer' }}>
                  {pwdLoading ? '⏳...' : '✅ Changer le mot de passe'}
                </button>
                <button type="button" onClick={() => { setShowChangePwd(false); setPwdForm({current:'',next:'',confirm:''}); setPwdError(''); setPwdSuccess('') }}
                  style={{ background:'#e2e8f0', color:'#475569', border:'none', borderRadius:10, padding:'11px 16px', fontWeight:700, fontSize:13, cursor:'pointer' }}>
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT */}
      {showModal && (
        <Modal type={showModal} formData={formData} setFormData={setFormData}
          onSave={()=>addEntry(showModal,formData)}
          onClose={()=>{ setShowModal(null); setFormData({}) }}
          config={config}
        />
      )}

      {/* MODAL CLOTURE */}
      {showCloture && (
        <div style={{ position:'fixed', inset:0, background:'#0009', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:20, padding:28, width:'100%', maxWidth:460, boxShadow:'0 24px 64px #0005' }}>
            <div style={{ fontSize:32, textAlign:'center', marginBottom:8 }}>🔒</div>
            <div style={{ fontWeight:800, fontSize:17, color:'#be123c', textAlign:'center', marginBottom:4 }}>Clôturer {bandes[selBande].nom}</div>
            <div style={{ fontSize:12, color:'#94a3b8', textAlign:'center', marginBottom:20 }}>Le cycle actuel sera archivé dans l'historique et un nouveau cycle démarrera.</div>

            <div style={{ background:'#fff7ed', borderRadius:12, padding:14, border:'1.5px solid #fed7aa', marginBottom:18 }}>
              <div style={{ fontWeight:700, fontSize:12, color:'#92400e', marginBottom:8 }}>📊 Bilan du cycle en cours</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, fontSize:12 }}>
                <div style={{ color:'#64748b' }}>Effectif initial : <b>{bandes[selBande].effectifInitial}</b></div>
                <div style={{ color:'#64748b' }}>Mortalité : <b>{bandes[selBande].mortalite}</b></div>
                <div style={{ color:'#64748b' }}>Ventes : <b>{bandes[selBande].ventes.reduce((s,v)=>s+v.quantite*v.prixUnit,0).toLocaleString()} F</b></div>
                <div style={{ color:'#64748b' }}>Aliment : <b>{coutAlim(config,bandes[selBande].alimentation).toLocaleString()} F</b></div>
              </div>
            </div>

            <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:12 }}>📋 Informations du nouveau cycle</div>
            {[
              { key:'dateFin', label:'Date de clôture', type:'date' },
              { key:'lot', label:'Nouveau numéro de lot', type:'text', placeholder:'Ex: Lot 2026-03' },
              { key:'dateEntree', label:'Date d'entrée nouveau lot', type:'date' },
              { key:'effectifInitial', label:'Effectif initial nouveau lot', type:'number', placeholder:'Ex: 2000' },
            ].map(f=>(
              <div key={f.key} style={{ marginBottom:11 }}>
                <label style={{ fontSize:11, fontWeight:700, color:'#64748b', display:'block', marginBottom:3 }}>{f.label}</label>
                <input type={f.type} value={clotureForm[f.key]} placeholder={f.placeholder||''} onChange={e=>setClotureForm(p=>({...p,[f.key]:e.target.value}))} style={{width:'100%',padding:'9px 13px',borderRadius:9,border:'1.5px solid #e2e8f0',fontSize:13,fontFamily:'inherit',outline:'none',boxSizing:'border-box'}} />
              </div>
            ))}
            <div style={{ display:'flex', gap:10, marginTop:18 }}>
              <button onClick={cloturerBande} disabled={!clotureForm.dateFin||!clotureForm.lot||!clotureForm.dateEntree||!clotureForm.effectifInitial}
                style={{ flex:1, background:(!clotureForm.dateFin||!clotureForm.lot||!clotureForm.dateEntree||!clotureForm.effectifInitial)?'#e2e8f0':'#be123c', color:(!clotureForm.dateFin||!clotureForm.lot||!clotureForm.dateEntree||!clotureForm.effectifInitial)?'#94a3b8':'#fff', border:'none', borderRadius:10, padding:'11px', fontWeight:700, fontSize:13, cursor:(!clotureForm.dateFin||!clotureForm.lot||!clotureForm.dateEntree||!clotureForm.effectifInitial)?'not-allowed':'pointer' }}>
                🔒 Confirmer la clôture
              </button>
              <button onClick={()=>setShowCloture(false)} style={{ background:'#e2e8f0', color:'#475569', border:'none', borderRadius:10, padding:'11px 18px', fontWeight:700, fontSize:13, cursor:'pointer' }}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORIQUE OVERLAY */}
      {showHistorique && (
        <div style={{ position:'fixed', inset:0, background:'#0009', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#f8fafc', borderRadius:20, width:'100%', maxWidth:800, maxHeight:'90vh', overflow:'hidden', display:'flex', flexDirection:'column', boxShadow:'0 24px 64px #0005' }}>
            {/* Header */}
            <div style={{ background:'linear-gradient(135deg,#14291e,#2a5e40)', padding:'18px 24px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <div style={{ color:'#fff', fontWeight:800, fontSize:16 }}>📦 Historique — {bandes[selBande].nom}</div>
                <div style={{ color:'#7fb899', fontSize:12, marginTop:2 }}>{(bandes[selBande].historique||[]).length} cycle(s) clôturé(s)</div>
              </div>
              <button onClick={()=>{ setShowHistorique(false); setSelectedCycle(null) }} style={{ background:'#ffffff22', border:'none', borderRadius:8, color:'#fff', padding:'6px 14px', fontWeight:700, cursor:'pointer', fontSize:13 }}>✕ Fermer</button>
            </div>

            <div style={{ overflowY:'auto', padding:20, flex:1 }}>
              {selectedCycle===null ? (
                /* LIST OF CYCLES */
                <div>
                  {(bandes[selBande].historique||[]).length===0
                    ? <div style={{ textAlign:'center', color:'#94a3b8', padding:40 }}>Aucun cycle clôturé</div>
                    : [...(bandes[selBande].historique||[])].reverse().map((cycle, i) => (
                      <div key={i} onClick={()=>setSelectedCycle(cycle)} style={{ background:'#fff', borderRadius:14, border:'1.5px solid #e2e8f0', padding:18, marginBottom:12, cursor:'pointer', transition:'box-shadow 0.2s' }}
                        onMouseEnter={e=>e.currentTarget.style.boxShadow='0 4px 16px #0002'}
                        onMouseLeave={e=>e.currentTarget.style.boxShadow='none'}>
                        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
                          <div>
                            <div style={{ fontWeight:700, fontSize:14, color:'#1e293b' }}>{cycle.lot}</div>
                            <div style={{ fontSize:12, color:'#64748b' }}>{cycle.dateEntree} → {cycle.dateFin} · Clôturé le {cycle.clotureLe}</div>
                          </div>
                          <span style={{ background:'#f1f5f9', color:'#475569', borderRadius:99, padding:'3px 12px', fontSize:11, fontWeight:700 }}>👁 Voir le détail →</span>
                        </div>
                        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
                          {[
                            { label:'Effectif', value:cycle.effectifInitial, color:'#16a34a', icon:'🐔' },
                            { label:'Mortalité', value:`${((cycle.mortalite/cycle.effectifInitial)*100).toFixed(1)}%`, color:'#dc2626', icon:'💀' },
                            { label:'Ventes', value:`${(cycle.totalVentes/1000).toFixed(0)}k F`, color:'#2563eb', icon:'📈' },
                            { label:'Bénéfice', value:`${cycle.benefice>=0?'+':''}${(cycle.benefice/1000).toFixed(0)}k F`, color:cycle.benefice>=0?'#16a34a':'#dc2626', icon:'💰' },
                          ].map(s=>(
                            <div key={s.label} style={{ background:'#f8fafc', borderRadius:10, padding:'10px 12px', textAlign:'center' }}>
                              <div style={{ fontSize:16, marginBottom:2 }}>{s.icon}</div>
                              <div style={{ fontSize:13, fontWeight:800, color:s.color }}>{s.value}</div>
                              <div style={{ fontSize:10, color:'#94a3b8', fontWeight:700 }}>{s.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  }
                </div>
              ) : (
                /* DETAIL OF ONE CYCLE */
                <div>
                  <button onClick={()=>setSelectedCycle(null)} style={{ background:'#e2e8f0', border:'none', borderRadius:8, color:'#475569', padding:'6px 14px', fontWeight:700, cursor:'pointer', fontSize:12, marginBottom:16 }}>← Retour à la liste</button>
                  <div style={{ fontWeight:800, fontSize:16, color:'#1e293b', marginBottom:4 }}>{selectedCycle.lot}</div>
                  <div style={{ fontSize:12, color:'#64748b', marginBottom:18 }}>{selectedCycle.dateEntree} → {selectedCycle.dateFin}</div>

                  {/* BILAN */}
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:10, marginBottom:18 }}>
                    {[
                      { label:'Effectif initial', value:selectedCycle.effectifInitial, color:'#16a34a', icon:'🐔' },
                      { label:'Mortalité', value:`${selectedCycle.mortalite} (${((selectedCycle.mortalite/selectedCycle.effectifInitial)*100).toFixed(1)}%)`, color:'#dc2626', icon:'💀' },
                      { label:'Total ventes', value:`${selectedCycle.totalVentes.toLocaleString()} F`, color:'#2563eb', icon:'📈' },
                      { label:'Total dépenses', value:`${selectedCycle.totalDepenses.toLocaleString()} F`, color:'#d97706', icon:'📉' },
                      { label:'Aliment', value:`${selectedCycle.totalAlim.toLocaleString()} F`, color:'#7c3aed', icon:'🌾' },
                      { label:'Bénéfice net', value:`${selectedCycle.benefice>=0?'+':''}${selectedCycle.benefice.toLocaleString()} F`, color:selectedCycle.benefice>=0?'#16a34a':'#dc2626', icon:'💰' },
                    ].map(s=>(
                      <div key={s.label} style={{ background:'#fff', border:`2px solid ${s.color}22`, borderRadius:12, padding:'12px 14px' }}>
                        <div style={{ fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:1 }}>{s.label}</div>
                        <div style={{ fontSize:18, fontWeight:800, color:s.color, marginTop:2 }}>{s.icon} {s.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* TABLES READ-ONLY */}
                  {[
                    { title:'🌾 Alimentation', data:selectedCycle.alimentation, headers:['Date','Type','Qté (kg)','Coût'], rows:r=>[r.date, r.type, r.quantite, `${(r.quantite*prixParType(config,r.type)).toLocaleString()} F`] },
                    { title:'💀 Mortalités', data:selectedCycle.mortalites, headers:['Date','Nombre','Cause'], rows:r=>[r.date, r.nombre, r.cause] },
                    { title:'📈 Ventes', data:selectedCycle.ventes, headers:['Date','Quantité','Prix/u','Total','Acheteur'], rows:r=>[r.date, r.quantite, `${r.prixUnit} F`, `${(r.quantite*r.prixUnit).toLocaleString()} F`, r.acheteur] },
                    { title:'📉 Dépenses', data:selectedCycle.depenses, headers:['Date','Catégorie','Montant'], rows:r=>[r.date, r.categorie, `${r.montant.toLocaleString()} F`] },
                    { title:'💉 Prophylaxie', data:selectedCycle.prophylaxie, headers:['Date','Acte','Produit','Coût','Statut'], rows:r=>[r.date, r.acte, r.produit, `${r.cout.toLocaleString()} F`, r.statut] },
                    { title:'⚖️ Pesées', data:selectedCycle.pesees, headers:['Semaine','Date','Poids (g)','Objectif (g)'], rows:r=>[`S${r.semaine}`, r.date, `${r.poidsMoyen}g`, `${r.objectif}g`] },
                  ].map(section=>(
                    <div key={section.title} style={{ marginBottom:16 }}>
                      <div style={{ fontWeight:700, fontSize:13, color:'#1e293b', marginBottom:8 }}>{section.title}</div>
                      <div style={{ background:'#fff', borderRadius:12, border:'1.5px solid #e2e8f0', overflow:'hidden' }}>
                        <div style={{ overflowX:'auto' }}>
                          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
                            <thead><tr style={{ background:'#f8fafc' }}>{section.headers.map(h=><th key={h} style={{ padding:'8px 12px', textAlign:'left', fontWeight:700, color:'#64748b', fontSize:10, textTransform:'uppercase' }}>{h}</th>)}</tr></thead>
                            <tbody>
                              {section.data.length===0
                                ? <tr><td colSpan={section.headers.length} style={{ padding:12, color:'#94a3b8', textAlign:'center' }}>Aucune donnée</td></tr>
                                : section.data.map((r,i)=>(
                                  <tr key={i} style={{ borderTop:'1px solid #f1f5f9', background:i%2===0?'#fff':'#fafbfc' }}>
                                    {section.rows(r).map((c,j)=><td key={j} style={{ padding:'8px 12px', color:'#1e293b' }}>{c}</td>)}
                                  </tr>
                                ))
                              }
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
