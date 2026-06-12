import { useState, useEffect } from "react";

const SECTIONS = [
  { id: "laub", label: "Laubarbeiten", icon: "🍂" },
  { id: "erde", label: "Erdarbeiten", icon: "🟫" },
  { id: "holz", label: "Holzarbeiten", icon: "🪵" },
  { id: "stein", label: "Steinarbeiten", icon: "🪨" },
];
const PRIORITIES = [
  { id: "high", label: "Dringend", color: "#C0392B" },
  { id: "mid", label: "Diese Woche", color: "#E67E22" },
  { id: "low", label: "Irgendwann", color: "#7B8B6F" },
];
const SAMPLE_TASKS = [
  { id: 1, title: "Einfahrtsberm nachverdichten", section: "erde", priority: "high", done: false, notes: "Nach Regen aufgeweicht", trail: "Hexenwald", author: "System", photos: [] },
  { id: 2, title: "Absprunglippe Kicker #3 formen", section: "erde", priority: "mid", done: false, notes: "Abflugwinkel zu steil", trail: "Hexenwald", author: "System", photos: [] },
  { id: 3, title: "Sickerlinie graben", section: "erde", priority: "high", done: false, notes: "Wasser steht nach Regen", trail: "Bärenrücken", author: "System", photos: [] },
  { id: 4, title: "Umgefallene Buche wegräumen", section: "holz", priority: "mid", done: true, notes: "", trail: "Bärenrücken", author: "System", photos: [] },
  { id: 5, title: "Steinpflaster vor Brücke setzen", section: "stein", priority: "low", done: false, notes: "Ca. 2m²", trail: "Fuchspfad", author: "System", photos: [] },
  { id: 6, title: "Laub von Einfahrt räumen", section: "laub", priority: "low", done: false, notes: "Rutschgefahr", trail: "Fuchspfad", author: "System", photos: [] },
];

function genCode() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({length:6},()=>c[Math.floor(Math.random()*c.length)]).join("");
}
function loadGroup(code) {
  try { const s = localStorage.getItem("tg_"+code); return s ? JSON.parse(s) : null; } catch { return null; }
}
function saveGroup(code, data) {
  try { localStorage.setItem("tg_"+code, JSON.stringify(data)); } catch {}
}

export default function App() {
  const [screen, setScreen] = useState("login");
  const [userName, setUserName] = useState(() => localStorage.getItem("tb_user") || "");
  const [groupCode, setGroupCode] = useState(() => localStorage.getItem("tb_code") || "");
  const [joinInput, setJoinInput] = useState("");
  const [loginMode, setLoginMode] = useState("join");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tasks, setTasksRaw] = useState([]);
  const [trails, setTrailsRaw] = useState([]);
  const [members, setMembersRaw] = useState([]);
  const [view, setView] = useState("board");
  const [filterTrail, setFilterTrail] = useState("Alle");
  const [filterSection, setFilterSection] = useState("all");
  const [newTask, setNewTask] = useState({ title: "", section: "laub", priority: "mid", notes: "", trail: "" });
  const [selectedTask, setSelectedTask] = useState(null);
  const [activeTab, setActiveTab] = useState("offen");
  const [newTrailName, setNewTrailName] = useState("");
  const [editingTrail, setEditingTrail] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  useEffect(() => {
    const u = localStorage.getItem("tb_user");
    const c = localStorage.getItem("tb_code");
    if (u && c) {
      const data = loadGroup(c);
      if (data) { setTasksRaw(data.tasks||[]); setTrailsRaw(data.trails||[]); setMembersRaw(data.members||[]); setNewTask(t=>({...t,trail:data.trails?.[0]||""})); setScreen("app"); }
    }
  }, []);

  useEffect(() => {
    if (screen !== "app") return;
    const id = setInterval(() => {
      const data = loadGroup(groupCode);
      if (data) { setTasksRaw(data.tasks||[]); setTrailsRaw(data.trails||[]); setMembersRaw(data.members||[]); }
    }, 8000);
    return () => clearInterval(id);
  }, [screen, groupCode]);

  function persist(t, tr, m) { saveGroup(groupCode, {tasks:t, trails:tr, members:m}); }
  function setTasks(fn) { setTasksRaw(prev => { const next = typeof fn==="function"?fn(prev):fn; persist(next,trails,members); return next; }); }
  function setTrails(fn) { setTrailsRaw(prev => { const next = typeof fn==="function"?fn(prev):fn; persist(tasks,next,members); return next; }); }

  function handleCreate() {
    if (!userName.trim()) { setLoginError("Bitte gib deinen Namen ein."); return; }
    setLoading(true);
    const code = genCode();
    const m = [userName.trim()];
    saveGroup(code, {tasks:SAMPLE_TASKS, trails:["Hexenwald","Bärenrücken","Fuchspfad"], members:m});
    localStorage.setItem("tb_user", userName.trim()); localStorage.setItem("tb_code", code);
    setGroupCode(code); setTasksRaw(SAMPLE_TASKS); setTrailsRaw(["Hexenwald","Bärenrücken","Fuchspfad"]); setMembersRaw(m);
    setNewTask(t=>({...t,trail:"Hexenwald"})); setLoading(false); setScreen("app");
  }
  function handleJoin() {
    const code = joinInput.trim().toUpperCase();
    if (!userName.trim()) { setLoginError("Bitte gib deinen Namen ein."); return; }
    if (code.length < 4) { setLoginError("Bitte gib den Gruppen-Code ein."); return; }
    setLoading(true);
    const data = loadGroup(code);
    if (!data) { setLoginError("Gruppe nicht gefunden. Code prüfen?"); setLoading(false); return; }
    const nm = data.members.includes(userName.trim()) ? data.members : [...data.members, userName.trim()];
    saveGroup(code, {...data, members:nm});
    localStorage.setItem("tb_user", userName.trim()); localStorage.setItem("tb_code", code);
    setGroupCode(code); setTasksRaw(data.tasks||[]); setTrailsRaw(data.trails||[]); setMembersRaw(nm);
    setNewTask(t=>({...t,trail:data.trails?.[0]||""})); setLoading(false); setScreen("app");
  }
  function logout() { localStorage.removeItem("tb_user"); localStorage.removeItem("tb_code"); setScreen("login"); setUserName(""); setGroupCode(""); }

  const sec = id => SECTIONS.find(s=>s.id===id);
  const pri = id => PRIORITIES.find(p=>p.id===id);
  const allTrails = ["Alle",...trails];
  const openCount = tasks.filter(t=>!t.done).length;
  const urgentCount = tasks.filter(t=>!t.done&&t.priority==="high").length;
  const doneCount = tasks.filter(t=>t.done).length;
  const filtered = tasks.filter(t => {
    if (activeTab==="erledigt") return t.done;
    if (!t.done) { if (filterTrail!=="Alle"&&t.trail!==filterTrail) return false; if (filterSection!=="all"&&t.section!==filterSection) return false; return true; }
    return false;
  });

  function toggleDone(id) { setTasks(prev=>prev.map(t=>t.id===id?{...t,done:!t.done}:t)); }
  function addTaskFn() {
    if (!newTask.title.trim()) return;
    setTasks(prev=>[{...newTask,id:Date.now(),done:false,author:userName,photos:[]},...prev]);
    setNewTask({title:"",section:"laub",priority:"mid",notes:"",trail:trails[0]||""});
    setView("board");
  }
  function deleteTask(id) { setTasks(prev=>prev.filter(t=>t.id!==id)); setSelectedTask(null); }
  function addTrail() { const n=newTrailName.trim(); if(!n||trails.includes(n))return; setTrails(prev=>[...prev,n]); setNewTrailName(""); }
  function saveEdit() {
    const n=editingTrail.value.trim();
    if(!n||(n!==editingTrail.original&&trails.includes(n)))return;
    setTrails(prev=>prev.map(t=>t===editingTrail.original?n:t));
    setTasks(prev=>prev.map(t=>t.trail===editingTrail.original?{...t,trail:n}:t));
    if(filterTrail===editingTrail.original)setFilterTrail(n);
    setEditingTrail(null);
  }
  function doDelete(trail) { setTrails(prev=>prev.filter(t=>t!==trail)); setTasks(prev=>prev.filter(t=>t.trail!==trail)); if(filterTrail===trail)setFilterTrail("Alle"); setDeleteConfirm(null); }
  const taskCountForTrail = trail => tasks.filter(t=>t.trail===trail&&!t.done).length;
  function copyCode() { navigator.clipboard?.writeText(groupCode).catch(()=>{}); setCopied(true); setTimeout(()=>setCopied(false),2000); }

  // Photo helpers
  function handlePhotoUpload(taskId, e) {
    const file = e.target.files[0];
    if (!file) return;
    // Resize before storing
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 800;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) { if (w > h) { h = Math.round(h*MAX/w); w=MAX; } else { w=Math.round(w*MAX/h); h=MAX; } }
      const canvas = document.createElement("canvas");
      canvas.width=w; canvas.height=h;
      canvas.getContext("2d").drawImage(img,0,0,w,h);
      const data = canvas.toDataURL("image/jpeg", 0.75);
      URL.revokeObjectURL(url);
      setTasks(prev => prev.map(t => t.id===taskId ? {...t, photos:[...(t.photos||[]),data]} : t));
      setSelectedTask(prev => prev ? {...prev, photos:[...(prev.photos||[]),data]} : prev);
    };
    img.src = url;
  }
  function deletePhoto(taskId, idx) {
    setTasks(prev => prev.map(t => t.id===taskId ? {...t, photos:(t.photos||[]).filter((_,i)=>i!==idx)} : t));
    setSelectedTask(prev => prev ? {...prev, photos:(prev.photos||[]).filter((_,i)=>i!==idx)} : prev);
  }

  // ── LOGIN ─────────────────────────────────────────────────
  if (screen === "login") return (
    <div style={S.shell}>
      <div style={S.loginHeader}><div style={S.appName}>TRAIL BUILDER</div><div style={{...S.appSub,fontSize:13,marginTop:4}}>ESCHENBURG</div></div>
      <div style={S.loginBody}>
        <div style={S.loginCard}>
          <label style={S.fieldLabel}>Dein Name</label>
          <input style={S.input} placeholder="z.B. Max" value={userName} onChange={e=>{setUserName(e.target.value);setLoginError("");}} />
          <div style={S.loginTabs}>
            <button onClick={()=>{setLoginMode("join");setLoginError("");}} style={{...S.loginTab,...(loginMode==="join"?S.loginTabActive:{})}}>Gruppe beitreten</button>
            <button onClick={()=>{setLoginMode("create");setLoginError("");}} style={{...S.loginTab,...(loginMode==="create"?S.loginTabActive:{})}}>Neue Gruppe</button>
          </div>
          {loginMode==="join" ? <>
            <label style={S.fieldLabel}>Gruppen-Code</label>
            <input style={{...S.input,letterSpacing:"0.2em",fontSize:20,fontWeight:800,textTransform:"uppercase"}} placeholder="z.B. AB3X9Z" value={joinInput} onChange={e=>{setJoinInput(e.target.value.toUpperCase());setLoginError("");}} maxLength={6} />
            {loginError&&<div style={S.loginError}>{loginError}</div>}
            <button onClick={handleJoin} style={S.saveBtn} disabled={loading}>{loading?"Laden…":"Beitreten →"}</button>
          </> : <>
            <div style={S.infoBox}>Es wird eine neue Gruppe erstellt. Du bekommst einen Code den du mit deiner Crew teilen kannst.</div>
            {loginError&&<div style={S.loginError}>{loginError}</div>}
            <button onClick={handleCreate} style={S.saveBtn} disabled={loading}>{loading?"Erstelle…":"Gruppe erstellen →"}</button>
          </>}
        </div>
      </div>
    </div>
  );

  // ── LIGHTBOX ──────────────────────────────────────────────
  if (lightboxPhoto) return (
    <div style={S.lightbox} onClick={()=>setLightboxPhoto(null)}>
      <img src={lightboxPhoto} style={S.lightboxImg} alt="Foto" />
      <div style={S.lightboxClose}>✕</div>
    </div>
  );

  // ── INVITE ────────────────────────────────────────────────
  if (showInvite) return (
    <div style={S.shell}>
      <div style={S.addHeader}><button onClick={()=>setShowInvite(false)} style={S.backBtn}>← Zurück</button><h2 style={S.addTitle}>Crew einladen</h2></div>
      <div style={S.addBody}>
        <div style={S.infoBox}>Teile diesen Code mit deiner Crew. Wer ihn eingibt, sieht und bearbeitet dieselben Trails und Aufgaben.</div>
        <div style={S.codeDisplay}><div style={S.codeLabel}>Gruppen-Code</div><div style={S.codeBig}>{groupCode}</div></div>
        <button onClick={copyCode} style={S.saveBtn}>{copied?"✓ Kopiert!":"Code kopieren"}</button>
        <label style={{...S.fieldLabel,marginTop:8}}>Mitglieder ({members.length})</label>
        {members.map((m,i)=>(
          <div key={i} style={S.memberRow}>
            <div style={S.memberAvatar}>{m[0]?.toUpperCase()}</div>
            <span style={S.memberName}>{m}{m===userName?" (du)":""}</span>
          </div>
        ))}
        <button onClick={logout} style={{...S.deleteBtn,marginTop:16}}>Abmelden</button>
      </div>
    </div>
  );

  // ── TRAILS ────────────────────────────────────────────────
  if (view==="trails") return (
    <div style={S.shell}>
      <div style={S.addHeader}><button onClick={()=>{setView("board");setEditingTrail(null);setDeleteConfirm(null);}} style={S.backBtn}>← Zurück</button><h2 style={S.addTitle}>Trails verwalten</h2></div>
      <div style={S.addBody}>
        <label style={S.fieldLabel}>Neuer Trail</label>
        <div style={{display:"flex",gap:8}}>
          <input style={{...S.input,flex:1}} placeholder="Trail-Name..." value={newTrailName} onChange={e=>setNewTrailName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTrail()} />
          <button onClick={addTrail} style={S.addTrailBtn}>+</button>
        </div>
        <label style={{...S.fieldLabel,marginTop:8}}>Deine Trails</label>
        {trails.map(trail=>(
          <div key={trail} style={S.trailRow}>
            {editingTrail?.original===trail ? (
              <div style={S.trailEditRow}>
                <input style={{...S.input,flex:1,padding:"9px 12px",fontSize:14}} value={editingTrail.value} onChange={e=>setEditingTrail(p=>({...p,value:e.target.value}))} onKeyDown={e=>{if(e.key==="Enter")saveEdit();if(e.key==="Escape")setEditingTrail(null);}} autoFocus />
                <button onClick={saveEdit} style={S.trailSaveBtn}>✓</button>
                <button onClick={()=>setEditingTrail(null)} style={S.trailCancelBtn}>✕</button>
              </div>
            ) : deleteConfirm===trail ? (
              <div style={S.trailDeleteConfirm}>
                <span style={{color:"#E8E0D0",fontSize:13,flex:1}}>"{trail}" + {taskCountForTrail(trail)} Tasks löschen?</span>
                <button onClick={()=>doDelete(trail)} style={S.trailDeleteYes}>Löschen</button>
                <button onClick={()=>setDeleteConfirm(null)} style={S.trailCancelBtn}>Nein</button>
              </div>
            ) : (
              <>
                <div style={S.trailInfo}><span style={S.trailName}>{trail}</span><span style={S.trailTaskCount}>{taskCountForTrail(trail)} offen</span></div>
                <div style={S.trailActions}>
                  <button onClick={()=>setEditingTrail({original:trail,value:trail})} style={S.trailEditBtn}>✏️</button>
                  <button onClick={()=>setDeleteConfirm(trail)} style={S.trailDelBtn}>🗑️</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // ── DETAIL ────────────────────────────────────────────────
  if (selectedTask) {
    const t = tasks.find(tk=>tk.id===selectedTask.id) || selectedTask;
    return (
      <div style={S.shell}>
        <div style={S.detailHeader}>
          <button onClick={()=>setSelectedTask(null)} style={S.backBtn}>← Zurück</button>
          <span style={{...S.priorityPill,background:pri(t.priority)?.color}}>{pri(t.priority)?.label}</span>
        </div>
        <div style={S.detailBody}>
          <div style={S.detailIcon}>{sec(t.section)?.icon}</div>
          <h2 style={S.detailTitle}>{t.title}</h2>
          <div style={S.detailMeta}>
            <span style={S.trailChip}>{t.trail}</span>
            <span style={S.sectionChip}>{sec(t.section)?.label}</span>
          </div>
          {t.author&&<div style={{textAlign:"center",fontSize:12,color:"#666"}}>von {t.author}</div>}
          {t.notes
            ? <div style={S.notesBox}><div style={S.notesLabel}>Notizen</div><div style={S.notesText}>{t.notes}</div></div>
            : <div style={{...S.notesBox,opacity:0.4}}><div style={S.notesText}>Keine Notizen</div></div>}

          {/* FOTOS */}
          <div>
            <div style={S.notesLabel}>Fotos ({(t.photos||[]).length})</div>
            {(t.photos||[]).length > 0 && (
              <div style={S.photoGrid}>
                {(t.photos||[]).map((src,idx)=>(
                  <div key={idx} style={S.photoThumbWrap}>
                    <img src={src} style={S.photoThumb} onClick={()=>setLightboxPhoto(src)} alt={"Foto "+(idx+1)} />
                    <button onClick={()=>deletePhoto(t.id,idx)} style={S.photoDeleteBtn}>✕</button>
                  </div>
                ))}
              </div>
            )}
            <label style={S.photoUploadBtn}>
              📷 Foto aufnehmen / hinzufügen
              <input type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>handlePhotoUpload(t.id,e)} />
            </label>
          </div>

          <button onClick={()=>toggleDone(t.id)} style={{...S.doneBtn,background:t.done?"#7B8B6F":"#2D5016"}}>
            {t.done?"✓ Erledigt – Rückgängig":"Als erledigt markieren"}
          </button>
          <button onClick={()=>deleteTask(t.id)} style={S.deleteBtn}>Aufgabe löschen</button>
        </div>
      </div>
    );
  }

  // ── ADD TASK ──────────────────────────────────────────────
  if (view==="add") return (
    <div style={S.shell}>
      <div style={S.addHeader}><button onClick={()=>setView("board")} style={S.backBtn}>← Zurück</button><h2 style={S.addTitle}>Neue Aufgabe</h2></div>
      <div style={S.addBody}>
        <label style={S.fieldLabel}>Titel *</label>
        <input style={S.input} placeholder="Was muss gemacht werden?" value={newTask.title} onChange={e=>setNewTask(p=>({...p,title:e.target.value}))} />
        <label style={S.fieldLabel}>Trail</label>
        <div style={S.chipRow}>{trails.map(tr=><button key={tr} onClick={()=>setNewTask(p=>({...p,trail:tr}))} style={{...S.chip,...(newTask.trail===tr?S.chipActive:{})}}>{tr}</button>)}</div>
        <label style={S.fieldLabel}>Kategorie</label>
        <div style={S.chipRow}>{SECTIONS.map(s=><button key={s.id} onClick={()=>setNewTask(p=>({...p,section:s.id}))} style={{...S.chip,...(newTask.section===s.id?S.chipActive:{})}}>{s.icon} {s.label}</button>)}</div>
        <label style={S.fieldLabel}>Priorität</label>
        <div style={S.chipRow}>{PRIORITIES.map(pr=><button key={pr.id} onClick={()=>setNewTask(p=>({...p,priority:pr.id}))} style={{...S.chip,...(newTask.priority===pr.id?{background:pr.color,color:"#fff",borderColor:pr.color}:{})}}>{pr.label}</button>)}</div>
        <label style={S.fieldLabel}>Notizen</label>
        <textarea style={S.textarea} placeholder="Details, Materialien, Maße..." value={newTask.notes} onChange={e=>setNewTask(p=>({...p,notes:e.target.value}))} />
        <button onClick={addTaskFn} style={S.saveBtn}>Aufgabe speichern</button>
      </div>
    </div>
  );

  // ── BOARD ─────────────────────────────────────────────────
  return (
    <div style={S.shell}>
      <div style={S.header}>
        <div style={S.headerTop}>
          <div><div style={S.appName}>TRAIL BUILDER</div><div style={S.appSub}>ESCHENBURG · {groupCode} · {members.length} Mitglied{members.length!==1?"er":""}</div></div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>setShowInvite(true)} style={S.iconBtn}>👥</button>
            <button onClick={()=>setView("trails")} style={S.iconBtn}>🗺️</button>
            <button onClick={()=>setView("add")} style={S.addBtn}>+</button>
          </div>
        </div>
        <div style={S.statsRow}>
          <div style={S.statBox}><span style={S.statNum}>{openCount}</span><span style={S.statLabel}>offen</span></div>
          <div style={{width:1,background:"rgba(255,255,255,0.15)",margin:"0 8px"}}/>
          <div style={S.statBox}><span style={{...S.statNum,color:"#E74C3C"}}>{urgentCount}</span><span style={S.statLabel}>dringend</span></div>
          <div style={{width:1,background:"rgba(255,255,255,0.15)",margin:"0 8px"}}/>
          <div style={S.statBox}><span style={{...S.statNum,color:"#7B8B6F"}}>{doneCount}</span><span style={S.statLabel}>erledigt</span></div>
        </div>
      </div>
      <div style={S.tabs}>
        {["offen","erledigt"].map(tab=>(
          <button key={tab} onClick={()=>setActiveTab(tab)} style={{...S.tab,...(activeTab===tab?S.tabActive:{})}}>{tab.charAt(0).toUpperCase()+tab.slice(1)}</button>
        ))}
      </div>
      {activeTab==="offen"&&(
        <div style={S.filters}>
          <div style={S.filterRow}>{allTrails.map(tr=><button key={tr} onClick={()=>setFilterTrail(tr)} style={{...S.filterChip,...(filterTrail===tr?S.filterChipActive:{})}}>{tr}</button>)}</div>
          <div style={S.filterRow}>
            <button onClick={()=>setFilterSection("all")} style={{...S.filterChip,...(filterSection==="all"?S.filterChipActive:{})}}>Alle</button>
            {SECTIONS.map(s=><button key={s.id} onClick={()=>setFilterSection(s.id)} style={{...S.filterChip,...(filterSection===s.id?S.filterChipActive:{})}}>{s.icon}</button>)}
          </div>
        </div>
      )}
      <div style={S.taskList}>
        {filtered.length===0&&<div style={S.empty}>{activeTab==="erledigt"?"Noch nichts erledigt.":"Alles sauber!"}</div>}
        {filtered.map(t=>(
          <div key={t.id} style={S.taskCard} onClick={()=>setSelectedTask(t)}>
            <div style={{...S.priorityStripe,background:pri(t.priority)?.color}}/>
            <div style={S.taskCheckArea} onClick={e=>{e.stopPropagation();toggleDone(t.id);}}>
              <div style={{...S.checkbox,...(t.done?S.checkboxDone:{})}}>{t.done&&<span style={{color:"#fff",fontSize:12}}>✓</span>}</div>
            </div>
            <div style={S.taskContent}>
              <div style={{...S.taskTitle,textDecoration:t.done?"line-through":"none",opacity:t.done?0.5:1}}>{t.title}</div>
              <div style={S.taskMeta}>
                <span style={S.sectionBadge}>{sec(t.section)?.icon} {sec(t.section)?.label}</span>
                <span style={S.trailBadge}>{t.trail}</span>
                {(t.photos||[]).length>0&&<span style={S.photoBadge}>📷 {t.photos.length}</span>}
                {t.author&&<span style={S.authorBadge}>👤 {t.author}</span>}
              </div>
            </div>
            <div style={S.taskArrow}>›</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const S = {
  shell:{fontFamily:"'system-ui',-apple-system,sans-serif",background:"#1A1A18",minHeight:"100vh",maxWidth:430,margin:"0 auto",color:"#E8E0D0",display:"flex",flexDirection:"column"},
  header:{background:"linear-gradient(160deg,#2D5016 0%,#1C3B0A 60%,#0F2206 100%)",padding:"52px 20px 20px",borderBottom:"3px solid #4A7C2A"},
  headerTop:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16},
  appName:{fontSize:20,fontWeight:900,letterSpacing:"0.12em",color:"#E8E0D0",lineHeight:1},
  appSub:{fontSize:10,letterSpacing:"0.05em",color:"#7FB85A",marginTop:3},
  addBtn:{width:44,height:44,borderRadius:"50%",background:"#4A7C2A",color:"#fff",fontSize:26,fontWeight:300,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},
  iconBtn:{width:44,height:44,borderRadius:"50%",background:"rgba(255,255,255,0.1)",fontSize:20,border:"1px solid rgba(255,255,255,0.15)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},
  statsRow:{display:"flex",alignItems:"center"},
  statBox:{display:"flex",flexDirection:"column",alignItems:"center",flex:1},
  statNum:{fontSize:22,fontWeight:800,color:"#E8E0D0",lineHeight:1},
  statLabel:{fontSize:10,color:"#7FB85A",letterSpacing:"0.1em",textTransform:"uppercase",marginTop:2},
  tabs:{display:"flex",background:"#222220",borderBottom:"1px solid #333"},
  tab:{flex:1,padding:"12px 0",background:"none",border:"none",color:"#666",fontSize:14,fontWeight:600,cursor:"pointer"},
  tabActive:{color:"#7FB85A",borderBottom:"2px solid #7FB85A"},
  filters:{background:"#1E1E1C",padding:"10px 16px",borderBottom:"1px solid #2A2A28"},
  filterRow:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:6},
  filterChip:{padding:"4px 10px",borderRadius:20,border:"1px solid #333",background:"none",color:"#999",fontSize:12,cursor:"pointer"},
  filterChipActive:{background:"#2D5016",border:"1px solid #4A7C2A",color:"#A8D880"},
  taskList:{flex:1,overflowY:"auto",padding:"12px 0"},
  taskCard:{display:"flex",alignItems:"center",background:"#242422",margin:"0 16px 10px",borderRadius:12,overflow:"hidden",cursor:"pointer",border:"1px solid #2E2E2B"},
  priorityStripe:{width:4,alignSelf:"stretch",flexShrink:0},
  taskCheckArea:{padding:"14px 10px 14px 14px",flexShrink:0},
  checkbox:{width:22,height:22,borderRadius:6,border:"2px solid #444",display:"flex",alignItems:"center",justifyContent:"center",background:"transparent"},
  checkboxDone:{background:"#2D5016",border:"2px solid #4A7C2A"},
  taskContent:{flex:1,padding:"12px 0"},
  taskTitle:{fontSize:15,fontWeight:600,color:"#E8E0D0",marginBottom:5,lineHeight:1.3},
  taskMeta:{display:"flex",gap:6,flexWrap:"wrap"},
  sectionBadge:{fontSize:11,color:"#888",background:"#1A1A18",padding:"2px 7px",borderRadius:4},
  trailBadge:{fontSize:11,color:"#7FB85A",background:"#1A2E0D",padding:"2px 7px",borderRadius:4},
  photoBadge:{fontSize:11,color:"#6BA3D6",background:"#0D1A2E",padding:"2px 7px",borderRadius:4},
  authorBadge:{fontSize:11,color:"#888",padding:"2px 7px",borderRadius:4},
  taskArrow:{fontSize:22,color:"#444",padding:"0 14px 0 8px"},
  empty:{textAlign:"center",color:"#555",marginTop:60,fontSize:15},
  detailHeader:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"52px 20px 16px",background:"#1C3B0A",borderBottom:"1px solid #2D5016"},
  backBtn:{background:"none",border:"none",color:"#7FB85A",fontSize:15,cursor:"pointer",padding:0,fontWeight:600},
  priorityPill:{fontSize:12,fontWeight:700,color:"#fff",padding:"4px 12px",borderRadius:20},
  detailBody:{padding:"24px 20px",display:"flex",flexDirection:"column",gap:14,overflowY:"auto"},
  detailIcon:{fontSize:48,textAlign:"center"},
  detailTitle:{fontSize:22,fontWeight:800,color:"#E8E0D0",textAlign:"center",margin:0,lineHeight:1.3},
  detailMeta:{display:"flex",justifyContent:"center",gap:8},
  trailChip:{fontSize:13,color:"#7FB85A",background:"#1A2E0D",padding:"4px 12px",borderRadius:20,fontWeight:600},
  sectionChip:{fontSize:13,color:"#888",background:"#1A1A18",padding:"4px 12px",borderRadius:20},
  notesBox:{background:"#1A1A18",borderRadius:10,padding:"14px 16px",border:"1px solid #2E2E2B"},
  notesLabel:{fontSize:11,color:"#7FB85A",letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:6,fontWeight:700},
  notesText:{fontSize:15,color:"#C0B8A8",lineHeight:1.5},
  photoGrid:{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6,marginBottom:10,marginTop:8},
  photoThumbWrap:{position:"relative",aspectRatio:"1",borderRadius:8,overflow:"hidden"},
  photoThumb:{width:"100%",height:"100%",objectFit:"cover",cursor:"pointer"},
  photoDeleteBtn:{position:"absolute",top:3,right:3,width:20,height:20,borderRadius:"50%",background:"rgba(0,0,0,0.7)",border:"none",color:"#fff",fontSize:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0},
  photoUploadBtn:{display:"block",width:"100%",padding:"12px",borderRadius:12,border:"2px dashed #2D5016",background:"#1A2E0D",color:"#7FB85A",fontSize:14,fontWeight:600,cursor:"pointer",textAlign:"center",boxSizing:"border-box",marginTop:4},
  lightbox:{position:"fixed",inset:0,background:"rgba(0,0,0,0.95)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:999,cursor:"pointer"},
  lightboxImg:{maxWidth:"95vw",maxHeight:"90vh",objectFit:"contain",borderRadius:8},
  lightboxClose:{position:"absolute",top:20,right:20,color:"#fff",fontSize:24,fontWeight:700},
  doneBtn:{width:"100%",padding:"15px",borderRadius:12,border:"none",color:"#fff",fontSize:16,fontWeight:700,cursor:"pointer"},
  deleteBtn:{width:"100%",padding:"12px",borderRadius:12,border:"1px solid #3A1A1A",background:"#1A0D0D",color:"#883333",fontSize:14,cursor:"pointer"},
  addHeader:{display:"flex",alignItems:"center",gap:16,padding:"52px 20px 16px",background:"#1C3B0A",borderBottom:"1px solid #2D5016"},
  addTitle:{color:"#E8E0D0",margin:0,fontSize:18,fontWeight:800},
  addBody:{padding:"20px",display:"flex",flexDirection:"column",gap:12,overflowY:"auto"},
  fieldLabel:{fontSize:11,color:"#7FB85A",letterSpacing:"0.1em",textTransform:"uppercase",fontWeight:700,marginBottom:-6},
  input:{background:"#242422",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#E8E0D0",fontSize:15,width:"100%",boxSizing:"border-box",outline:"none"},
  textarea:{background:"#242422",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#E8E0D0",fontSize:15,width:"100%",boxSizing:"border-box",outline:"none",minHeight:80,resize:"none",fontFamily:"inherit"},
  chipRow:{display:"flex",gap:8,flexWrap:"wrap"},
  chip:{padding:"6px 14px",borderRadius:20,border:"1px solid #333",background:"#1A1A18",color:"#999",fontSize:13,cursor:"pointer",fontFamily:"inherit"},
  chipActive:{background:"#2D5016",border:"1px solid #4A7C2A",color:"#A8D880"},
  saveBtn:{width:"100%",padding:"15px",borderRadius:12,border:"none",background:"#2D5016",color:"#fff",fontSize:16,fontWeight:700,cursor:"pointer",marginTop:8},
  addTrailBtn:{width:46,height:46,borderRadius:10,background:"#2D5016",border:"none",color:"#fff",fontSize:24,cursor:"pointer",flexShrink:0},
  trailRow:{background:"#242422",borderRadius:12,padding:"12px 14px",border:"1px solid #2E2E2B",display:"flex",alignItems:"center",gap:8},
  trailInfo:{flex:1,display:"flex",flexDirection:"column",gap:2},
  trailName:{fontSize:15,fontWeight:700,color:"#E8E0D0"},
  trailTaskCount:{fontSize:11,color:"#7FB85A"},
  trailActions:{display:"flex",gap:6},
  trailEditBtn:{background:"#1A1A18",border:"1px solid #333",borderRadius:8,padding:"6px 10px",fontSize:15,cursor:"pointer"},
  trailDelBtn:{background:"#1A0D0D",border:"1px solid #3A1A1A",borderRadius:8,padding:"6px 10px",fontSize:15,cursor:"pointer"},
  trailEditRow:{display:"flex",gap:6,alignItems:"center",width:"100%"},
  trailSaveBtn:{background:"#2D5016",border:"none",borderRadius:8,padding:"8px 12px",color:"#fff",fontSize:15,cursor:"pointer",fontWeight:700},
  trailCancelBtn:{background:"#242422",border:"1px solid #444",borderRadius:8,padding:"8px 12px",color:"#888",fontSize:13,cursor:"pointer"},
  trailDeleteConfirm:{display:"flex",gap:6,alignItems:"center",width:"100%",flexWrap:"wrap"},
  trailDeleteYes:{background:"#8B1A1A",border:"none",borderRadius:8,padding:"8px 12px",color:"#fff",fontSize:13,cursor:"pointer",fontWeight:700},
  loginHeader:{background:"linear-gradient(160deg,#2D5016 0%,#1C3B0A 60%,#0F2206 100%)",padding:"72px 20px 32px",textAlign:"center",borderBottom:"3px solid #4A7C2A"},
  loginBody:{flex:1,padding:20,display:"flex",flexDirection:"column",gap:16},
  loginCard:{background:"#242422",borderRadius:16,padding:20,border:"1px solid #2E2E2B",display:"flex",flexDirection:"column",gap:12},
  loginTabs:{display:"flex",background:"#1A1A18",borderRadius:10,padding:4,gap:4,marginTop:4},
  loginTab:{flex:1,padding:"8px 0",borderRadius:8,border:"none",background:"none",color:"#666",fontSize:13,fontWeight:600,cursor:"pointer"},
  loginTabActive:{background:"#2D5016",color:"#A8D880"},
  loginError:{color:"#E74C3C",fontSize:13,textAlign:"center"},
  infoBox:{background:"#1A2E0D",border:"1px solid #2D5016",borderRadius:10,padding:"12px 14px",fontSize:13,color:"#A8D880",lineHeight:1.5},
  codeDisplay:{background:"#1A1A18",border:"2px dashed #4A7C2A",borderRadius:14,padding:"24px 20px",textAlign:"center"},
  codeLabel:{fontSize:11,color:"#7FB85A",letterSpacing:"0.15em",textTransform:"uppercase",marginBottom:8},
  codeBig:{fontSize:40,fontWeight:900,letterSpacing:"0.25em",color:"#E8E0D0"},
  memberRow:{display:"flex",alignItems:"center",gap:12,background:"#242422",padding:"10px 14px",borderRadius:10,border:"1px solid #2E2E2B"},
  memberAvatar:{width:36,height:36,borderRadius:"50%",background:"#2D5016",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:800,color:"#A8D880",flexShrink:0},
  memberName:{fontSize:15,color:"#E8E0D0",fontWeight:600},
};
