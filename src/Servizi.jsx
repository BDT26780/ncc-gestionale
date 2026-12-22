import React,{useState,useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import Indirizzo from "./Indirizzo.jsx";
import {eur,S,Ic,Badge,Modal,DelModal,F,fmt,fmtD,dcol,ivaS,prezzoLordo,uid,today,deleteRecord,SwipeToDelete,PagModal,supa} from "./shared.jsx";

// ── WHATSAPP ──────────────────────────────────────────────────────────────────
function msgDriver(s,drv){
  const dataFmt=s.data?new Date(s.data).toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"}):"Non specificata";
  const voci=(s.tratte||[]).map((t,i)=>(i+1)+". "+descrVoce(t));
  const tipo=voci.length?"Servizio con più tratte":s.tipo==="disposizione"?"Disposizione oraria "+(s.oreDisp||1)+"h":"Trasferimento";
  const compenso=s.prezzoDriver?(eur+parseFloat(s.prezzoDriver).toFixed(2)+(s.ivaSeparata?" + IVA":" IVA inclusa")):"Non indicato";
  const haBagagli=s.bagagli!==""&&s.bagagli!==undefined&&s.bagagli!==null;
  return[
    "*BLACK DIAMOND TRANSFERT*",
    "_Servizio di Noleggio con Conducente_","",
    "*ID:* "+s.id,"",
    "*Data:* "+dataFmt,
    "*Ora:* "+(s.ora||"Non specificata"),
    "*Tipo:* "+tipo,"",
    "*Passeggero:* "+(s.nomeUtente||"Non specificato"),
    s.telAdriver&&telefoniDi(s).length?"*Tel. passeggero:* "+telefoniDi(s).join(" / "):"",
    "*Passeggeri:* "+(s.passeggeri||1),
    haBagagli?"*Bagagli:* "+s.bagagli:"",
    "*Volo/Treno:* "+(s.numeroVolo||"Non indicato"),"",
    ...(voci.length?["*Programma:*",...voci]:["*Pick-up:* "+(s.pickup||"Non specificato"),"*Drop-off:* "+(s.dropoff||"Non specificato")]),"",
    "*Compenso:* "+compenso,
    s.note?"\n*Note:* "+s.note:"",
    "","Buon servizio! Conferma ricezione con *OK*",
  ].filter(l=>l!==null&&l!==undefined&&l!=="").join("\n");
}
function msgUtente(s,drv){
  if(s.tratte&&s.tratte.length){const n0=drv?.nome?.split(" ")[0]||"";const m0=drv?.genere==="M";return n0?`Salve, sono ${n0} ${m0?"il vostro autista":"la vostra autista"} e sono già sul posto, ${m0?"pronto":"pronta"} ad accogliervi per la vostra prenotazione!`:"Salve, siamo già sul posto, pronti ad accogliervi!";}
  const nome=drv?.nome?.split(" ")[0]||"";
  const genere=drv?.genere||"F";
  const autista=genere==="M"?"il vostro autista":"la vostra autista";
  const pronto=genere==="M"?"pronto ad accogliervi":"pronta ad accogliervi";
  const pickup=s.pickup||"";
  const dropoff=s.dropoff||"";
  const tratta=pickup&&dropoff?` da ${pickup} a ${dropoff}`:"";
  const tipoMsg=s.tipo==="disposizione"?`per la vostra prenotazione di disposizione di ${s.oreDisp||1} ore`:s.tipo==="combinato"?`per la vostra prenotazione combinata (disposizione ${s.oreDisp||1}h + trasferimento${tratta})`:s.tipo==="ar"?`per la vostra prenotazione andata e ritorno${tratta}`:`per la vostra prenotazione di trasferimento${tratta}`;
  return nome?`Salve, sono ${nome} ${autista} e sono già sul posto, ${pronto} ${tipoMsg}!`:"Salve, siamo già sul posto, pronti ad accogliervi!";
}
const apriWA=(tel,msg)=>{
  const t=tel.replace(/[^0-9]/g,"").replace(/^00/,"");
  window.open("https://wa.me/"+t+"?text="+encodeURIComponent(msg),"_blank");
};
function apriGCal(s,drv,cli){
  const data=(s.data||"").replace(/-/g,"");
  const ora=(s.ora||"0800").replace(":","");
  const dur=parseFloat(s.durataManuale)||(s.tipo==="disposizione"?parseInt(s.oreDisp)||2:1.5);
  const durMin=Math.round(dur*60);
  const hS=parseInt(ora.slice(0,2)),mS=parseInt(ora.slice(2,4));
  const totMin=hS*60+mS+durMin;
  const hE=String(Math.floor(totMin/60)%24).padStart(2,"0");
  const mE=String(totMin%60).padStart(2,"0");
  const eDay=totMin>=1440?String(parseInt(data.slice(6,8))+1).padStart(2,"0"):data.slice(6,8);
  const dtS=data+"T"+ora+"00",dtE=data.slice(0,6)+eDay+"T"+hE+mE+"00";
  const titolo="Prenotazione "+(s.pickup||"—")+" - "+(s.dropoff||"—");
  const det=[
    "Committente: "+(cli?.nome||"—"),
    "Passeggero: "+(s.nomeUtente||"—")+(telefoniDi(s).length?" · Tel: "+telefoniDi(s).join(" / "):""),
    s.passeggeri>1?"N° Passeggeri: "+s.passeggeri+(s.bagagli>0?" · Bagagli: "+s.bagagli:""):"",
    "Driver: "+(drv?.nome||"—")+(drv?.targa?" ("+drv.targa+")":""),
    s.numeroVolo?"Volo/Treno: "+s.numeroVolo:"",
    s.tratte&&s.tratte.length?"Tipo: Servizio con più tratte":"Tipo: "+(s.tipo==="disposizione"?"Disposizione "+(s.oreDisp||2)+"h":"Trasferimento"),
    ...(s.tratte&&s.tratte.length?["Programma:",...s.tratte.map((t,k)=>(k+1)+". "+descrVoce(t))]:["Pick-up: "+(s.pickup||"—"),"Drop-off: "+(s.dropoff||"—")]),
    "Prezzo: "+fmt(s.prezzo)+(s.ivaSeparata?" + IVA":" IVA inclusa"),
    "Metodo: "+(s.metodoPagamento||"—"),
    "ID: "+s.id,
    s.note?"Note: "+s.note:"",
  ].filter(Boolean).join("\n");
const _i=["BEGIN:VCALENDAR","VERSION:2.0","BEGIN:VEVENT","UID:"+s.id+"@bdt.it","DTSTART;TZID=Europe/Rome:"+dtS,"DTEND;TZID=Europe/Rome:"+dtE,"SUMMARY:"+titolo,"LOCATION:"+(s.pickup||""),"DESCRIPTION:"+det.split("\n").join("\\n"),"END:VEVENT","END:VCALENDAR"].join("\r\n");const _b=new Blob([_i],{type:"text/calendar"});const _u=URL.createObjectURL(_b);const _a=document.createElement("a");_a.href=_u;_a.download="servizio.ics";_a.click();URL.revokeObjectURL(_u);
}

// ── STATO VOLO/TRENO ──────────────────────────────────────────────────────────
function StatoVolo({numero}){
  if(!numero)return null;
  const cod=numero.replace(/\s/g,"").toUpperCase();
  const isTreno=/^(FR|IC|REG|RV|FA|EC|EN|ES|\d)/i.test(cod);
  if(isTreno)return <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
    <a href="https://www.viaggiatreno.it/infomobilita/index.jsp" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:4,background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid var(--l5fae7e,#5fae7e)",borderRadius:5,padding:"4px 10px",color:"var(--t7fc99a,#7fc99a)",fontSize:11,fontWeight:700,textDecoration:"none"}}>Trenitalia</a>
    <a href="https://www.trenord.it/viaggia-con-noi/in-viaggio/" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:4,background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l5fae7e,#5fae7e) 27%,transparent)",borderRadius:5,padding:"4px 10px",color:"var(--ta8ddb8,#a8ddb8)",fontSize:11,fontWeight:700,textDecoration:"none"}}>Trenord</a>
  </div>;
  return <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
    <a href="https://it.flightaware.com" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:4,background:"var(--b2a231c,#2a231c)",border:"1px solid var(--lf0cc7c,#f0cc7c)",borderRadius:5,padding:"4px 10px",color:"var(--tf0cc7c,#f0cc7c)",fontSize:11,fontWeight:700,textDecoration:"none"}}>FlightAware</a>
    <a href="https://www.flightradar24.com" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:4,background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 53%,transparent)",borderRadius:5,padding:"4px 10px",color:"var(--tf7dc9e,#f7dc9e)",fontSize:11,fontWeight:700,textDecoration:"none"}}>Flightradar24</a>
  </div>;
}

// ── SERVIZI ───────────────────────────────────────────────────────────────────
const stTempo={...S.inp,WebkitAppearance:"none",appearance:"none",display:"block"};
const telefoniDi=s=>[s.telefonoUtente,...((s.telefoniExtra||[]).map(t=>t&&t.num))].map(x=>String(x||"").trim()).filter(Boolean);
const descrVoce=t=>{
  const o=t.ora?t.ora+" ":"";
  if(t.tipo==="trasferimento")return o+"Trasferimento "+(t.da||"—")+" → "+(t.a||"—");
  if(t.tipo==="disposizione")return o+"Disposizione "+(t.ore||"?")+"h";
  return "Attesa "+(t.durata||"?")+"h";
};
const derivaDaTratte=f=>{
  const t=f.tratte||[];
  if(!t.length)return f;
  const num=v=>parseFloat(v)||0;
  const trasf=t.filter(x=>x.tipo==="trasferimento");
  const disp=t.filter(x=>x.tipo==="disposizione");
  const att=t.filter(x=>x.tipo==="attesa");
  const ore=disp.reduce((a,x)=>a+num(x.ore),0);
  const durata=ore+att.reduce((a,x)=>a+num(x.durata),0)+1.5*trasf.length;
  const primaOra=(t.find(x=>x.ora)||{}).ora||f.ora||"";
  const tipo=disp.length&&trasf.length?"combinato":disp.length?"disposizione":"trasferimento";
  return {...f,ora:primaOra,tipo,
    pickup:trasf.length?(trasf[0].da||f.pickup||""):(f.pickup||""),
    dropoff:trasf.length?(trasf[trasf.length-1].a||f.dropoff||""):(f.dropoff||""),
    oreDisp:ore?Math.min(12,Math.max(1,Math.round(ore))):f.oreDisp,
    durataManuale:durata>0?durata:f.durataManuale};
};
function Servizi({servizi,setServizi,clienti,driver,anno,bozza,onBozzaUsata,apriId,onApriUsato}){
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({});
  const [filter,setFilter]=useState("");
  const [inline,setInline]=useState(null);
  const [pagId,setPagId]=useState(null);
  const [delId,setDelId]=useState(null);
  const [waPreview,setWaPreview]=useState(null);
  const [cartelloPass,setCartelloPass]=useState(null);
  const [intestazioneVisible,setIntestazioneVisible]=useState(true);
  const lastTap=useRef(0);
  const MT=["contanti","bonifico","carta","mypos","paypal"];
  const set=k=>e=>setForm(p=>({...p,[k]:e.target.value}));
  const addVoce=tipo=>setForm(p=>({...p,tratte:[...(p.tratte||[]),{id:uid(),tipo,ora:"",da:"",a:"",ore:tipo==="disposizione"?2:"",durata:tipo==="attesa"?1:""}]}));
  const updVoce=(id,patch)=>setForm(p=>({...p,tratte:(p.tratte||[]).map(v=>v.id===id?{...v,...patch}:v)}));
  const delVoce=id=>setForm(p=>({...p,tratte:(p.tratte||[]).filter(v=>v.id!==id)}));
  const upd=(id,patch)=>{setServizi(p=>p.map(s=>s.id===id?{...s,...patch}:s));supa.from("servizi").update(Object.fromEntries(Object.entries(patch).map(([k,v])=>[{dataPagamento:"data_pagamento",metodoPagamento:"metodo_pagamento",passeggeri:"passeggeri",bagagli:"bagagli",dataFattura:"data_fattura",statoFattura:"stato_fattura",inFattura:"in_fattura",commissione:"commissione",metodoCommissione:"metodo_commissione",commissionePagataIl:"commissione_pagata_il",affido:"affido",commRic:"comm_ricevere",commRicIl:"comm_ricevuta_il",metodoCommRic:"metodo_comm_ricevuta",collabPagatoIl:"collab_pagato_il",metodoCollabPagato:"metodo_collab_pagato",gruppoFattura:"gruppo_fattura",noShow:"no_show"}[k]||k,v]))).eq("id",id).then(({error})=>{if(error)console.error("Errore salvataggio servizio:",error);});};
  const indirizziUsati=[...new Set(servizi.flatMap(s=>[s.pickup,s.dropoff,...((s.tratte||[]).flatMap(v=>[v.da,v.a]))]).filter(x=>x&&x.trim()))];
  const submit=()=>{
    if(!form.data)return alert("Inserire la data");
    const drA=driver.find(d=>d.id===form.driverId);const estA=!!(drA&&drA.tipo==="esterno");
    const f=derivaDaTratte({...form,affido:estA?(form.affido==="commissione"?"commissione":"fattura"):"mio"});
    setServizi(p=>{const ex=p.find(s=>s.id===form.id);return ex?p.map(s=>s.id===form.id?f:s):[...p,f]});
    setModal(null);
  };
  const [fattServId,setFattServId]=useState(null);
  const [noShowId,setNoShowId]=useState(null);
  const [confMancanteId,setConfMancanteId]=useState(null);
  const [mostraTutti,setMostraTutti]=useState(false);
  const [dataFiltro,setDataFiltro]=useState(today());
  useEffect(()=>{if(bozza){setForm({id:uid(),tipo:"trasferimento",oreDisp:2,aliqIva:"10",ivaSeparata:false,passeggeri:1,...bozza,data:bozza.data||today()});setDataFiltro(bozza.data||today());setModal("edit");if(onBozzaUsata)onBozzaUsata();}},[bozza]);
  const [evid,setEvid]=useState(null);
  const [scegliTel,setScegliTel]=useState(null);
  useEffect(()=>{if(apriId){const sv=servizi.find(x=>x.id===apriId);if(sv){setFilter("");setDataFiltro(sv.data||today());setEvid(apriId);setTimeout(()=>{const el=document.getElementById("srv-"+apriId);if(el)el.scrollIntoView({behavior:"smooth",block:"center"});},350);setTimeout(()=>setEvid(null),6000);}if(onApriUsato)onApriUsato();}},[apriId]);
  const filtered=servizi.filter(s=>{
    if(!filter&&s.data!==dataFiltro)return false;
    if(!filter)return true;
    if(!filter&&s.data!==dataFiltro)return false;
    if(s.dataPagamento&&!filter&&!mostraTutti)return false;
    if(!filter)return true;
    const q=filter.toLowerCase();
    return s.id?.toLowerCase().includes(q)||
      s.nomeUtente?.toLowerCase().includes(q)||
      s.numeroVolo?.toLowerCase().includes(q)||
      clienti.find(c=>c.id===s.committenteId)?.nome?.toLowerCase().includes(q);
  }).sort((a,b)=>(a.data+(a.ora||""))>(b.data+(b.ora||""))?1:-1);
  const nPagati=servizi.filter(s=>s.dataPagamento).length;

  return <div>
    <div className="heroS">
      <div className="heroF"/>
      <div style={{position:"absolute",left:26,top:20}}>
        <div style={{fontSize:15,color:"var(--ta39a8a,#a39a8a)",textTransform:"capitalize"}}>{dataFiltro?new Date(dataFiltro+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}):""}{anno!=="tutti"?" · Anno "+anno:""}</div>
        <h2 style={{margin:"4px 0 0",fontFamily:"-apple-system,BlinkMacSystemFont,system-ui,sans-serif",fontSize:40,fontWeight:600,letterSpacing:-0.8,color:"var(--tf2efe8,#f2efe8)"}}>Servizi{anno!=="tutti"&&<span style={{fontFamily:"Georgia,serif",fontStyle:"italic",fontWeight:400,color:"var(--tf0cc7c,#f0cc7c)"}}> – {anno}</span>}</h2>
      </div>
      <button style={{...S.bG,position:"absolute",top:16,right:16,borderRadius:12,padding:"8px 14px"}} onClick={()=>{setForm({id:uid(),data:dataFiltro||today(),tipo:"trasferimento",oreDisp:2,aliqIva:"10",ivaSeparata:false,passeggeri:1});setModal("edit")}}><Ic n="pls" z={14}/>Nuovo</button>
      <div className="heroN">
        <button aria-label="Giorno prima" onClick={()=>{const d=new Date(dataFiltro+"T12:00:00");d.setDate(d.getDate()-1);setDataFiltro(d.toISOString().slice(0,10));}} style={{background:"none",border:"none",color:"var(--tf2efe8,#f2efe8)",fontSize:22,cursor:"pointer",padding:"0 6px",lineHeight:1}}>‹</button>
        <input type="date" aria-label="Giorno" value={dataFiltro} onChange={e=>setDataFiltro(e.target.value)} style={{background:"none",border:"none",color:"var(--tf2efe8,#f2efe8)",fontSize:16,fontWeight:700,cursor:"pointer",textAlign:"center",fontFamily:"inherit",colorScheme:"dark"}}/>
        <button aria-label="Giorno dopo" onClick={()=>{const d=new Date(dataFiltro+"T12:00:00");d.setDate(d.getDate()+1);setDataFiltro(d.toISOString().slice(0,10));}} style={{background:"none",border:"none",color:"var(--tf2efe8,#f2efe8)",fontSize:22,cursor:"pointer",padding:"0 6px",lineHeight:1}}>›</button>
        <button onClick={()=>setDataFiltro(today())} style={{background:"rgba(255,255,255,.10)",border:"1px solid rgba(255,255,255,.18)",borderRadius:8,color:"var(--tf0cc7c,#f0cc7c)",fontSize:12,cursor:"pointer",padding:"4px 10px",fontWeight:600,marginLeft:4}}>Oggi</button>
      </div>
    </div>
    <div className="oldHdr">
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
      <h2 style={{...S.gld,margin:0}}>Servizi {anno!=="tutti"&&<span style={{fontSize:14,color:"var(--tf0cc7c,#f0cc7c)"}}>— {anno}</span>}</h2>
      <button style={S.bG} onClick={()=>{setForm({id:uid(),data:dataFiltro||today(),tipo:"trasferimento",oreDisp:2,aliqIva:"10",ivaSeparata:false,passeggeri:1});setModal("edit")}}><Ic n="pls" z={14}/>Nuovo</button>
    </div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:16,marginBottom:14,background:"var(--b262019,#262019)",position:"relative",borderRadius:8,padding:"10px"}}>
      <button onClick={()=>{const d=new Date(dataFiltro+"T12:00:00");d.setDate(d.getDate()-1);setDataFiltro(d.toISOString().slice(0,10));}} style={{background:"none",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:22,cursor:"pointer",padding:"0 8px"}}>‹</button>
      <input type="date" id="dateFiltroInput" value={dataFiltro} onChange={e=>setDataFiltro(e.target.value)} style={{background:"none",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:16,fontFamily:"Georgia,serif",fontWeight:700,cursor:"pointer",textAlign:"center"}}/>
      <button onClick={()=>{const d=new Date(dataFiltro+"T12:00:00");d.setDate(d.getDate()+1);setDataFiltro(d.toISOString().slice(0,10));}} style={{background:"none",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:22,cursor:"pointer",padding:"0 8px"}}>›</button>
      <button onClick={()=>setDataFiltro(today())} style={{position:"absolute",right:12,background:"var(--b2e271e,#2e271e)",border:"1px solid var(--l3a3226,#3a3226)",borderRadius:6,color:"var(--tf0cc7c,#f0cc7c)",fontSize:11,cursor:"pointer",padding:"3px 8px",fontWeight:600}}>Oggi</button>
    </div>
    </div>
    <div style={{position:"relative",marginBottom:12}}>
      <input style={{...S.inp,paddingLeft:32}} placeholder="Cerca ID, utente, committente, volo..." value={filter} onChange={e=>setFilter(e.target.value)}/>
      <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--ta39a8a,#a39a8a)",pointerEvents:"none"}}><Ic n="src" z={14}/></span>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end",marginBottom:10,padding:"6px 10px",background:"var(--b262019,#262019)",borderRadius:6,border:"1px solid var(--l2e271e,#2e271e)"}}>
      <span style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontWeight:700,fontSize:16}}>Totale: {fmt(filtered.reduce((a,s)=>a+prezzoLordo(s),0))}</span>
      {filtered.reduce((a,s)=>a+(parseFloat(s.mancia)||0),0)>0&&<span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontWeight:700,fontSize:16,marginLeft:10}}>+ mance {fmt(filtered.reduce((a,s)=>a+(parseFloat(s.mancia)||0),0))}</span>}
    </div>

    {filtered.map(s=>{
      const drv=driver.find(d=>d.id===s.driverId);
      const cli=clienti.find(c=>c.id===s.committenteId);
      const col=dcol(s.driverId,driver);
      return <SwipeToDelete key={s.id} onDelete={()=>setDelId(s.id)}><div style={{...S.card,marginBottom:0,border:s.noShow?"2px solid var(--l00d4ff,#00d4ff)":s.dataPagamento?"2px solid var(--l7fc99a,#7fc99a)":s.statoFattura==="emessa"?"2px solid var(--l7fc99a,#7fc99a)":s.statoFattura==="preparata"?"2px solid var(--lffcf4d,#ffcf4d)":`1px solid #2e271e`,boxShadow:s.noShow?"0 0 8px color-mix(in srgb,var(--l00d4ff,#00d4ff) 40%,transparent)":s.dataPagamento?"0 0 8px color-mix(in srgb,var(--l7fc99a,#7fc99a) 40%,transparent)":s.statoFattura==="emessa"?"0 0 8px color-mix(in srgb,var(--l7fc99a,#7fc99a) 40%,transparent)":s.statoFattura==="preparata"?"0 0 8px color-mix(in srgb,var(--lffcf4d,#ffcf4d) 40%,transparent)":undefined,background:s.dataPagamento?"var(--b13221a,#13221a)":s.noShow?"color-mix(in srgb,var(--b00d4ff,#00d4ff) 10%,transparent)":"var(--b262019,#262019)",opacity:s.dataPagamento?0.75:1,...(evid===s.id?{outline:"3px solid var(--lf0cc7c,#f0cc7c)",outlineOffset:2}:{})}} id={"srv-"+s.id}>
        {inline!==s.id?<div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <div style={{flex:1,minWidth:170}}>
              <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:4}}>
                <span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"monospace",fontSize:11}}>{s.id}</span>
                <Badge color={s.tipo==="trasferimento"?"blue":s.tipo==="ar"?"teal":s.tipo==="combinato"?"green":"amber"}>{s.tipo==="trasferimento"?"Trasf.":s.tipo==="ar"?"A/R":s.tipo==="combinato"?"Comb. "+(s.oreDisp||"?")+"h":"Disp. "+(s.oreDisp||"?")+"h"}</Badge>
                {s.ivaSeparata&&<Badge color="teal">+IVA</Badge>}
                {s.numeroVolo&&<Badge color="gray">{s.numeroVolo}</Badge>}
                {s.dataPagamento&&<Badge color="green">Pagato</Badge>}
                {s.inFattura&&!s.dataPagamento&&<Badge color="teal">In fattura</Badge>}
                {(s.statoFattura==="mancante"||!s.statoFattura)&&s.affido!=="commissione"&&!["contanti","paypal","mypos"].includes(s.metodoPagamento)&&<Badge color="amber">Fattura mancante</Badge>}
                {s.affido==="commissione"&&<Badge color="green">Ceduto · ti deve {fmt(parseFloat(s.commRic)||0)}</Badge>}
                {s.affido==="fattura"&&<Badge color="blue">Affidato in fattura{s.prezzoDriver?" · margine "+fmt((parseFloat(s.prezzo)||0)-(parseFloat(s.prezzoDriver)||0)):""}</Badge>}
                {s.statoFattura==="preparata"&&<Badge color="amber">Fattura preparata</Badge>}
                {s.statoFattura==="emessa"&&<Badge color="green">Fattura emessa</Badge>}
              </div>
              {s.numeroVolo&&<div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,fontWeight:700,marginTop:4}}>Volo/Treno: {s.numeroVolo}</div>}
              {s.numeroVolo&&<StatoVolo numero={s.numeroVolo}/>}
              <div style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:15,fontWeight:600,marginTop:3}}>{fmtD(s.data)} {s.ora} — {s.nomeUtente||"—"}</div>
              <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:13}}><span style={{fontWeight:700,color:"var(--tf0cc7c,#f0cc7c)",fontSize:15}}>{cli?.nome||"—"}</span> · <span style={{color:col}}>{drv?.nome||"—"} {drv?.targa&&"("+drv.targa+")"}</span></div>
              <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:13}}>{s.tratte&&s.tratte.length?s.tratte.map((t,i)=><div key={t.id||i}>{descrVoce(t)}</div>):[s.pickup,s.dropoff].filter(Boolean).join(" → ")}</div>
              {(s.passeggeri>1||parseInt(s.bagagli)>0)&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11}}>👥 {s.passeggeri||1} pax {s.bagagli?"· 🧳 "+s.bagagli+" bag":""}</div>}
              {telefoniDi(s).length>0&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11}}>Pass. WA: {telefoniDi(s).join(" · ")}</div>}
              {s.dataPagamento&&<div style={{color:"var(--t5a564e,#5a564e)",fontSize:11}}>Pagato {fmtD(s.dataPagamento)} · {s.metodoPagamento}</div>}
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5}}>
              <div style={{textAlign:"right"}}>
                <span style={{color:"var(--t7fc99a,#7fc99a)",fontWeight:700,fontSize:16,fontFamily:"Georgia,serif"}}>{fmt(prezzoLordo(s))}</span>
                <div style={{fontSize:10,color:"var(--ta39a8a,#a39a8a)"}}>imp. {fmt(s.ivaSeparata?parseFloat(s.prezzo)||0:(parseFloat(s.prezzo)||0)/1.1)} + IVA {fmt(ivaS(s))}</div>
              </div>
              <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"flex-end"}}>
                <button className="bS" onClick={()=>{const sf=s.statoFattura||"mancante";if(sf==="mancante"){upd(s.id,{statoFattura:"preparata"});}else if(sf==="preparata"){setFattServId(s.id);}else{setConfMancanteId(s.id);}}} style={{background:s.statoFattura==="emessa"?"color-mix(in srgb,var(--b5fae7e,#5fae7e) 13%,transparent)":s.statoFattura==="preparata"?"color-mix(in srgb,var(--bd99a2b,#d99a2b) 13%,transparent)":"var(--b2e271e,#2e271e)",border:"1px solid "+(s.statoFattura==="emessa"?"var(--l5fae7e,#5fae7e)":s.statoFattura==="preparata"?"var(--ld99a2b,#d99a2b)":"var(--l3a3226,#3a3226)"),borderRadius:4,padding:"6px 12px",color:s.statoFattura==="emessa"?"var(--t7fc99a,#7fc99a)":s.statoFattura==="preparata"?"var(--tffcf4d,#ffcf4d)":"var(--ta39a8a,#a39a8a)",cursor:"pointer",fontSize:13}}>
                  {s.statoFattura==="emessa"?<><span className="emS">✅ </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.5 12.5 3 3 6-6.5" stroke="#0b1a14" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>{fmtD(s.dataFattura)}</>:s.statoFattura==="preparata"?<><span className="emS">🟡 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 5v5l4 2-1 1.7-5-2.7V7z"/></svg>Preparata</>:<><span className="emS">🔴 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ef4b43"/><path d="m8.5 8.5 7 7m0-7-7 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"/></svg>Fattura</>}
                </button>
                {!s.dataPagamento
                  ?<button onClick={()=>setPagId(s.id)} style={{background:"var(--b2e271e,#2e271e)",border:"1px solid var(--l3a3226,#3a3226)",borderRadius:4,padding:"6px 12px",color:"var(--ta39a8a,#a39a8a)",cursor:"pointer",fontSize:13}} className="bS"><span className="emS">💳 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 3v2.5h18V9zm3 6v2h5v-2z"/></svg>Paga</button>
                  :<button className="bS" onClick={()=>upd(s.id,{dataPagamento:null,metodoPagamento:null})} style={{background:"color-mix(in srgb,var(--b5fae7e,#5fae7e) 13%,transparent)",border:"1px solid var(--l5fae7e,#5fae7e)",borderRadius:4,padding:"6px 12px",color:"var(--t7fc99a,#7fc99a)",cursor:"pointer",fontSize:13}}>✓ {s.metodoPagamento} ✕</button>
                }
                {!s.noShow?<button onClick={()=>setNoShowId(s.id)} style={{background:"var(--b0e3a4a,#0e3a4a)",border:"1px solid color-mix(in srgb,var(--l00d4ff,#00d4ff) 53%,transparent)",borderRadius:4,padding:"6px 12px",color:"var(--t00d4ff,#00d4ff)",cursor:"pointer",fontSize:13,fontWeight:700}} className="bS"><span className="emS">🔵 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7m0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7"/></svg>NO SHOW</button>:<button onClick={()=>upd(s.id,{noShow:false})} style={{background:"color-mix(in srgb,var(--b00d4ff,#00d4ff) 13%,transparent)",border:"1px solid var(--l00d4ff,#00d4ff)",borderRadius:4,padding:"6px 12px",color:"var(--t00d4ff,#00d4ff)",cursor:"pointer",fontSize:13,fontWeight:700}} className="bS"><span className="emS">🔵 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7m0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7"/></svg>NO SHOW ✕</button>}
                <button className="bS" onClick={()=>{setForm({...s});setModal("edit");}} style={{...S.bGr,padding:"10px 18px"}}><Ic n="edt" z={20}/></button>
                <button onClick={()=>drv?.telefono?apriWA(drv.telefono,msgDriver(s,drv)):alert("Aggiungi WhatsApp al driver")} style={{background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l25d366,#25d366) 53%,transparent)",borderRadius:4,padding:"6px 12px",color:"var(--t25d366,#25d366)",cursor:"pointer",fontSize:13,fontWeight:700,opacity:drv?.telefono?1:0.4}} className="bS"><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 11 6.6 6.6A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.6L19 11a2 2 0 0 1 2 2v4a1 1 0 0 1-1 1h-1v1.5a1.5 1.5 0 0 1-3 0V18H8v1.5a1.5 1.5 0 0 1-3 0V18H4a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2m2.2 0h9.6l-1.2-3.6a.6.6 0 0 0-.6-.4H9a.6.6 0 0 0-.6.4zM6.5 15a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6m11 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6"/></svg>WA Driver</button>
                {telefoniDi(s).length>0&&<button onClick={()=>{const msg=msgUtente(s,drv);const tt=telefoniDi(s);if(tt.length>1){setScegliTel({tt,msg});}else setWaPreview({tel:tt[0],msg});}} style={{background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l25d366,#25d366) 27%,transparent)",borderRadius:4,padding:"6px 12px",color:"var(--ta8ddb8,#a8ddb8)",cursor:"pointer",fontSize:13,fontWeight:700}} className="bS"><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-3.5 8h7c0-1.9-1.6-3-3.5-3s-3.5 1.1-3.5 3M14 9v1.5h5V9zm0 3.5V14h5v-1.5z"/></svg>WA Pass.</button>}
                {s.nomeUtente&&<button onClick={()=>setCartelloPass(s.nomeUtente)} style={{background:"var(--b262019,#262019)",border:"1px solid var(--lb08a45,#b08a45)",borderRadius:4,padding:"6px 12px",color:"var(--tb08a45,#b08a45)",cursor:"pointer",fontSize:13,fontWeight:700}} className="bS"><span className="emS">🪧 </span><svg className="icS" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 11 6.6 6.6A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.6L19 11a2 2 0 0 1 2 2v4a1 1 0 0 1-1 1h-1v1.5a1.5 1.5 0 0 1-3 0V18H8v1.5a1.5 1.5 0 0 1-3 0V18H4a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2m2.2 0h9.6l-1.2-3.6a.6.6 0 0 0-.6-.4H9a.6.6 0 0 0-.6.4zM6.5 15a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6m11 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6"/></svg>Cartello</button>}
              </div>
            </div>
          </div>
        </div>:<div>
          <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:11,marginBottom:8,fontFamily:"monospace"}}>Modifica rapida — {s.id}</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {[["Utente","nomeUtente","text"],["Pick-up","pickup","text"],["Drop-off","dropoff","text"],["Volo/Treno","numeroVolo","text"],["Tel. Passeggero","telefonoUtente","text"],["Prezzo","prezzo","number"],["Compenso driver","prezzoDriver","number"]].map(([l,f,t])=>(
              <div key={f} style={{flex:"1 1 130px"}}>
                <div style={S.lbl}>{l}</div>
                <input style={{...S.inp,padding:"5px 8px"}} type={t} defaultValue={s[f]||""} onBlur={e=>upd(s.id,{[f]:e.target.value})}/>
              </div>
            ))}
            <div style={{flex:"1 1 90px"}}>
              <div style={S.lbl}>N° Passeggeri</div>
              <input style={{...S.inp,padding:"5px 8px"}} type="number" min="1" defaultValue={s.passeggeri||1} onBlur={e=>upd(s.id,{passeggeri:parseInt(e.target.value)||1})}/>
            </div>
            <div style={{flex:"1 1 90px"}}>
              <div style={S.lbl}>N° Bagagli</div>
              <input style={{...S.inp,padding:"5px 8px"}} type="number" min="0" defaultValue={s.bagagli===undefined||s.bagagli===null?"":s.bagagli} onBlur={e=>{const v=e.target.value;upd(s.id,{bagagli:v===""?"":parseInt(v)})}}/>
            </div>
            <div style={{flex:"1 1 120px"}}>
              <div style={S.lbl}>Driver</div>
              <select style={{...S.inp,padding:"5px 8px"}} defaultValue={s.driverId||""} onBlur={e=>upd(s.id,{driverId:e.target.value})}>
                <option value="">—</option>{driver.map(d=><option key={d.id} value={d.id}>{d.nome}</option>)}
              </select>
            </div>
            <div style={{flex:"1 1 110px"}}>
              <div style={S.lbl}>Metodo pag.</div>
              <select style={{...S.inp,padding:"5px 8px"}} defaultValue={s.metodoPagamento||""} onBlur={e=>upd(s.id,{metodoPagamento:e.target.value})}>
                <option value="">—</option>{MT.map(m=><option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div style={{flex:"1 1 100px"}}>
              <div style={S.lbl}>Durata cal. (h)</div>
              <input style={{...S.inp,padding:"5px 8px"}} type="number" step="0.5" min="0.5" max="24" defaultValue={s.durataManuale||(s.tipo==="disposizione"?s.oreDisp||2:1.5)} onBlur={e=>upd(s.id,{durataManuale:parseFloat(e.target.value)||null})}/>
            </div>
          </div>
          <div style={{display:"flex",gap:6,marginTop:8}}>
            <button onClick={()=>setInline(null)} style={{...S.bG,padding:"5px 14px"}}>✓ Fatto</button>
            <button onClick={()=>{setForm({...s});setModal("edit");setInline(null);}} style={{...S.bGr,padding:"5px 14px"}}>Modifica completa</button>
          </div>
        </div>}
      </div></SwipeToDelete>;
    })}
    {filtered.length===0&&<div style={{color:"var(--t5a564e,#5a564e)",textAlign:"center",padding:40}}>Nessun servizio</div>}

    {delId&&<DelModal title="Eliminare questo servizio?" onClose={()=>setDelId(null)} onConfirm={()=>{deleteRecord("servizi",delId);setServizi(p=>p.filter(x=>x.id!==delId));setDelId(null);}}/>}
    {pagId&&<PagModal onClose={()=>setPagId(null)} onConfirm={(m,d)=>{upd(pagId,{dataPagamento:d||today(),metodoPagamento:m});setPagId(null);}}/>}
    {fattServId&&<Modal title="Data fattura" onClose={()=>setFattServId(null)}>
      <div style={{marginBottom:14}}>
        <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:6}}>Data emissione fattura</div>
        <input type="date" id="fattServDate" defaultValue={today()} style={{...S.inp,fontSize:16}}/>
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
        <button style={S.bGr} onClick={()=>setFattServId(null)}>Annulla</button>
        <button style={S.bG} onClick={()=>{const d=document.getElementById("fattServDate").value||today();upd(fattServId,{dataFattura:d,statoFattura:"emessa"});setFattServId(null);}}>Conferma</button>
      </div>
    </Modal>}
    {confMancanteId&&<DelModal title="Vuoi tornare a Mancante?" onClose={()=>setConfMancanteId(null)} onConfirm={()=>{upd(confMancanteId,{statoFattura:"mancante",dataFattura:null});setConfMancanteId(null);}}/>}
    {noShowId&&<Modal title="Segna NO SHOW" onClose={()=>setNoShowId(null)}>
      <div style={{marginBottom:14}}>
        <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:6}}>Nuovo importo (es. penale di cancellazione)</div>
        <input type="number" step="0.01" id="noShowPrice" defaultValue={servizi.find(s=>s.id===noShowId)?.prezzo||""} style={{...S.inp,fontSize:16}}/>
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
        <button style={S.bGr} onClick={()=>setNoShowId(null)}>Annulla</button>
        <button style={S.bG} onClick={()=>{const p=document.getElementById("noShowPrice").value;upd(noShowId,{noShow:true,prezzo:p});setNoShowId(null);}}>Conferma</button>
      </div>
    </Modal>}

    {cartelloPass&&createPortal(<div
      style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"var(--b000000,#000000)",zIndex:9999,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"space-evenly",gap:0,padding:"20px 40px"}}
      onTouchEnd={e=>{const now=Date.now();if(now-lastTap.current<350){setCartelloPass(null);setIntestazioneVisible(true);}lastTap.current=now;}}
    >
      <div onClick={()=>setIntestazioneVisible(p=>!p)} style={{display:intestazioneVisible?"flex":"none",flexDirection:"column",alignItems:"center",gap:16,cursor:"pointer",marginTop:"3vw"}}>
        <div style={{color:"var(--tb8955a,#b8955a)",fontFamily:"Georgia,serif",fontSize:"4.5vw",letterSpacing:3,textTransform:"uppercase",textAlign:"center",whiteSpace:"nowrap"}}>Black Diamond Transfert</div>
        <div style={{color:"var(--tb8955a,#b8955a)",fontSize:"5vw",marginTop:"4.5vw",marginBottom:"3vw"}}>◆</div>
      </div>
      <div style={{width:80,height:1,background:"var(--bb8955a,#b8955a)",opacity:0.6}}></div>
      <div style={{color:"var(--tffffff,#ffffff)",fontFamily:"Georgia,serif",fontWeight:700,textAlign:"center",lineHeight:1.4,letterSpacing:3,textShadow:"3px 3px 0px var(--l444444,#444444),6px 6px 0px var(--l222222,#222222),8px 8px 12px color-mix(in srgb,var(--l000000,#000000) 80%,transparent)",maxWidth:"90vw",padding:"0 30px",width:"100%"}}>
        {(()=>{
          const words=cartelloPass.toUpperCase().split(" ");
          const prefixes=["SIG.","SIG.RA","SIG.NA","DR.","DOTT.","PROF.","AVV."];
          const isPrefix=w=>prefixes.some(p=>w===p||w===p.replace(".",""));
          const prefix=words.length>1&&isPrefix(words[0])?words[0]:null;
          const nameWords=prefix?words.slice(1):words;
          const longest=nameWords.reduce((a,b)=>b.length>a.length?b:a,"").length;
          const fs=longest<=4?"min(30vw,30vh,420px)":longest<=6?"min(24vw,24vh,340px)":longest<=8?"min(19vw,19vh,270px)":longest<=10?"min(15vw,15vh,210px)":longest<=12?"min(12vw,12vh,170px)":"min(9vw,9vh,130px)";
          return <div>
            {prefix&&<div style={{fontSize:"min(8vw,8vh,100px)",marginBottom:"1vh",opacity:0.85}}>{prefix}</div>}
            <div style={{fontSize:fs}}>{nameWords.join("\n")}</div>
          </div>;
        })()}
      </div>
      <div style={{width:80,height:1,background:"var(--bb8955a,#b8955a)",opacity:0.6}}></div>
    </div>,document.body)}
    {scegliTel&&<Modal title="A quale numero?" onClose={()=>setScegliTel(null)}>
      {scegliTel.tt.map((t,i)=><button key={i} type="button" onClick={()=>{setWaPreview({tel:t,msg:scegliTel.msg});setScegliTel(null);}} style={{...S.bGr,display:"block",width:"100%",textAlign:"left",padding:"12px 14px",fontSize:15,marginBottom:8}}>{t}</button>)}
    </Modal>}
    {waPreview&&<Modal title="Messaggio WhatsApp" onClose={()=>setWaPreview(null)}>
      <div style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:8,padding:14,whiteSpace:"pre-wrap",fontSize:14,color:"var(--te6e0d4,#e6e0d4)",marginBottom:14}}>{waPreview.msg}</div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
        <button style={S.bGr} onClick={()=>setWaPreview(null)}>Chiudi</button>
        <button style={S.bG} onClick={()=>{apriWA(waPreview.tel,waPreview.msg);setWaPreview(null);}}>Apri WhatsApp</button>
      </div>
    </Modal>}

    {modal==="edit"&&<Modal title={servizi.find(s=>s.id===form.id)?`Modifica ${form.id}`:`Nuovo — ${form.id}`} onClose={()=>setModal(null)}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <F label="Data" w="50%"><input style={S.inp} type="date" value={form.data||""} onChange={set("data")}/></F>
        <F label="Ora" w="50%"><input style={S.inp} type="time" value={form.ora||""} onChange={set("ora")}/></F>
      </div>
      <F label="Durata (ore)"><input style={S.inp} type="number" step="0.5" min="0.5" max="24" defaultValue={form.durataManuale||""} placeholder="automatica" key={"dur-"+form.id} onBlur={e=>setForm(p=>({...p,durataManuale:parseFloat(e.target.value)||null}))}/></F>
      <div style={{display:"flex",gap:10}}>
        <F label="Committente" w="50%"><select style={S.inp} value={form.committenteId||""} onChange={e=>{const cli=clienti.find(c=>c.id===e.target.value);setForm(p=>({...p,committenteId:e.target.value,telefonoUtente:cli?.telefono||p.telefonoUtente||""}));}}><option value="">—</option>{clienti.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}</select></F>
        <F label="Driver" w="50%"><select style={S.inp} value={form.driverId||""} onChange={set("driverId")}><option value="">—</option>{driver.map(d=><option key={d.id} value={d.id}>{d.nome}{d.targa?" ("+d.targa+")":""}</option>)}</select></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Tipo" w="50%"><select style={S.inp} value={form.tipo||"trasferimento"} onChange={set("tipo")}><option value="trasferimento">Trasferimento</option><option value="disposizione">Disposizione Oraria</option><option value="combinato">Combinato (Disp. + Trasf.)</option><option value="ar">Andata e Ritorno</option></select></F>
        {(form.tipo==="disposizione"||form.tipo==="combinato")&&<F label="Ore disp." w="50%"><select style={S.inp} value={form.oreDisp||2} onChange={e=>setForm(p=>({...p,oreDisp:parseInt(e.target.value)}))}>{[1,2,3,4,5,6,7,8,9,10,11,12].map(h=><option key={h} value={h}>{h}h</option>)}</select></F>}
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Nome Passeggero" w="50%"><input style={S.inp} type="search" value={form.nomeUtente||""} onChange={set("nomeUtente")} autoComplete="off" autoCorrect="off" spellCheck="false" name="campo1"/></F>
        <F label="N. Volo / Treno" w="50%"><input style={S.inp} value={form.numeroVolo||""} onChange={set("numeroVolo")} placeholder="AZ1234"/></F>
      </div>
      <F label="Tel. WhatsApp Passeggero (+39...)"><input style={S.inp} value={form.telefonoUtente||""} onChange={set("telefonoUtente")} placeholder="+393331234567"/></F>
      {(form.telefoniExtra||[]).map((t,i)=><div key={t.id||i} style={{display:"flex",gap:8,alignItems:"flex-end"}}>
        <div style={{flex:"1 1 0",minWidth:0}}><F label={"Altro numero "+(i+1)}><input style={S.inp} value={t.num||""} onChange={e=>setForm(p=>({...p,telefoniExtra:(p.telefoniExtra||[]).map((x,k)=>k===i?{...x,num:e.target.value}:x)}))} placeholder="+39..."/></F></div>
        <button type="button" onClick={()=>setForm(p=>({...p,telefoniExtra:(p.telefoniExtra||[]).filter((x,k)=>k!==i)}))} style={{...S.bR,padding:"0 10px",height:34,marginBottom:11}}>🗑</button>
      </div>)}
      <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:11}}>
        <button type="button" onClick={()=>setForm(p=>({...p,telefoniExtra:[...(p.telefoniExtra||[]),{id:uid(),num:""}]}))} style={{...S.bGr,padding:"6px 12px",fontSize:12}}>+ Aggiungi numero</button>
        <label style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,display:"flex",gap:6,alignItems:"center"}}><input type="checkbox" checked={!!form.telAdriver} onChange={e=>setForm(p=>({...p,telAdriver:e.target.checked}))}/>Includi i telefoni nel messaggio al driver</label>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="N° Passeggeri" w="50%"><input style={S.inp} type="number" min="1" defaultValue={form.passeggeri||1} key={"pax-"+form.id} onBlur={e=>setForm(p=>({...p,passeggeri:parseInt(e.target.value)||1}))}/></F>
        <F label="N° Bagagli" w="50%"><input style={S.inp} type="number" min="0" value={form.bagagli===undefined||form.bagagli===null?"":form.bagagli} onChange={e=>{const v=e.target.value;setForm(p=>({...p,bagagli:v===""?"":parseInt(v)}))}}/></F>
      </div>
      <F label="Pick-up"><Indirizzo value={form.pickup||""} onChange={t=>setForm(p=>({...p,pickup:t}))} storico={indirizziUsati}/></F>
      <F label="Drop-off"><Indirizzo value={form.dropoff||""} onChange={t=>setForm(p=>({...p,dropoff:t}))} storico={indirizziUsati}/></F>
      <div style={{marginTop:6,marginBottom:12}}>
        <div style={S.lbl}>Voci del servizio (per più tratte nello stesso giorno)</div>
        {(form.tratte||[]).map((v,i)=><div key={v.id} style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,padding:10,marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
            <span style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:12,fontWeight:700}}>{i+1}. {v.tipo==="trasferimento"?"Trasferimento":v.tipo==="disposizione"?"Disposizione":"Attesa"}</span>
            <button type="button" onClick={()=>delVoce(v.id)} style={{...S.bR,padding:"3px 8px"}}>🗑</button>
          </div>
          {v.tipo==="trasferimento"&&<div>
            <div style={{display:"flex",gap:10}}><F label="Orario" w="40%"><input style={stTempo} type="time" value={v.ora||""} onChange={e=>updVoce(v.id,{ora:e.target.value})}/></F></div>
            <div style={{display:"flex",gap:10}}>
              <F label="Da" w="50%"><Indirizzo value={v.da||""} onChange={t=>updVoce(v.id,{da:t})} storico={indirizziUsati}/></F>
              <F label="A" w="50%"><Indirizzo value={v.a||""} onChange={t=>updVoce(v.id,{a:t})} storico={indirizziUsati}/></F>
            </div>
          </div>}
          {v.tipo==="disposizione"&&<div>
            <F label="Orario inizio"><input style={stTempo} type="time" value={v.ora||""} onChange={e=>updVoce(v.id,{ora:e.target.value})}/></F>
            <F label="Ore"><input style={S.inp} type="number" step="0.5" min="0.5" value={v.ore||""} onChange={e=>updVoce(v.id,{ore:e.target.value})}/></F>
          </div>}
          {v.tipo==="attesa"&&<div style={{display:"flex",gap:10}}>
            <F label="Durata (ore)" w="50%"><input style={S.inp} type="number" step="0.5" min="0.5" value={v.durata||""} onChange={e=>updVoce(v.id,{durata:e.target.value})}/></F>
          </div>}
        </div>)}
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button type="button" onClick={()=>addVoce("trasferimento")} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"6px 12px",cursor:"pointer",fontSize:12}}>+ Trasferimento</button>
          <button type="button" onClick={()=>addVoce("disposizione")} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"6px 12px",cursor:"pointer",fontSize:12}}>+ Disposizione</button>
          <button type="button" onClick={()=>addVoce("attesa")} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"6px 12px",cursor:"pointer",fontSize:12}}>+ Attesa</button>
        </div>
        {(form.tratte||[]).length>0&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11,marginTop:6}}>Al salvataggio, orario, presa, destinazione, tipo e durata del servizio vengono calcolati da queste voci (1,5 h per ogni trasferimento, più disposizione e attese). Il campo Durata sopra viene ignorato.</div>}
      </div>
      <div style={{display:"flex",gap:10,alignItems:"flex-end"}}>
        <F label="Prezzo EUR" w="35%"><input style={S.inp} type="number" step="0.01" value={form.prezzo||""} onChange={set("prezzo")}/></F>
        <div style={{marginBottom:11}}>
          <label style={S.lbl}>Tipo prezzo</label>
          <div style={{display:"flex",borderRadius:6,overflow:"hidden",border:"1px solid var(--l2e271e,#2e271e)"}}>
            <button type="button" onClick={()=>setForm(p=>({...p,ivaSeparata:false}))} style={{flex:1,padding:"7px 8px",fontSize:12,cursor:"pointer",fontWeight:600,background:!form.ivaSeparata?"var(--bf0cc7c,#f0cc7c)":"var(--b0e0b08,#0e0b08)",color:!form.ivaSeparata?"var(--t0e0b08,#0e0b08)":"var(--ta39a8a,#a39a8a)",border:"none"}}>IVA inclusa</button>
            <button type="button" onClick={()=>setForm(p=>({...p,ivaSeparata:true}))} style={{flex:1,padding:"7px 8px",fontSize:12,cursor:"pointer",fontWeight:600,background:form.ivaSeparata?"var(--bf0cc7c,#f0cc7c)":"var(--b0e0b08,#0e0b08)",color:form.ivaSeparata?"var(--t0e0b08,#0e0b08)":"var(--ta39a8a,#a39a8a)",border:"none"}}>+ IVA</button>
          </div>
          {form.prezzo&&<div style={{fontSize:10,color:"var(--tf0cc7c,#f0cc7c)",marginTop:3}}>
            {form.ivaSeparata?"Tot: "+fmt((parseFloat(form.prezzo)||0)*1.1)+" (IVA: "+fmt((parseFloat(form.prezzo)||0)*0.1)+")":"Imp: "+fmt((parseFloat(form.prezzo)||0)/1.1)+" (IVA: "+fmt((parseFloat(form.prezzo)||0)-(parseFloat(form.prezzo)||0)/1.1)+")"}
          </div>}
        </div>
        <F label="Metodo pag." w="30%"><select style={S.inp} value={form.metodoPagamento||""} onChange={set("metodoPagamento")}><option value="">—</option>{MT.map(m=><option key={m} value={m}>{m}</option>)}</select></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Mancia (€)" w="50%"><input style={S.inp} type="number" step="0.01" min="0" value={form.mancia||""} onChange={set("mancia")}/></F>
        <F label="Metodo mancia" w="50%"><select style={S.inp} value={form.metodoMancia||"contanti"} onChange={set("metodoMancia")}>{["contanti","bonifico","carta","mypos","paypal"].map(m=><option key={m} value={m}>{m}</option>)}</select></F>
      </div>
      {(()=>{const dr=driver.find(d=>d.id===form.driverId);const est=!!(dr&&dr.tipo==="esterno");const af=est?(form.affido==="commissione"?"commissione":"fattura"):"mio";return <>
        {est&&<F label="Come affidi il servizio al collaboratore"><div style={{display:"flex",gap:8}}>{[["fattura","In fattura"],["commissione","Ceduto a commissione"]].map(([v,l])=><button key={v} type="button" onClick={()=>setForm(p=>({...p,affido:v}))} style={{flex:1,padding:"9px 7px",borderRadius:8,border:"1px solid "+(af===v?"var(--lf0cc7c,#f0cc7c)":"var(--l2e271e,#2e271e)"),background:af===v?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"var(--b0e0b08,#0e0b08)",color:af===v?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)",cursor:"pointer",fontSize:13,fontWeight:600}}>{l}</button>)}</div></F>}
        {af==="commissione"?<>
          <F label="Commissione che il collaboratore ti deve (€)"><input style={{...S.inp,borderColor:"color-mix(in srgb,var(--l7fc99a,#7fc99a) 53%,transparent)"}} type="number" step="0.01" value={form.commRic||""} onChange={e=>setForm(p=>({...p,commRic:e.target.value||null}))}/></F>
          <div style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)",margin:"-4px 0 10px"}}>Servizio ceduto: il prezzo non entra nei tuoi incassi, nell'IVA, in Fiscalità né in Da Pagare.</div>
        </>:<>
          <F label={est?"Compenso al collaboratore (la fattura che ti emette)":"Compenso driver — solo su WhatsApp"}><input style={{...S.inp,borderColor:"var(--ld99a2b,#d99a2b)"}} type="number" step="0.01" value={form.prezzoDriver||""} onChange={set("prezzoDriver")} placeholder="Non visibile in anagrafica"/></F>
          {est&&form.prezzo&&form.prezzoDriver&&<div style={{fontSize:12,color:"var(--t7fc99a,#7fc99a)",margin:"-4px 0 10px"}}>Margine: {fmt((parseFloat(form.prezzo)||0)-(parseFloat(form.prezzoDriver)||0))}</div>}
        </>}
      </>;})()}
      <div style={{display:"flex",gap:10}}>
        <F label="Data fattura" w="50%"><div style={{display:"flex",gap:6}}><input style={S.inp} type="date" value={form.dataFattura||""} onChange={set("dataFattura")}/>{form.dataFattura&&<button onClick={()=>setForm(p=>({...p,dataFattura:""}))} style={{background:"var(--b3a1a14,#3a1a14)",border:"none",color:"var(--te8826b,#e8826b)",borderRadius:4,padding:"0 10px",cursor:"pointer",fontSize:14}}>✕</button>}</div></F>
        <F label="Data pagamento" w="50%"><div style={{display:"flex",gap:6}}><input style={S.inp} type="date" value={form.dataPagamento||""} onChange={set("dataPagamento")}/>{form.dataPagamento&&<button onClick={()=>setForm(p=>({...p,dataPagamento:""}))} style={{background:"var(--b3a1a14,#3a1a14)",border:"none",color:"var(--te8826b,#e8826b)",borderRadius:4,padding:"0 10px",cursor:"pointer",fontSize:14}}>✕</button>}</div></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Commissione (€)" w="50%"><input style={S.inp} type="number" step="0.01" value={form.commissione||""} onChange={e=>setForm(p=>({...p,commissione:e.target.value||null}))}/></F>
        <F label="Metodo commissione" w="50%"><select style={S.inp} value={form.metodoCommissione||""} onChange={set("metodoCommissione")}><option value="">—</option><option value="paypal">PayPal</option><option value="contanti">Contanti</option></select></F>
      </div>
      <F label="Note"><textarea style={{...S.inp,minHeight:48,resize:"vertical"}} value={form.note||""} onChange={set("note")}/></F>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:8}}>
        <button style={S.bGr} onClick={()=>setModal(null)}>Annulla</button>
        <button style={S.bG} onClick={submit}>Salva</button>
      </div>
    </Modal>}
  </div>;
}

export default Servizi;
