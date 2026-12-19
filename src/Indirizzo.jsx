import {useState,useRef,useEffect} from "react";
import {S,IMPOST} from "./shared.jsx";
import {GOOGLE_PLACES_KEY} from "./chiaveGoogle.js";

// ── CAMPO INDIRIZZO CON SUGGERIMENTI ─────────────────────────────────────────
// prima luoghi fissi e indirizzi già usati, poi Google (se attivo nelle impostazioni)
const FISSI=["Aeroporto di Milano Malpensa, Terminal 1","Aeroporto di Milano Malpensa, Terminal 2","Aeroporto di Milano Linate","Aeroporto di Bergamo Orio al Serio","Stazione di Milano Centrale"];
let tokenSessione=null;
const nuovoToken=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,"-").replace(/\//g,"_");

export default function Indirizzo({value,onChange,placeholder,storico=[]}){
  const [aperto,setAperto]=useState(false);
  const [google,setGoogle]=useState([]);const [errG,setErrG]=useState("");
  const timer=useRef(null);const ultima=useRef("");
  const q=(value||"").trim().toLowerCase();
  const locali=q.length<2?FISSI:[...new Set([...FISSI,...storico])].filter(x=>x&&x.toLowerCase().includes(q)&&x.toLowerCase()!==q).slice(0,5);
  useEffect(()=>{
    clearTimeout(timer.current);
    if(!aperto||!IMPOST.suggerimenti||!GOOGLE_PLACES_KEY||q.length<3){setGoogle([]);setErrG(aperto&&q.length>=3?(!GOOGLE_PLACES_KEY?"chiave mancante":!IMPOST.suggerimenti?"suggerimenti spenti":""):"");return;}
    timer.current=setTimeout(()=>{
      if(!tokenSessione)tokenSessione=nuovoToken();
      const testo=value;ultima.current=testo;
      fetch("https://places.googleapis.com/v1/places:autocomplete",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":GOOGLE_PLACES_KEY},
        body:JSON.stringify({input:testo,languageCode:"it",regionCode:"it",includedRegionCodes:["it"],sessionToken:tokenSessione,locationBias:{circle:{center:{latitude:45.4642,longitude:9.19},radius:50000}}})})
      .then(r=>r.json()).then(d=>{if(ultima.current!==testo)return;setErrG(d.error?("Google: "+(d.error.message||"errore")):((d.suggestions||[]).length?"":"Google: nessun risultato"));setGoogle((d.suggestions||[]).map(x=>x.placePrediction&&x.placePrediction.text&&x.placePrediction.text.text).filter(Boolean).slice(0,5));})
      .catch(e=>{setErrG("blocco browser: "+e.message);setGoogle([]);});
    },350);
    return()=>clearTimeout(timer.current);
  },[value,aperto]);
  const scegli=t=>{onChange(t);setAperto(false);setGoogle([]);tokenSessione=null;};
  const voci=[...locali.map(t=>({t,g:false})),...google.filter(t=>!locali.includes(t)).map(t=>({t,g:true}))];
  return <div style={{position:"relative"}}>
    <input style={S.inp} value={value||""} placeholder={placeholder} autoComplete="off" onChange={e=>{onChange(e.target.value);setAperto(true);}} onFocus={()=>setAperto(true)} onBlur={()=>setTimeout(()=>setAperto(false),150)}/>
    {aperto&&voci.length>0&&<div style={{position:"absolute",left:0,right:0,top:"calc(100% + 4px)",zIndex:1200,background:"var(--b262019,#262019)",border:"1px solid var(--l3a3020,#3a3020)",borderRadius:12,boxShadow:"0 12px 30px color-mix(in srgb,var(--l000000,#000000) 55%,transparent)",overflow:"hidden"}}>
      {voci.map((v,i)=><button key={v.t} type="button" onPointerDown={e=>{e.preventDefault();scegli(v.t);}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"11px 12px",border:"none",borderTop:i?"1px solid var(--l2e271e,#2e271e)":"none",background:"none",color:"var(--tf2efe8,#f2efe8)",fontSize:14,textAlign:"left",cursor:"pointer",fontFamily:"inherit"}}>
        <span style={{color:v.g?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)",fontSize:12,width:16,flex:"none"}}>{v.g?"◉":"↺"}</span><span style={{flex:1,minWidth:0}}>{v.t}</span>
      </button>)}
      {google.length>0&&<div style={{padding:"4px 10px",fontSize:10,color:"var(--t8c877c,#8c877c)",textAlign:"right",borderTop:"1px solid var(--l2e271e,#2e271e)"}}>powered by Google</div>}
    </div>}
  </div>;
}
