import {useState} from "react";
import {S,supa,fmt,fmtD,today,Modal} from "./shared.jsx";

// ── COMMISSIONI AI COMMITTENTI ────────────────────────────────────────────────
const MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const val=s=>parseFloat(s.commissione)||0;
const somma=a=>a.reduce((t,s)=>t+val(s),0);
const ordina=a=>[...a].sort((x,y)=>((x.data||"")+(x.ora||"")).localeCompare((y.data||"")+(y.ora||"")));

function Box({on,parz}){
  return <span style={{width:22,height:22,flex:"none",boxSizing:"border-box",borderRadius:7,border:on?"none":"2px solid "+(parz?"#d6b46a":"#5a564e"),background:on?"#d6b46a":"transparent",color:"#0e0b08",fontSize:14,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{on?"✓":(parz?"–":"")}</span>;
}

function Commissioni({servizi,setServizi,clienti,driver}){
  const [tab,setTab]=useState("da");
  const [sel,setSel]=useState({});
  const [modal,setModal]=useState(false);
  const [dataPag,setDataPag]=useState(today());
  const [apM,setApM]=useState({});
  const [apP,setApP]=useState({});
  const [err,setErr]=useState("");
  const [selS,setSelS]=useState({});

  const nomeCli=id=>(clienti.find(c=>c.id===id)||{}).nome||"Senza committente";
  const telCli=id=>((clienti.find(c=>c.id===id)||{}).telefono||"").replace(/[^0-9]/g,"").replace(/^00/,"");
  const nomeDrv=id=>(driver.find(d=>d.id===id)||{}).nome||"";
  const l1=s=>fmtD(s.data)+(s.ora?" "+s.ora:"")+(s.nomeUtente?" · "+s.nomeUtente:"");
  const l2=s=>[(s.pickup||"")+" → "+(s.dropoff||""),nomeDrv(s.driverId),"servizio "+fmt(parseFloat(s.prezzo)||0),s.metodoCommissione||""].filter(x=>x&&x.trim()).join(" · ");

  const lim=new Date();lim.setMonth(lim.getMonth()-13);const limS=lim.toISOString().slice(0,10);
  const conC=servizi.filter(s=>val(s)>0&&(s.data||"")>=limS);
  const da=conC.filter(s=>!s.commissionePagataIl);
  const pag=conC.filter(s=>s.commissionePagataIl);

  const gruppi=[...new Set(da.map(s=>s.committenteId))].map(id=>({id,nome:nomeCli(id),rr:ordina(da.filter(s=>s.committenteId===id))})).sort((a,b)=>a.nome.localeCompare(b.nome));
  const selIds=da.filter(s=>sel[s.id]).map(s=>s.id);
  const selTot=somma(da.filter(s=>sel[s.id]));
  const toggle=id=>setSel(p=>({...p,[id]:!p[id]}));
  const toggleG=g=>{const tutti=g.rr.every(s=>sel[s.id]);setSel(p=>{const n={...p};g.rr.forEach(s=>{n[s.id]=!tutti;});return n;});};

  const salva=(ids,valore)=>{
    setErr("");
    setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,commissionePagataIl:valore}:s));
    supa.from("servizi").update({commissione_pagata_il:valore}).in("id",ids).then(({error})=>{if(error){console.error("Errore commissioni:",error);setErr("Errore nel salvataggio: premi Aggiorna e riprova.");}});
  };
  const conferma=()=>{const d=dataPag||today();salva(selIds,d);setSel({});setModal(false);setApM(p=>({...p,[d.slice(0,7)]:true}));setTab("st");};

  const mesi=[...new Set(pag.map(s=>s.commissionePagataIl.slice(0,7)))].sort().reverse().map(m=>{
    const inM=pag.filter(s=>s.commissionePagataIl.slice(0,7)===m);
    const keys=[...new Set(inM.map(s=>s.committenteId+"|"+s.commissionePagataIl))].sort((a,b)=>b.split("|")[1].localeCompare(a.split("|")[1]));
    return {m,nome:MESI[parseInt(m.slice(5,7),10)-1]+" "+m.slice(0,4),tot:somma(inM),n:inM.length,pag:keys.map(k=>{const [cid,d]=k.split("|");return {k,cid,d,rr:ordina(inM.filter(s=>s.committenteId===cid&&s.commissionePagataIl===d))};})};
  });

  const invia=(cid,rr,titolo)=>{
    const tel=telCli(cid);if(!tel)return;
    const msg=["*Commissioni*",titolo,"",...rr.map(s=>"- "+l1(s)+" · "+(s.pickup||"")+" → "+(s.dropoff||"")+" → *"+fmt(val(s))+"*"),"","Totale: *"+fmt(somma(rr))+"*"].join("\n");
    window.open("https://wa.me/"+tel+"?text="+encodeURIComponent(msg),"_blank");
  };

  const segBtn=(id,l)=><button onClick={()=>{setTab(id);setSel({});}} style={{flex:1,height:38,border:"none",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:600,background:tab===id?"#d6b46a22":"transparent",color:tab===id?"#d6b46a":"#a39a8a"}}>{l}</button>;
  const freccia=aperto=><span style={{color:"#a39a8a",display:"inline-block",transform:aperto?"rotate(90deg)":"none",transition:"transform 200ms ease",width:14}}>›</span>;
  const rigaBtn={width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 12px",border:"none",borderTop:"1px solid #2e271e",color:"#f2efe8",cursor:"pointer",textAlign:"left",fontFamily:"inherit"};

  return <div style={{paddingBottom:selIds.length?110:20}}>
    <div style={{...S.card,padding:"14px 16px"}}>
      <div style={S.lbl}>Da corrispondere ai committenti</div>
      <div style={{...S.gld,fontSize:30,fontWeight:700}}>{fmt(somma(da))}</div>
    </div>
    <div style={{display:"flex",padding:3,borderRadius:10,background:"#1a1612",border:"1px solid #2e271e",marginBottom:12}}>{segBtn("da","Da pagare")}{segBtn("st","Storico")}</div>
    {err&&<div style={{color:"#e8826b",fontSize:13,marginBottom:10}}>{err}</div>}

    {tab==="da"&&<>
      {gruppi.length===0&&<div style={{textAlign:"center",color:"#a39a8a",padding:"40px 0"}}>Nessuna commissione da pagare</div>}
      {gruppi.map(g=>{const tutti=g.rr.every(s=>sel[s.id]);const alcuni=g.rr.some(s=>sel[s.id]);return <div key={g.id} style={{...S.card,padding:0,overflow:"hidden",marginBottom:12}}>
        <button onClick={()=>toggleG(g)} style={{...rigaBtn,borderTop:"none",background:"none",padding:"12px 14px"}}>
          <Box on={tutti} parz={alcuni&&!tutti}/>
          <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:16,fontWeight:700,color:"#d6b46a"}}>{g.nome}</span><span style={{fontSize:12,color:"#a39a8a"}}>{g.rr.length} {g.rr.length===1?"commissione":"commissioni"}</span></span>
          <span style={{fontSize:16,fontWeight:700}}>{fmt(somma(g.rr))}</span>
        </button>
        {g.rr.map(s=><button key={s.id} onClick={()=>toggle(s.id)} style={{...rigaBtn,background:sel[s.id]?"#d6b46a1f":"none"}}>
          <Box on={!!sel[s.id]}/>
          <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:14}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"#a39a8a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l2(s)}</span></span>
          <span style={{fontSize:14,fontWeight:600}}>{fmt(val(s))}</span>
        </button>)}
        {telCli(g.id)&&<div style={{display:"flex",justifyContent:"flex-end",padding:"8px 12px",borderTop:"1px solid #2e271e"}}><button onClick={()=>invia(g.id,g.rr,"Da pagare")} style={{background:"none",border:"none",color:"#7fc99a",fontSize:13,cursor:"pointer"}}>Invia riepilogo</button></div>}
      </div>;})}
      {gruppi.length>0&&<div style={{textAlign:"center",fontSize:12,color:"#a39a8a"}}>Tocca le commissioni da segnare come corrisposte</div>}
    </>}

    {tab==="st"&&<>
      {mesi.length===0&&<div style={{textAlign:"center",color:"#a39a8a",padding:"40px 0"}}>Nessuna commissione corrisposta negli ultimi 13 mesi</div>}
      {mesi.map(M=><div key={M.m} style={{...S.card,padding:0,overflow:"hidden",marginBottom:10}}>
        <button onClick={()=>setApM(p=>({...p,[M.m]:!p[M.m]}))} style={{...rigaBtn,borderTop:"none",background:"none",padding:"13px 14px"}}>
          {freccia(apM[M.m])}
          <span style={{flex:1}}><span style={{display:"block",fontSize:17,fontWeight:700}}>{M.nome}</span><span style={{fontSize:12,color:"#a39a8a"}}>{M.pag.length} {M.pag.length===1?"pagamento":"pagamenti"} · {M.n} {M.n===1?"commissione":"commissioni"}</span></span>
          <span style={{fontSize:16,fontWeight:700,color:"#7fc99a"}}>{fmt(M.tot)}</span>
        </button>
        {apM[M.m]&&<div style={{padding:"0 10px 10px"}}>{M.pag.map(P=><div key={P.k} style={{marginTop:8,borderRadius:10,background:"#15110d",border:"1px solid #2e271e",overflow:"hidden"}}>
          <button onClick={()=>setApP(p=>({...p,[P.k]:!p[P.k]}))} style={{...rigaBtn,borderTop:"none",background:"none"}}>
            {freccia(apP[P.k])}
            <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:15,fontWeight:600,color:"#d6b46a"}}>{nomeCli(P.cid)}</span><span style={{fontSize:12,color:"#a39a8a"}}>{P.rr.length} {P.rr.length===1?"commissione corrisposta":"commissioni corrisposte"} il {fmtD(P.d)}</span></span>
            <span style={{fontSize:15,fontWeight:700,color:"#7fc99a"}}>{fmt(somma(P.rr))}</span>
          </button>
          {apP[P.k]&&<>
            {P.rr.map(s=><button key={s.id} onClick={()=>setSelS(p=>({...p,[s.id]:!p[s.id]}))} style={{...rigaBtn,background:selS[s.id]?"#e8826b22":"none"}}>
              <Box on={!!selS[s.id]}/>
              <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:13}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"#a39a8a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l2(s)}</span></span>
              <span style={{fontSize:13}}>{fmt(val(s))}</span>
            </button>)}
            <div style={{display:"flex",justifyContent:"flex-end",gap:16,padding:"8px 12px",borderTop:"1px solid #2e271e"}}>
              {telCli(P.cid)&&<button onClick={()=>invia(P.cid,P.rr,"Pagate il "+fmtD(P.d))} style={{background:"none",border:"none",color:"#7fc99a",fontSize:13,cursor:"pointer"}}>Invia riepilogo</button>}
              <button onClick={()=>{const q=P.rr.filter(s=>selS[s.id]);salva((q.length?q:P.rr).map(s=>s.id),null);setSelS({});}} style={{background:"none",border:"none",color:"#e8826b",fontSize:13,cursor:"pointer"}}>{P.rr.some(s=>selS[s.id])?"Annulla selezionate ("+P.rr.filter(s=>selS[s.id]).length+")":"Annulla tutto il pagamento"}</button>
            </div>
          </>}
        </div>)}</div>}
      </div>)}
    </>}

    {selIds.length>0&&tab==="da"&&<div style={{position:"fixed",left:12,right:12,bottom:"calc(16px + var(--tabbar-h, 0px) + env(safe-area-inset-bottom))",zIndex:50,maxWidth:600,margin:"0 auto",display:"flex",alignItems:"center",gap:10,padding:"10px 10px 10px 16px",borderRadius:16,background:"rgba(26,31,46,0.95)",border:"1px solid #3a3226",boxShadow:"0 10px 30px rgba(0,0,0,0.5)"}}>
      <span style={{flex:1}}><span style={{display:"block",fontSize:12,color:"#a39a8a"}}>{selIds.length} {selIds.length===1?"selezionata":"selezionate"}</span><span style={{...S.gld,fontSize:20,fontWeight:700}}>{fmt(selTot)}</span></span>
      <button onClick={()=>setSel({})} style={{background:"none",border:"none",color:"#a39a8a",fontSize:13,cursor:"pointer",padding:8}}>Deseleziona</button>
      <button onClick={()=>{setDataPag(today());setModal(true);}} style={{...S.bG,height:44,padding:"0 16px"}}>Segna corrisposte</button>
    </div>}

    {modal&&<Modal title="Segna corrisposte" onClose={()=>setModal(false)}>
      <div style={{color:"#a39a8a",marginBottom:14}}>{selIds.length} {selIds.length===1?"commissione":"commissioni"} · <span style={{...S.gld,fontWeight:700}}>{fmt(selTot)}</span></div>
      <div style={S.lbl}>Data del pagamento</div>
      <input type="date" value={dataPag} onChange={e=>setDataPag(e.target.value)} style={{...S.inp,height:44,fontSize:16}}/>
      <button onClick={conferma} style={{...S.bG,width:"100%",justifyContent:"center",height:48,marginTop:16,fontSize:16}}>Conferma</button>
    </Modal>}
  </div>;
}

export default Commissioni;
