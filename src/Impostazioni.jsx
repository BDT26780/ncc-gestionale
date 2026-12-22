import {useState} from "react";
import {S,supa,fmtD,today,Modal,METODI,REGOLA_BASE} from "./shared.jsx";
import {NOMI_TEMI,TEMI,applicaTema,temaSalvato} from "./temi.js";

// ── IMPOSTAZIONI (rotella) ────────────────────────────────────────────────────
function Impostazioni({regole,setRegole,sugg,setSugg,onClose}){
  const [tema,setTema]=useState(temaSalvato());
  const ordinate=[...(regole||[])].sort((a,b)=>a.dal.localeCompare(b.dal));
  const attuale=[REGOLA_BASE,...ordinate].filter(r=>r.dal<=today()).pop();
  const [nuova,setNuova]=useState(false);
  const [dal,setDal]=useState(today());
  const [metodi,setMetodi]=useState(attuale.metodi);
  const [msg,setMsg]=useState("");
  const salva=lista=>{
    setMsg("Salvataggio...");
    supa.from("tariffario").update({metodi_tracciati:lista}).eq("id","default").then(({error})=>{
      if(error){console.error("Errore impostazioni:",error);setMsg("Errore nel salvataggio, riprova.");return;}
      setRegole(lista);setMsg("Salvato");setNuova(false);setTimeout(()=>setMsg(""),2000);
    });
  };
  const aggiungi=()=>{if(!dal||!metodi.length)return;salva([...ordinate.filter(r=>r.dal!==dal),{dal,metodi}].sort((a,b)=>a.dal.localeCompare(b.dal)));};
  const nomi=mm=>METODI.filter(([k])=>mm.includes(k)).map(([,l])=>l).join(", ");
  const toggle=k=>setMetodi(p=>p.includes(k)?p.filter(x=>x!==k):[...p,k]);
  return <Modal title="Impostazioni" onClose={onClose}>
    <div style={{...S.lbl,marginBottom:8}}>Metodi di pagamento tracciati</div>
    <div style={{fontSize:13,color:"var(--ta39a8a,#a39a8a)",marginBottom:12,lineHeight:1.5}}>Contano nel dichiarato, nell'IVA e nelle tasse. Ogni regola vale dalla sua data in poi, in base alla data del pagamento: i pagamenti precedenti non cambiano.</div>
    <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:14}}>
      {[REGOLA_BASE,...ordinate].map((r,i,arr)=><div key={r.dal} style={{...S.card,marginBottom:0,display:"flex",alignItems:"center",gap:10,borderColor:r===attuale?"color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 53%,transparent)":undefined}}>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:13,color:"var(--ta39a8a,#a39a8a)"}}>{r.dal===REGOLA_BASE.dal?"Da sempre":"Dal "+fmtD(r.dal)}{r===attuale?" · in vigore":""}</span>
          <span style={{display:"block",fontSize:15,color:"var(--tf2efe8,#f2efe8)"}}>{nomi(r.metodi)}</span>
        </span>
        {i>0&&i===arr.length-1&&<button onClick={()=>salva(ordinate.slice(0,-1))} style={{background:"none",border:"none",color:"var(--te8826b,#e8826b)",fontSize:13,cursor:"pointer"}}>Elimina</button>}
      </div>)}
    </div>
    {!nuova&&<button onClick={()=>{setNuova(true);setDal(today());setMetodi(attuale.metodi);}} style={{...S.bGr,width:"100%"}}>+ Nuova regola</button>}
    {nuova&&<div style={{...S.card,padding:14}}>
      <div style={S.lbl}>Valida dal</div>
      <input type="date" value={dal} onChange={e=>setDal(e.target.value)} style={{...S.inp,height:44,fontSize:16,marginBottom:6}}/>
      <div style={{display:"flex",gap:8,marginBottom:12}}>
        {[0,1].map(k=>{const y=new Date().getFullYear()+k;return <button key={y} onClick={()=>setDal(y+"-01-01")} style={{...S.bGr,padding:"5px 10px",fontSize:12}}>1° gennaio {y}</button>;})}
      </div>
      <div style={S.lbl}>Metodi tracciati</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
        {METODI.map(([k,l])=>{const on=metodi.includes(k);return <button key={k} onClick={()=>toggle(k)} style={{height:44,borderRadius:10,cursor:"pointer",fontSize:14,fontWeight:600,border:"1px solid "+(on?"var(--lf0cc7c,#f0cc7c)":"var(--l3a3226,#3a3226)"),background:on?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"transparent",color:on?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)"}}>{on?"✓ ":""}{l}</button>;})}
      </div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
        <button onClick={()=>setNuova(false)} style={S.bGr}>Annulla</button>
        <button onClick={aggiungi} disabled={!dal||!metodi.length} style={{...S.bG,opacity:!dal||!metodi.length?0.5:1}}>Salva regola</button>
      </div>
    </div>}
    <div style={{height:1,background:"var(--b2e271e,#2e271e)",margin:"18px 0 14px"}}/>
    <div style={{fontSize:15,fontWeight:600,marginBottom:8}}>Colori</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8,marginBottom:4}}>
      {NOMI_TEMI.map(([k,l])=>{const att=tema===k;const sf={marrone:"#262019",grafite:"#1c1c1f",blu:"#1a1f2e",chiaro:"#ffffff",milano:"#0b2854"}[k];const tx=k==="chiaro"?"#1f1a14":"#f2efe8";return <button key={k} onClick={()=>{applicaTema(k);setTema(k);}} aria-pressed={att} style={{padding:"10px 6px",borderRadius:12,border:att?"2px solid var(--lf0cc7c,#f0cc7c)":"1px solid var(--l4a3d2a,#4a3d2a)",background:sf,color:tx,cursor:"pointer",fontFamily:"inherit",display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
        <span style={{display:"flex",gap:3}}>{["#f0cc7c","#7fc99a","#e8826b"].map(c=><span key={c} style={{width:10,height:10,borderRadius:5,background:k==="chiaro"?{"#f0cc7c":"#9a7420","#7fc99a":"#2f8a55","#e8826b":"#c4492f"}[c]:c}}/>)}</span>
        <span style={{fontSize:12,fontWeight:att?700:500}}>{l}</span></button>;})}
    </div>
    <div style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)",marginBottom:4}}>Vale solo per questo dispositivo</div>
    <div style={{height:1,background:"var(--b2e271e,#2e271e)",margin:"14px 0"}}/>
    <button onClick={()=>{const v=!sugg;setSugg(v);supa.from("tariffario").update({suggerimenti_indirizzi:v}).eq("id","default").then(({error})=>{if(error){console.error("Errore impostazioni:",error);setMsg("Errore nel salvataggio, riprova.");}});}} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:12,border:"1px solid var(--l2e271e,#2e271e)",background:"var(--b201a14,#201a14)",color:"var(--tf2efe8,#f2efe8)",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
      <span style={{flex:1}}><span style={{display:"block",fontSize:15,fontWeight:600}}>Suggerimenti indirizzi da Google</span><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>Aeroporti e indirizzi già usati compaiono sempre</span></span>
      <span style={{width:46,height:28,borderRadius:14,background:sugg?"var(--bf0cc7c,#f0cc7c)":"var(--b3a3226,#3a3226)",position:"relative",flex:"none",transition:"background 200ms ease"}}><span style={{position:"absolute",top:3,left:sugg?21:3,width:22,height:22,borderRadius:11,background:"var(--bf2efe8,#f2efe8)",transition:"left 200ms ease"}}/></span>
    </button>
    {msg&&<div style={{marginTop:10,fontSize:13,color:msg.startsWith("Errore")?"var(--te8826b,#e8826b)":"var(--t7fc99a,#7fc99a)"}}>{msg}</div>}
  </Modal>;
}

export default Impostazioni;
