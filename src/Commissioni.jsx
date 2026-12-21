import {useState} from "react";
import {createPortal} from "react-dom";
import {S,supa,fmt,fmtD,today,Modal} from "./shared.jsx";

// ── COMMISSIONI: AI COMMITTENTI (da pagare) E DAI COLLABORATORI (da ricevere) ──
const MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const ordina=a=>[...a].sort((x,y)=>((x.data||"")+(x.ora||"")).localeCompare((y.data||"")+(y.ora||"")));
const METODI_RIC=[["contanti","Contanti"],["paypal","PayPal"],["altro","Altro"]];

function Box({on,parz}){
  return <span style={{width:22,height:22,flex:"none",boxSizing:"border-box",borderRadius:7,border:on?"none":"2px solid "+(parz?"var(--lf0cc7c,#f0cc7c)":"var(--l5a564e,#5a564e)"),background:on?"var(--bf0cc7c,#f0cc7c)":"transparent",color:"var(--t0e0b08,#0e0b08)",fontSize:14,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{on?"✓":(parz?"–":"")}</span>;
}

function Commissioni({servizi,setServizi,clienti,driver}){
  const [lato,setLato]=useState("pag");
  const [tab,setTab]=useState("da");
  const [sel,setSel]=useState({});
  const [modal,setModal]=useState(false);
  const [dataPag,setDataPag]=useState(today());
  const [metodo,setMetodo]=useState("contanti");
  const [apM,setApM]=useState({});
  const [apP,setApP]=useState({});
  const [err,setErr]=useState("");
  const [selS,setSelS]=useState({});

  const ric=lato==="ric";
  const val=s=>parseFloat(ric?s.commRic:s.commissione)||0;
  const dataDi=s=>ric?s.commRicIl:s.commissionePagataIl;
  const gruppoDi=s=>ric?s.driverId:s.committenteId;
  const somma=a=>a.reduce((t,s)=>t+val(s),0);

  const cli=id=>clienti.find(c=>c.id===id)||{};
  const drv=id=>driver.find(d=>d.id===id)||{};
  const nomeGruppo=id=>ric?([drv(id).nome,drv(id).azienda].filter(Boolean).join(" · ")||"Senza collaboratore"):(cli(id).nome||"Senza committente");
  const telGruppo=id=>((ric?drv(id).telefono:cli(id).telefono)||"").replace(/[^0-9]/g,"").replace(/^00/,"");
  const l1=s=>fmtD(s.data)+(s.ora?" "+s.ora:"")+(s.nomeUtente?" · "+s.nomeUtente:"");
  const l2=s=>(ric?[(s.pickup||"")+" → "+(s.dropoff||""),cli(s.committenteId).nome?"cliente "+cli(s.committenteId).nome:""]:[(s.pickup||"")+" → "+(s.dropoff||""),drv(s.driverId).nome,"servizio "+fmt(parseFloat(s.prezzo)||0),s.metodoCommissione||""]).filter(x=>x&&x.trim()).join(" · ");

  const lim=new Date();lim.setMonth(lim.getMonth()-13);const limS=lim.toISOString().slice(0,10);
  const conC=servizi.filter(s=>(!ric||s.affido==="commissione")&&val(s)>0&&(s.data||"")>=limS);
  const da=conC.filter(s=>!dataDi(s));
  const pag=conC.filter(s=>dataDi(s));

  const gruppi=[...new Set(da.map(gruppoDi))].map(id=>({id,nome:nomeGruppo(id),rr:ordina(da.filter(s=>gruppoDi(s)===id))})).sort((a,b)=>a.nome.localeCompare(b.nome));
  const selIds=da.filter(s=>sel[s.id]).map(s=>s.id);
  const selTot=somma(da.filter(s=>sel[s.id]));
  const toggle=id=>setSel(p=>({...p,[id]:!p[id]}));
  const toggleG=g=>{const tutti=g.rr.every(s=>sel[s.id]);setSel(p=>{const n={...p};g.rr.forEach(s=>{n[s.id]=!tutti;});return n;});};

  const salva=(ids,valore,met)=>{
    setErr("");
    const patch=ric?{commRicIl:valore,metodoCommRic:valore?met:null}:{commissionePagataIl:valore};
    const db=ric?{comm_ricevuta_il:valore,metodo_comm_ricevuta:valore?met:null}:{commissione_pagata_il:valore};
    setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,...patch}:s));
    supa.from("servizi").update(db).in("id",ids).then(({error})=>{if(error){console.error("Errore commissioni:",error);setErr("Errore nel salvataggio: premi Aggiorna e riprova.");}});
  };
  const conferma=()=>{const d=dataPag||today();salva(selIds,d,metodo);setSel({});setModal(false);setApM(p=>({...p,[lato+d.slice(0,7)]:true}));setTab("st");};

  const mesi=[...new Set(pag.map(s=>dataDi(s).slice(0,7)))].sort().reverse().map(m=>{
    const inM=pag.filter(s=>dataDi(s).slice(0,7)===m);
    const chiave=s=>gruppoDi(s)+"|"+dataDi(s)+"|"+(ric?(s.metodoCommRic||""):"");
    const keys=[...new Set(inM.map(chiave))].sort((a,b)=>b.split("|")[1].localeCompare(a.split("|")[1]));
    return {m,nome:MESI[parseInt(m.slice(5,7),10)-1]+" "+m.slice(0,4),tot:somma(inM),n:inM.length,pag:keys.map(k=>{const [gid,d,mt]=k.split("|");return {k:lato+k,gid,d,mt,rr:ordina(inM.filter(s=>chiave(s)===k))};})};
  });

  const invia=(gid,rr,titolo)=>{
    const tel=telGruppo(gid);
    const msg=["*Commissioni*",titolo,"",...rr.map(s=>"- "+l1(s)+" · "+(s.pickup||"")+" → "+(s.dropoff||"")+" → *"+fmt(val(s))+"*"),"","Totale: *"+fmt(somma(rr))+"*"].join("\n");
    window.open("https://wa.me/"+(tel||"")+"?text="+encodeURIComponent(msg),"_blank");
  };

  const pdf=async(gid,rr,titolo)=>{
    const nome=nomeGruppo(gid);
    const esc=t=>String(t==null?"":t).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
    const box=document.createElement("div");
    box.style.cssText="-webkit-text-size-adjust:none;text-size-adjust:none;width:680px;background:#fff;font-family:Arial,sans-serif;font-size:13px;color:#111;padding:0;margin:0";
    const td="border-bottom:1px solid #ddd;padding:7px 4px;vertical-align:top";const th="text-align:left;border-bottom:2px solid #111;padding:7px 4px";
    box.innerHTML='<div style="font-size:20px;font-weight:700;margin-bottom:4px">Riepilogo commissioni</div><div style="font-size:15px;margin-bottom:2px">'+esc(nome)+'</div><div style="color:#555;margin-bottom:16px">'+esc(titolo)+'</div>'
      +'<table style="width:100%;border-collapse:collapse"><thead><tr><th style="'+th+'">Servizio</th><th style="'+th+'">Tratta</th><th style="'+th+';text-align:right">Commissione</th></tr></thead><tbody>'
      +rr.map(x=>'<tr><td style="'+td+'">'+esc(l1(x))+'</td><td style="'+td+'">'+esc((x.pickup||"")+" → "+(x.dropoff||""))+'</td><td style="'+td+';text-align:right;white-space:nowrap">'+esc(fmt(val(x)))+'</td></tr>').join("")
      +'</tbody></table><div style="text-align:right;font-size:16px;font-weight:700;margin-top:14px">Totale '+esc(fmt(somma(rr)))+'</div>';
    const wrap=document.createElement("div");wrap.style.cssText="position:fixed;left:-10000px;top:0";wrap.appendChild(box);document.body.appendChild(wrap);
    try{
      const html2pdf=(await import("html2pdf.js")).default;
      await new Promise(r=>setTimeout(r,200));
      const fn="Commissioni_"+String(nome).replace(/[^A-Za-z0-9]+/g,"_")+"_"+today()+".pdf";
      const blob=await html2pdf().set({margin:[15,15,15,15],filename:fn,image:{type:"jpeg",quality:0.95},html2canvas:{scale:2,backgroundColor:"#ffffff"},jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},pagebreak:{mode:["css","legacy"],avoid:["tr"]}}).from(box).outputPdf("blob");
      const file=new File([blob],fn,{type:"application/pdf"});
      let fatto=false;
      if(navigator.maxTouchPoints>1&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});fatto=true;}catch(e){if(e&&e.name==="AbortError")fatto=true;}}
      if(!fatto){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();}
    }catch(e){console.error("Errore PDF commissioni:",e);setErr("PDF non riuscito: riprova.");}
    finally{wrap.remove();}
  };

  const T=ric?{tot:"Ti devono i collaboratori",col:"#7fc99a",da:"Da ricevere",vuoto:"Nessuno ti deve commissioni",vuotoSt:"Nessuna commissione incassata negli ultimi 13 mesi",hint:"Tocca le commissioni che ti hanno pagato",az:"Segna incassate",fatte:["commissione incassata","commissioni incassate"],tit:"Da pagare"}
             :{tot:"Da corrispondere ai committenti",col:"#f0cc7c",da:"Da pagare",vuoto:"Nessuna commissione da pagare",vuotoSt:"Nessuna commissione corrisposta negli ultimi 13 mesi",hint:"Tocca le commissioni da segnare come corrisposte",az:"Segna corrisposte",fatte:["commissione corrisposta","commissioni corrisposte"],tit:"Da pagare"};

  const pill=(id,l,c)=><button onClick={()=>{setLato(id);setTab("da");setSel({});setSelS({});}} style={{flex:1,height:38,borderRadius:19,cursor:"pointer",fontSize:14,fontWeight:600,border:"1px solid "+(lato===id?c+"88":"var(--l2e271e,#2e271e)"),background:lato===id?c+"22":"transparent",color:lato===id?c:"var(--ta39a8a,#a39a8a)"}}>{l}</button>;
  const segBtn=(id,l)=><button onClick={()=>{setTab(id);setSel({});}} style={{flex:1,height:38,border:"none",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:600,background:tab===id?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"transparent",color:tab===id?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)"}}>{l}</button>;
  const freccia=aperto=><span style={{color:"var(--ta39a8a,#a39a8a)",display:"inline-block",transform:aperto?"rotate(90deg)":"none",transition:"transform 200ms ease",width:14}}>›</span>;
  const rigaBtn={width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 12px",border:"none",borderTop:"1px solid var(--l2e271e,#2e271e)",color:"var(--tf2efe8,#f2efe8)",cursor:"pointer",textAlign:"left",fontFamily:"inherit"};
  const nomeMet=k=>(METODI_RIC.find(x=>x[0]===k)||[k,k])[1];

  return <div style={{paddingBottom:selIds.length?110:20}}>
    <div style={{display:"flex",gap:8,marginBottom:12}}>{pill("pag","Ai committenti","#f0cc7c")}{pill("ric","Dai collaboratori","#7fc99a")}</div>
    <div style={{...S.card,padding:"14px 16px"}}>
      <div style={S.lbl}>{T.tot}</div>
      <div style={{fontFamily:"Georgia,serif",color:T.col,fontSize:30,fontWeight:700}}>{fmt(somma(da))}</div>
    </div>
    <div style={{display:"flex",padding:3,borderRadius:10,background:"var(--b262019,#262019)",border:"1px solid var(--l2e271e,#2e271e)",marginBottom:12}}>{segBtn("da",T.da)}{segBtn("st","Storico")}</div>
    {err&&<div style={{color:"var(--te8826b,#e8826b)",fontSize:13,marginBottom:10}}>{err}</div>}

    {tab==="da"&&<>
      {gruppi.length===0&&<div style={{textAlign:"center",color:"var(--ta39a8a,#a39a8a)",padding:"40px 0"}}>{T.vuoto}</div>}
      {gruppi.map(g=>{const tutti=g.rr.every(s=>sel[s.id]);const alcuni=g.rr.some(s=>sel[s.id]);return <div key={g.id} style={{...S.card,padding:0,overflow:"hidden",marginBottom:12}}>
        <button onClick={()=>toggleG(g)} style={{...rigaBtn,borderTop:"none",background:"none",padding:"12px 14px"}}>
          <Box on={tutti} parz={alcuni&&!tutti}/>
          <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:16,fontWeight:700,color:"var(--tf0cc7c,#f0cc7c)"}}>{g.nome}</span><span style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{g.rr.length} {g.rr.length===1?"commissione":"commissioni"}</span></span>
          <span style={{fontSize:16,fontWeight:700,color:T.col}}>{fmt(somma(g.rr))}</span>
        </button>
        {g.rr.map(s=><button key={s.id} onClick={()=>toggle(s.id)} style={{...rigaBtn,background:sel[s.id]?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 12%,transparent)":"none"}}>
          <Box on={!!sel[s.id]}/>
          <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:14}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l2(s)}</span></span>
          <span style={{fontSize:14,fontWeight:600}}>{fmt(val(s))}</span>
        </button>)}
        <div style={{display:"flex",justifyContent:"flex-end",gap:16,padding:"8px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)"}}><button onClick={()=>pdf(g.id,g.rr,T.tit)} style={{background:"none",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,cursor:"pointer"}}>PDF</button><button onClick={()=>invia(g.id,g.rr,T.tit)} style={{background:"none",border:"none",color:"var(--t7fc99a,#7fc99a)",fontSize:13,cursor:"pointer"}}>Invia riepilogo</button></div>
      </div>;})}
      {gruppi.length>0&&<div style={{textAlign:"center",fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{T.hint}</div>}
    </>}

    {tab==="st"&&<>
      {mesi.length===0&&<div style={{textAlign:"center",color:"var(--ta39a8a,#a39a8a)",padding:"40px 0"}}>{T.vuotoSt}</div>}
      {mesi.map(M=>{const km=lato+M.m;return <div key={km} style={{...S.card,padding:0,overflow:"hidden",marginBottom:10}}>
        <button onClick={()=>setApM(p=>({...p,[km]:!p[km]}))} style={{...rigaBtn,borderTop:"none",background:"none",padding:"13px 14px"}}>
          {freccia(apM[km])}
          <span style={{flex:1}}><span style={{display:"block",fontSize:17,fontWeight:700}}>{M.nome}</span><span style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{M.pag.length} {M.pag.length===1?"pagamento":"pagamenti"} · {M.n} {M.n===1?"commissione":"commissioni"}</span></span>
          <span style={{fontSize:16,fontWeight:700,color:"var(--t7fc99a,#7fc99a)"}}>{fmt(M.tot)}</span>
        </button>
        {apM[km]&&<div style={{padding:"0 10px 10px"}}>{M.pag.map(P=><div key={P.k} style={{marginTop:8,borderRadius:10,background:"var(--b201a14,#201a14)",border:"1px solid var(--l2e271e,#2e271e)",overflow:"hidden"}}>
          <button onClick={()=>setApP(p=>({...p,[P.k]:!p[P.k]}))} style={{...rigaBtn,borderTop:"none",background:"none"}}>
            {freccia(apP[P.k])}
            <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:15,fontWeight:600,color:"var(--tf0cc7c,#f0cc7c)"}}>{nomeGruppo(P.gid)}</span><span style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{P.rr.length} {P.rr.length===1?T.fatte[0]:T.fatte[1]} il {fmtD(P.d)}{ric&&P.mt?" · "+nomeMet(P.mt):""}</span></span>
            <span style={{fontSize:15,fontWeight:700,color:"var(--t7fc99a,#7fc99a)"}}>{fmt(somma(P.rr))}</span>
          </button>
          {apP[P.k]&&<>
            {P.rr.map(s=><button key={s.id} onClick={()=>setSelS(p=>({...p,[s.id]:!p[s.id]}))} style={{...rigaBtn,background:selS[s.id]?"color-mix(in srgb,var(--be8826b,#e8826b) 13%,transparent)":"none"}}>
              <Box on={!!selS[s.id]}/>
              <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:13}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l2(s)}</span></span>
              <span style={{fontSize:13}}>{fmt(val(s))}</span>
            </button>)}
            <div style={{display:"flex",justifyContent:"flex-end",gap:16,padding:"8px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)"}}>
              <button onClick={()=>pdf(P.gid,P.rr,(ric?"Incassate il ":"Pagate il ")+fmtD(P.d))} style={{background:"none",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,cursor:"pointer"}}>PDF</button>{<button onClick={()=>invia(P.gid,P.rr,(ric?"Incassate il ":"Pagate il ")+fmtD(P.d))} style={{background:"none",border:"none",color:"var(--t7fc99a,#7fc99a)",fontSize:13,cursor:"pointer"}}>Invia riepilogo</button>}
              <button onClick={()=>{const q=P.rr.filter(s=>selS[s.id]);salva((q.length?q:P.rr).map(s=>s.id),null);setSelS({});}} style={{background:"none",border:"none",color:"var(--te8826b,#e8826b)",fontSize:13,cursor:"pointer"}}>{P.rr.some(s=>selS[s.id])?"Annulla selezionate ("+P.rr.filter(s=>selS[s.id]).length+")":"Annulla tutto il pagamento"}</button>
            </div>
          </>}
        </div>)}</div>}
      </div>;})}
    </>}

    {selIds.length>0&&tab==="da"&&createPortal(<div style={{position:"fixed",left:12,right:12,bottom:"calc(16px + var(--tabbar-h, 0px) + env(safe-area-inset-bottom))",zIndex:50,maxWidth:600,margin:"0 auto",display:"flex",alignItems:"center",gap:10,padding:"10px 10px 10px 16px",borderRadius:16,background:"color-mix(in srgb,var(--b1a1612,#1a1612) 95%,transparent)",border:"1px solid var(--l3a3226,#3a3226)",boxShadow:"0 10px 30px color-mix(in srgb,var(--l000000,#000000) 50%,transparent)"}}>
      <span style={{flex:1}}><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{selIds.length} {selIds.length===1?"selezionata":"selezionate"}</span><span style={{fontFamily:"Georgia,serif",color:T.col,fontSize:20,fontWeight:700}}>{fmt(selTot)}</span></span>
      <button onClick={()=>setSel({})} style={{background:"none",border:"none",color:"var(--ta39a8a,#a39a8a)",fontSize:13,cursor:"pointer",padding:8}}>Deseleziona</button>
      <button onClick={()=>{setDataPag(today());setMetodo("contanti");setModal(true);}} style={{...S.bG,height:44,padding:"0 16px"}}>{T.az}</button>
    </div>,document.body)}

    {modal&&<Modal title={T.az} onClose={()=>setModal(false)}>
      <div style={{color:"var(--ta39a8a,#a39a8a)",marginBottom:14}}>{selIds.length} {selIds.length===1?"commissione":"commissioni"} · <span style={{fontFamily:"Georgia,serif",color:T.col,fontWeight:700}}>{fmt(selTot)}</span></div>
      {ric&&<>
        <div style={S.lbl}>Come ti hanno pagato</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:6,marginBottom:14}}>
          {METODI_RIC.map(([k,l])=><button key={k} onClick={()=>setMetodo(k)} style={{height:44,borderRadius:10,cursor:"pointer",fontSize:13,fontWeight:600,border:"1px solid "+(metodo===k?"color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 53%,transparent)":"var(--l3a3226,#3a3226)"),background:metodo===k?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"transparent",color:metodo===k?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)"}}>{l}</button>)}
        </div>
      </>}
      <div style={S.lbl}>Data del pagamento</div>
      <input type="date" value={dataPag} onChange={e=>setDataPag(e.target.value)} style={{...S.inp,height:44,fontSize:16}}/>
      <button onClick={conferma} style={{...S.bG,width:"100%",justifyContent:"center",height:48,marginTop:16,fontSize:16}}>Conferma</button>
    </Modal>}
  </div>;
}

export default Commissioni;
