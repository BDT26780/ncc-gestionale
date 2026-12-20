import React,{useState,useMemo,useRef,useEffect} from "react";
import {S,DCOL,dcol,Modal,today} from "./shared.jsx";

// ── CALENDARIO ────────────────────────────────────────────────────────────────
function Calendario({servizi,setServizi,driver}){
  const [date,setDate]=useState(new Date());
  const [view,setView]=useState("persone");
  const [editEv,setEditEv]=useState(null);
  const PH=60;
  const wkStart=useMemo(()=>{const d=new Date(date);const day=d.getDay();d.setDate(d.getDate()+(day===0?-6:1-day));d.setHours(0,0,0,0);return d;},[date]);
  const days=useMemo(()=>view==="day"?[date]:Array.from({length:7},(_,i)=>{const d=new Date(wkStart);d.setDate(d.getDate()+i);return d;}),[view,date,wkStart]);
  const ds=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const parseT=t=>{if(!t)return 0;const[h,m]=t.split(":").map(Number);return h+(m||0)/60;};
  const dur=s=>parseFloat(s.durataManuale)||(s.tipo==="disposizione"?parseInt(s.oreDisp)||2:s.tipo==="combinato"?(parseFloat(s.oreDisp)||2)+1.5:1.5);
  // servizi del giorno + la parte dopo mezzanotte dei servizi iniziati il giorno prima
  const giornoPrima=dstr=>{const d=new Date(dstr+"T12:00:00");d.setDate(d.getDate()-1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
  const delGiorno=dstr=>{const p=giornoPrima(dstr);return [...servizi.filter(s=>s.data===dstr&&s.ora),...servizi.filter(s=>s.data===p&&s.ora&&parseT(s.ora)+dur(s)>24).map(s=>({...s,ora:"00:00",durataManuale:String(parseT(s.ora)+dur(s)-24),_orig:s,_oraVera:s.ora}))];};
  const todayStr=today();
  const nav=dir=>{const d=new Date(date);d.setDate(d.getDate()+(view==="week"?dir*7:dir));setDate(d);};
  const navLabel=()=>{
    if(view!=="week")return date.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    const e=new Date(wkStart);e.setDate(e.getDate()+6);
    return wkStart.toLocaleDateString("it-IT",{day:"numeric",month:"short"})+" – "+e.toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"});
  };
  const hasOvlp=dayObj=>{
    const ss=delGiorno(ds(dayObj));
    for(let i=0;i<ss.length;i++)for(let j=i+1;j<ss.length;j++){
      if(ss[i].driverId&&ss[i].driverId===ss[j].driverId){
        const s1=parseT(ss[i].ora),e1=s1+dur(ss[i]),s2=parseT(ss[j].ora),e2=s2+dur(ss[j]);
        if(s1<e2&&s2<e1)return true;
      }
    }
    return false;
  };
  const upd=(id,patch)=>setServizi(p=>p.map(s=>s.id===id?{...s,...patch}:s));
  const HOURS=Array.from({length:24},(_,i)=>i);

  // ── VISTA PERSONE: una riga per autista, 24 ore da sinistra a destra ──
  const HW=60,RH=78,NW=118;
  const scrollRef=useRef(null);
  useEffect(()=>{if(view==="persone"&&scrollRef.current){const pr=giornoS.length?Math.floor(parseT(giornoS[0].ora)):7;const h=ds(date)===todayStr?Math.min(new Date().getHours(),pr):pr;scrollRef.current.scrollLeft=Math.max(0,(h-1)*HW);}},[view,date]);
  const giornoS=delGiorno(ds(date)).sort((a,b)=>parseT(a.ora)-parseT(b.ora));
  const sovr=lista=>{const o=new Set();for(let i=0;i<lista.length;i++)for(let j=i+1;j<lista.length;j++){const a=lista[i],b=lista[j];const s1=parseT(a.ora),e1=s1+dur(a),s2=parseT(b.ora),e2=s2+dur(b);if(s1<e2&&s2<e1){o.add(a.id);o.add(b.id);}}return o;};
  const ora=new Date();
  const lineaOra=ds(date)===todayStr&&<div style={{position:"absolute",top:0,bottom:0,left:(ora.getHours()+ora.getMinutes()/60)*HW,width:2,background:"var(--be0604a,#e0604a)",zIndex:3}}/>;
  const etichetta=t=><div key={"g"+t} style={{display:"flex",height:26,borderBottom:"1px solid var(--l2e271e,#2e271e)",background:"var(--b1d1813,#1d1813)"}}><div style={{position:"sticky",left:0,zIndex:4,padding:"6px 10px",fontSize:10,letterSpacing:0.6,textTransform:"uppercase",color:"var(--tf0cc7c,#f0cc7c)",background:"var(--b1d1813,#1d1813)",whiteSpace:"nowrap"}}>{t}</div></div>;
  const riga=(key,nome,sotto,col,lista)=>{const ov=sovr(lista);const fine=[],corsia={};lista.forEach(sv=>{const a=parseT(sv.ora);let k=fine.findIndex(e=>e<=a);if(k<0){k=fine.length;fine.push(0);}fine[k]=a+dur(sv);corsia[sv.id]=k;});const nC=Math.max(1,fine.length),BH=nC>1?56:RH-12,altR=nC>1?nC*(BH+4)+8:RH;return <div key={key} style={{display:"flex",height:altR,borderBottom:"1px solid var(--l2a231c,#2a231c)"}}>
    <div style={{position:"sticky",left:0,zIndex:4,width:NW,flex:"none",background:"var(--b201a14,#201a14)",borderRight:"1px solid var(--l2e271e,#2e271e)",padding:"0 10px",boxSizing:"border-box",display:"flex",alignItems:"center",gap:8}}>
      <div style={{width:8,height:8,borderRadius:4,background:col,flex:"none"}}/>
      <div style={{minWidth:0}}><div style={{fontSize:12,color:"var(--tf2efe8,#f2efe8)",fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{nome}</div>{sotto&&<div style={{fontSize:10,color:"var(--t8c877c,#8c877c)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{sotto}</div>}</div>
    </div>
    <div style={{position:"relative",width:24*HW,flex:"none",background:`repeating-linear-gradient(90deg,transparent 0 ${HW-1}px,#2a231c ${HW-1}px ${HW}px)`}}>
      {lista.map(sv=>{const c=sv.driverId?dcol(sv.driverId,driver):"#8c877c";const aff=sv.affido==="fattura"||sv.affido==="commissione";const o=ov.has(sv.id);const st=parseT(sv.ora);const w=Math.max(Math.min(dur(sv),24-st)*HW-3,34);const tr=aff?"dashed ":"solid ";
        return <div key={sv.id+(sv._orig?"c":"")} onClick={()=>setEditEv({...(sv._orig||sv)})} style={{position:"absolute",top:6+corsia[sv.id]*(BH+4),height:BH,left:st*HW+1,width:w,background:aff?c+"14":c+"33",border:o?"2px solid var(--le8584a,#e8584a)":"1px "+tr+c,borderLeft:o?"3px solid var(--le8584a,#e8584a)":"3px "+tr+c,borderRadius:6,padding:"3px 6px",boxSizing:"border-box",cursor:"pointer",overflow:"hidden",zIndex:2}}>
          <div style={{fontSize:11,lineHeight:"14px",fontWeight:700,color:c,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{sv._oraVera?"↪ dalle "+sv._oraVera:sv.ora} {sv.nomeUtente||sv.id}</div>
          <div title={[sv.pickup,sv.dropoff].filter(Boolean).join(" → ")} style={{fontSize:10,lineHeight:"13px",color:"var(--ta39a8a,#a39a8a)",display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden",wordBreak:"break-word"}}>{[sv.pickup,sv.dropoff].filter(Boolean).join(" → ")}</div>
        </div>;})}
      {lineaOra}
    </div>
  </div>;};
  const interni=driver.filter(d=>d.tipo!=="esterno"),esterni=driver.filter(d=>d.tipo==="esterno");
  const senza=giornoS.filter(sv=>!sv.driverId||!driver.some(d=>d.id===sv.driverId));
  const vistaPersone=<div style={{background:"var(--b262019,#262019)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:10,overflow:"hidden"}}>
    <div ref={scrollRef} style={{overflow:"auto",maxHeight:"62vh",WebkitOverflowScrolling:"touch"}}>
      <div style={{width:NW+24*HW}}>
        <div style={{display:"flex",position:"sticky",top:0,zIndex:6,background:"var(--b201a14,#201a14)",borderBottom:"1px solid var(--l2e271e,#2e271e)"}}>
          <div style={{position:"sticky",left:0,zIndex:7,width:NW,flex:"none",background:"var(--b201a14,#201a14)",borderRight:"1px solid var(--l2e271e,#2e271e)"}}/>
          {HOURS.map(h=><div key={h} style={{width:HW,flex:"none",padding:"6px 0 6px 4px",boxSizing:"border-box",fontSize:10,color:"var(--t8c877c,#8c877c)"}}>{String(h).padStart(2,"0")}:00</div>)}
        </div>
        {interni.length>0&&etichetta("I tuoi autisti")}
        {interni.map(d=>riga(d.id,d.nome,d.targa,dcol(d.id,driver),giornoS.filter(sv=>sv.driverId===d.id)))}
        {esterni.length>0&&etichetta("Collaboratori esterni")}
        {esterni.map(d=>riga(d.id,d.nome,d.azienda||d.targa,dcol(d.id,driver),giornoS.filter(sv=>sv.driverId===d.id)))}
        {senza.length>0&&etichetta("Senza autista")}
        {senza.length>0&&riga("senza","Da assegnare","",  "#8c877c",senza)}
      </div>
    </div>
    <div style={{display:"flex",gap:14,flexWrap:"wrap",padding:"8px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)",fontSize:10,color:"var(--t8c877c,#8c877c)"}}>
      <span><span style={{display:"inline-block",width:14,height:8,border:"1px solid var(--lf0cc7c,#f0cc7c)",background:"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 20%,transparent)",borderRadius:2,marginRight:5,verticalAlign:"middle"}}/>Tuo</span>
      <span><span style={{display:"inline-block",width:14,height:8,border:"1px dashed var(--lf0cc7c,#f0cc7c)",borderRadius:2,marginRight:5,verticalAlign:"middle"}}/>Affidato</span>
      <span><span style={{display:"inline-block",width:14,height:8,border:"2px solid var(--le8584a,#e8584a)",borderRadius:2,marginRight:5,verticalAlign:"middle"}}/>Sovrapposto</span>
      {giornoS.length===0&&<span style={{marginLeft:"auto"}}>Nessun servizio in questo giorno</span>}
    </div>
  </div>;

  return <div>
    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <h2 style={{...S.gld,margin:0,flex:1}}>Calendario</h2>
      <div style={{display:"flex",background:"var(--b201a14,#201a14)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:10,padding:2}}>{[["persone","Autisti"],["day","Giorno"],["week","Settimana"]].map(([k,l])=><button key={k} onClick={()=>setView(k)} style={{border:"none",borderRadius:8,padding:"6px 10px",fontSize:12,cursor:"pointer",fontFamily:"inherit",background:view===k?"var(--bf0cc7c,#f0cc7c)":"transparent",color:view===k?"var(--t0e0b08,#0e0b08)":"var(--ta39a8a,#a39a8a)",fontWeight:view===k?700:500}}>{l}</button>)}</div>
      <button style={S.bGr} onClick={()=>setDate(new Date())}>Oggi</button>
      <button style={S.bGr} onClick={()=>nav(-1)}>◀</button>
      <span style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:12,minWidth:140,textAlign:"center"}}>{navLabel()}</span>
      <button style={S.bGr} onClick={()=>nav(1)}>▶</button>
    </div>
    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
      {driver.map((d,i)=><div key={d.id} style={{display:"flex",alignItems:"center",gap:4,background:"var(--b262019,#262019)",borderRadius:20,padding:"2px 10px",border:"1px solid "+DCOL[i%DCOL.length]+"44"}}>
        <div style={{width:7,height:7,borderRadius:"50%",background:DCOL[i%DCOL.length]}}/>
        <span style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:11}}>{d.nome}{d.targa&&<span style={{color:"var(--t8c877c,#8c877c)"}}> · {d.targa}</span>}</span>
      </div>)}
    </div>
    {view==="persone"&&vistaPersone}
    {view!=="persone"&&<div style={{background:"var(--b262019,#262019)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:10,overflow:"hidden"}}>
      <div style={{display:"grid",gridTemplateColumns:`44px repeat(${days.length},1fr)`}}>
        <div style={{background:"var(--b201a14,#201a14)",borderBottom:"1px solid var(--l2e271e,#2e271e)"}}/>
        {days.map((d,i)=>{
          const isT=ds(d)===todayStr,ovlp=hasOvlp(d);
          return <div key={i} style={{textAlign:"center",padding:"5px 2px",borderBottom:"1px solid var(--l2e271e,#2e271e)",background:isT?"var(--b2a2218,#2a2218)":"var(--b201a14,#201a14)",position:"relative"}}>
            <div style={{fontSize:10,color:"var(--ta39a8a,#a39a8a)",textTransform:"uppercase"}}>{d.toLocaleDateString("it-IT",{weekday:"short"})}</div>
            <div style={{fontSize:15,fontWeight:isT?700:400,color:isT?"var(--tf0cc7c,#f0cc7c)":"var(--te6e0d4,#e6e0d4)",fontFamily:"Georgia,serif"}}>{d.getDate()}</div>
            {ovlp&&<div title="Sovrapposizione!" style={{position:"absolute",top:3,right:3,background:"var(--bd9634b,#d9634b)",borderRadius:"50%",width:7,height:7}}/>}
          </div>;
        })}
      </div>
      <div style={{overflowY:"auto",maxHeight:"58vh"}}>
        <div style={{display:"grid",gridTemplateColumns:`44px repeat(${days.length},1fr)`}}>
          <div>{HOURS.map(h=><div key={h} style={{height:PH,borderBottom:"1px solid var(--l2a231c,#2a231c)",display:"flex",alignItems:"flex-start",justifyContent:"flex-end",paddingRight:4,paddingTop:2}}><span style={{fontSize:9,color:"var(--t5a564e,#5a564e)"}}>{String(h).padStart(2,"0")}:00</span></div>)}</div>
          {days.map((dayObj,di)=>{
            const dayS=delGiorno(ds(dayObj));
            return <div key={di} style={{position:"relative",borderLeft:"1px solid var(--l2a231c,#2a231c)"}}>
              {HOURS.map(h=><div key={h} style={{height:PH,borderBottom:"1px solid var(--l2a231c,#2a231c)"}}/>)}
              {ds(dayObj)===todayStr&&<div style={{position:"absolute",left:0,right:0,top:(new Date().getHours()+new Date().getMinutes()/60)*PH,height:2,background:"var(--be0604a,#e0604a)",zIndex:3}}/>}
              {dayS.map(s=>{
                const col=dcol(s.driverId,driver);
                const drv=driver.find(d=>d.id===s.driverId);
                const top=parseT(s.ora)*PH,h=Math.max(Math.min(dur(s),24-parseT(s.ora))*PH-3,20);
                return <div key={s.id+(s._orig?"c":"")} onClick={()=>setEditEv({...(s._orig||s)})} style={{position:"absolute",left:2,right:2,top,height:h,background:col+"33",border:"1px solid "+col,borderLeft:"3px solid "+col,borderRadius:4,padding:"2px 4px",cursor:"pointer",overflow:"hidden",zIndex:2,boxSizing:"border-box"}}>
                  <div style={{fontSize:9,fontWeight:700,color:col,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{s._oraVera?"↪ dalle "+s._oraVera:s.ora} {s.nomeUtente||s.id}</div>
                  {h>28&&<div style={{fontSize:9,color:"var(--ta39a8a,#a39a8a)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{drv?.nome||"—"}</div>}
                </div>;
              })}
            </div>;
          })}
        </div>
      </div>
    </div>}
    {editEv&&<Modal title={"Modifica — "+editEv.id} onClose={()=>setEditEv(null)}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        {[["Data","data","date"],["Ora","ora","time"],["Utente","nomeUtente","text"],["Pick-up","pickup","text"],["Drop-off","dropoff","text"],["Prezzo","prezzo","number"]].map(([l,f,t])=>(
          <div key={f} style={{flex:"1 1 160px"}}>
            <div style={S.lbl}>{l}</div>
            <input style={S.inp} type={t} defaultValue={editEv[f]||""} onBlur={e=>{const v=e.target.value;upd(editEv.id,{[f]:v});setEditEv(p=>({...p,[f]:v}));}}/>
          </div>
        ))}
        <div style={{flex:"1 1 140px"}}>
          <div style={S.lbl}>Driver</div>
          <select style={S.inp} defaultValue={editEv.driverId||""} onBlur={e=>{const v=e.target.value;upd(editEv.id,{driverId:v});setEditEv(p=>({...p,driverId:v}));}}>
            <option value="">—</option>{driver.map(d=><option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </div>
        {editEv.tipo==="disposizione"&&<div style={{flex:"1 1 100px"}}>
          <div style={S.lbl}>Ore disp.</div>
          <select style={S.inp} defaultValue={editEv.oreDisp||2} onBlur={e=>{const v=parseInt(e.target.value);upd(editEv.id,{oreDisp:v});setEditEv(p=>({...p,oreDisp:v}));}}>
            {[1,2,3,4,5,6,7,8,9,10,11,12].map(h=><option key={h} value={h}>{h}h</option>)}
          </select>
        </div>}
        <div style={{flex:"1 1 150px"}}>
          <div style={S.lbl}>Durata visiva (ore)</div>
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            <input style={{...S.inp,borderColor:"var(--ld99a2b,#d99a2b)",width:80}} type="number" step="0.5" min="0.5" max="24" defaultValue={editEv.durataManuale||(editEv.tipo==="disposizione"?editEv.oreDisp||2:1.5)} onBlur={e=>{const v=Math.max(0.5,parseFloat(e.target.value)||1.5);upd(editEv.id,{durataManuale:v});setEditEv(p=>({...p,durataManuale:v}));}}/>
            <button onClick={()=>{upd(editEv.id,{durataManuale:null});setEditEv(p=>({...p,durataManuale:null}));}} style={{...S.bGr,padding:"4px 8px",fontSize:11}}>Auto</button>
          </div>
        </div>
      </div>
      <div style={{fontSize:11,color:"var(--t8c877c,#8c877c)",marginTop:8}}>Modifiche salvate automaticamente.</div>
      <div style={{display:"flex",justifyContent:"flex-end",marginTop:8}}>
        <button style={S.bG} onClick={()=>setEditEv(null)}>Chiudi</button>
      </div>
    </Modal>}
  </div>;
}

export default Calendario;
