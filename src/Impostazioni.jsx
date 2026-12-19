import {useState} from "react";
import {S,supa,fmtD,today,Modal,METODI,REGOLA_BASE} from "./shared.jsx";

// ── IMPOSTAZIONI (rotella) ────────────────────────────────────────────────────
function Impostazioni({regole,setRegole,sugg,setSugg,onClose}){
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
    <div style={{fontSize:13,color:"#a39a8a",marginBottom:12,lineHeight:1.5}}>Contano nel dichiarato, nell'IVA e nelle tasse. Ogni regola vale dalla sua data in poi, in base alla data del pagamento: i pagamenti precedenti non cambiano.</div>
    <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:14}}>
      {[REGOLA_BASE,...ordinate].map((r,i,arr)=><div key={r.dal} style={{...S.card,marginBottom:0,display:"flex",alignItems:"center",gap:10,borderColor:r===attuale?"#f0cc7c88":undefined}}>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:13,color:"#a39a8a"}}>{r.dal===REGOLA_BASE.dal?"Da sempre":"Dal "+fmtD(r.dal)}{r===attuale?" · in vigore":""}</span>
          <span style={{display:"block",fontSize:15,color:"#f2efe8"}}>{nomi(r.metodi)}</span>
        </span>
        {i>0&&i===arr.length-1&&<button onClick={()=>salva(ordinate.slice(0,-1))} style={{background:"none",border:"none",color:"#e8826b",fontSize:13,cursor:"pointer"}}>Elimina</button>}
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
        {METODI.map(([k,l])=>{const on=metodi.includes(k);return <button key={k} onClick={()=>toggle(k)} style={{height:44,borderRadius:10,cursor:"pointer",fontSize:14,fontWeight:600,border:"1px solid "+(on?"#f0cc7c":"#3a3226"),background:on?"#f0cc7c22":"transparent",color:on?"#f0cc7c":"#a39a8a"}}>{on?"✓ ":""}{l}</button>;})}
      </div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
        <button onClick={()=>setNuova(false)} style={S.bGr}>Annulla</button>
        <button onClick={aggiungi} disabled={!dal||!metodi.length} style={{...S.bG,opacity:!dal||!metodi.length?0.5:1}}>Salva regola</button>
      </div>
    </div>}
    <div style={{height:1,background:"#2e271e",margin:"18px 0 14px"}}/>
    <button onClick={()=>{const v=!sugg;setSugg(v);supa.from("tariffario").update({suggerimenti_indirizzi:v}).eq("id","default").then(({error})=>{if(error){console.error("Errore impostazioni:",error);setMsg("Errore nel salvataggio, riprova.");}});}} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:12,border:"1px solid #2e271e",background:"#201a14",color:"#f2efe8",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
      <span style={{flex:1}}><span style={{display:"block",fontSize:15,fontWeight:600}}>Suggerimenti indirizzi da Google</span><span style={{display:"block",fontSize:12,color:"#a39a8a"}}>Aeroporti e indirizzi già usati compaiono sempre</span></span>
      <span style={{width:46,height:28,borderRadius:14,background:sugg?"#f0cc7c":"#3a3226",position:"relative",flex:"none",transition:"background 200ms ease"}}><span style={{position:"absolute",top:3,left:sugg?21:3,width:22,height:22,borderRadius:11,background:"#f2efe8",transition:"left 200ms ease"}}/></span>
    </button>
    {msg&&<div style={{marginTop:10,fontSize:13,color:msg.startsWith("Errore")?"#e8826b":"#7fc99a"}}>{msg}</div>}
  </Modal>;
}

export default Impostazioni;
