import {useState} from "react";
import {S,supa,fmt,fmtD,today,Modal,deleteRecord} from "./shared.jsx";

// ── COLLABORATORI ESTERNI: fatture da saldare (servizi affidati in fattura) ──
const MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const MET=[["bonifico","Bonifico"],["carta","Carta"],["contanti","Contanti"],["paypal","PayPal"]];
const ordina=a=>[...a].sort((x,y)=>((x.data||"")+(x.ora||"")).localeCompare((y.data||"")+(y.ora||"")));
const compenso=s=>parseFloat(s.prezzoDriver)||0;
const idSpesa=s=>"cs"+s.id;

function Box({on}){
  return <span style={{width:22,height:22,flex:"none",boxSizing:"border-box",borderRadius:7,border:on?"none":"2px solid var(--l5a564e,#5a564e)",background:on?"var(--bf0cc7c,#f0cc7c)":"transparent",color:"var(--t0e0b08,#0e0b08)",fontSize:14,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{on?"✓":""}</span>;
}

function Collaboratori({servizi,setServizi,driver,clienti,setSpese,onVai}){
  const [sel,setSel]=useState({});
  const [modal,setModal]=useState(null);
  const [dataPag,setDataPag]=useState(today());
  const [metodo,setMetodo]=useState("bonifico");
  const [aliq,setAliq]=useState("10");
  const [apSt,setApSt]=useState({});
  const [err,setErr]=useState("");

  const esterni=driver.filter(d=>d.tipo==="esterno").sort((a,b)=>(a.nome||"").localeCompare(b.nome||""));
  const cli=id=>(clienti.find(c=>c.id===id)||{}).nome||"";
  const l1=s=>fmtD(s.data)+(s.ora?" "+s.ora:"")+(s.nomeUtente?" · "+s.nomeUtente:"");
  const l2=s=>[(s.pickup||"")+" → "+(s.dropoff||""),cli(s.committenteId)?"cliente "+cli(s.committenteId):"","servizio "+fmt(parseFloat(s.prezzo)||0)].filter(x=>x&&x.trim()).join(" · ");
  const inFatt=d=>servizi.filter(s=>s.driverId===d.id&&s.affido==="fattura"&&compenso(s)>0&&(s.data||"")<=today());
  const daSaldare=d=>ordina(inFatt(d).filter(s=>!s.collabPagatoIl));
  const saldate=d=>inFatt(d).filter(s=>s.collabPagatoIl);
  const tiDeve=d=>servizi.filter(s=>s.driverId===d.id&&s.affido==="commissione"&&!s.commRicIl).reduce((t,s)=>t+(parseFloat(s.commRic)||0),0);
  const somma=a=>a.reduce((t,s)=>t+compenso(s),0);

  const paga=(d,ids)=>{
    setErr("");
    const dt=dataPag||today();
    const rr=servizi.filter(s=>ids.includes(s.id));
    const al=parseFloat(aliq)/100;
    const nuoveSpese=rr.map(s=>({id:idSpesa(s),tipo:"pagamento_driver",data:dt,
      descrizione:"Collaboratore "+d.nome+(d.azienda?" ("+d.azienda+")":"")+" · servizio n. "+s.id+" del "+fmtD(s.data)+" · "+(s.pickup||"")+" → "+(s.dropoff||""),
      importo:(s.ivaSeparata?compenso(s)*(1+al):compenso(s)).toFixed(2),aliqIva:aliq,driverId:d.id,
      isQuota:false,quotaNum:null,quotaTot:null,quotaManuale:false,anniAmmort:3,pctAmmort:25,note:"Creata automaticamente dalla pagina Collaboratori"}));
    setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,collabPagatoIl:dt,metodoCollabPagato:metodo}:s));
    setSpese(p=>[...p.filter(x=>!nuoveSpese.some(n=>n.id===x.id)),...nuoveSpese]);
    supa.from("servizi").update({collab_pagato_il:dt,metodo_collab_pagato:metodo}).in("id",ids).then(({error})=>{if(error){console.error("Errore collaboratori:",error);setErr("Errore nel salvataggio: premi Aggiorna e riprova.");}});
    setSel({});setModal(null);setApSt(p=>({...p,[d.id]:true}));
  };
  const annulla=ids=>{
    setErr("");
    setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,collabPagatoIl:null,metodoCollabPagato:null}:s));
    const idsSp=ids.map(id=>"cs"+id);
    setSpese(p=>p.filter(x=>!idsSp.includes(x.id)));
    idsSp.forEach(id=>deleteRecord("spese",id));
    supa.from("servizi").update({collab_pagato_il:null,metodo_collab_pagato:null}).in("id",ids).then(({error})=>{if(error){console.error("Errore collaboratori:",error);setErr("Errore nel salvataggio: premi Aggiorna e riprova.");}});
  };

  const rigaBtn={width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 12px",border:"none",borderTop:"1px solid var(--l2e271e,#2e271e)",color:"var(--tf2efe8,#f2efe8)",cursor:"pointer",textAlign:"left",fontFamily:"inherit",background:"none"};
  const freccia=aperto=><span style={{color:"var(--ta39a8a,#a39a8a)",display:"inline-block",transform:aperto?"rotate(90deg)":"none",transition:"transform 200ms ease",width:14}}>›</span>;
  const nomeMet=k=>(MET.find(x=>x[0]===k)||[k,k||""])[1];

  if(!esterni.length)return <div>
    <h2 style={{...S.gld,margin:"0 0 14px"}}>Collaboratori</h2>
    <div style={{...S.card,textAlign:"center",color:"var(--ta39a8a,#a39a8a)",padding:30}}>Nessun collaboratore esterno.<br/>Lo aggiungi da Driver, scegliendo "Collaboratore esterno".</div>
  </div>;

  return <div>
    <h2 style={{...S.gld,margin:"0 0 14px"}}>Collaboratori</h2>
    {err&&<div style={{color:"var(--te8826b,#e8826b)",fontSize:13,marginBottom:10}}>{err}</div>}
    {esterni.map(d=>{
      const ds=daSaldare(d);const st=saldate(d);const deve=tiDeve(d);
      const selD=ds.filter(s=>sel[s.id]);
      const mesi=[...new Set(st.map(s=>s.collabPagatoIl.slice(0,7)))].sort().reverse().map(m=>({m,nome:MESI[parseInt(m.slice(5,7),10)-1]+" "+m.slice(0,4),rr:ordina(st.filter(s=>s.collabPagatoIl.slice(0,7)===m))}));
      return <div key={d.id} style={{...S.card,padding:0,overflow:"hidden",marginBottom:14}}>
        <div style={{padding:"14px 14px 10px"}}>
          <div style={{fontSize:18,fontWeight:700,color:"var(--tf2efe8,#f2efe8)"}}>{d.nome}</div>
          {d.azienda&&<div style={{fontSize:14,color:"var(--tf0cc7c,#f0cc7c)"}}>{d.azienda}</div>}
          <div style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)",lineHeight:1.6,marginTop:4}}>
            {[d.piva&&"P.IVA "+d.piva,d.cf&&"C.F. "+d.cf,d.licenza&&"Licenza NCC "+d.licenza].filter(Boolean).join(" · ")}
            {d.indirizzo&&<div>{d.indirizzo}</div>}
            {[d.telefono,d.email,[d.modello,d.targa].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}
          </div>
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <div style={{flex:1,padding:"8px 10px",borderRadius:12,background:"color-mix(in srgb,var(--be8826b,#e8826b) 8%,transparent)",border:"1px solid color-mix(in srgb,var(--le8826b,#e8826b) 27%,transparent)"}}><div style={{fontSize:10,fontWeight:600,letterSpacing:1,textTransform:"uppercase",color:"var(--ta39a8a,#a39a8a)"}}>Gli devi</div><div style={{fontSize:18,fontWeight:700,color:"var(--te8826b,#e8826b)"}}>{fmt(somma(ds))}</div></div>
            <button onClick={()=>onVai&&onVai("commissioni")} style={{flex:1,textAlign:"left",padding:"8px 10px",borderRadius:12,background:"color-mix(in srgb,var(--b7fc99a,#7fc99a) 8%,transparent)",border:"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 27%,transparent)",cursor:"pointer",fontFamily:"inherit"}}><div style={{fontSize:10,fontWeight:600,letterSpacing:1,textTransform:"uppercase",color:"var(--ta39a8a,#a39a8a)"}}>Ti deve ›</div><div style={{fontSize:18,fontWeight:700,color:"var(--t7fc99a,#7fc99a)"}}>{fmt(deve)}</div></button>
          </div>
        </div>
        <div style={{padding:"6px 14px",fontSize:12,fontWeight:600,color:"var(--ta39a8a,#a39a8a)",borderTop:"1px solid var(--l2e271e,#2e271e)"}}>Fatture da saldare</div>
        {ds.length===0&&<div style={{padding:"4px 14px 12px",fontSize:13,color:"var(--t7fc99a,#7fc99a)"}}>Nessuna fattura da saldare</div>}
        {ds.map(s=><button key={s.id} onClick={()=>setSel(p=>({...p,[s.id]:!p[s.id]}))} style={{...rigaBtn,background:sel[s.id]?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 12%,transparent)":"none"}}>
          <Box on={!!sel[s.id]}/>
          <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:14}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l2(s)}</span></span>
          <span style={{fontSize:14,fontWeight:600}}>{fmt(compenso(s))}{s.ivaSeparata?" + IVA":""}</span>
        </button>)}
        {selD.length>0&&<div style={{padding:"10px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)"}}><button onClick={()=>{setDataPag(today());setMetodo("bonifico");setAliq("10");setModal({d,ids:selD.map(s=>s.id)});}} style={{...S.bG,width:"100%",justifyContent:"center",height:44}}>Segna pagate · {fmt(somma(selD))}</button></div>}
        {mesi.length>0&&<>
          <button onClick={()=>setApSt(p=>({...p,[d.id]:!p[d.id]}))} style={{...rigaBtn,fontSize:13,color:"var(--ta39a8a,#a39a8a)"}}>{freccia(apSt[d.id])}<span style={{flex:1}}>Storico pagamenti</span><span>{st.length} {st.length===1?"fattura":"fatture"}</span></button>
          {apSt[d.id]&&<div style={{padding:"0 10px 10px"}}>{mesi.map(M=><div key={M.m} style={{marginTop:8,borderRadius:10,background:"var(--b201a14,#201a14)",border:"1px solid var(--l2e271e,#2e271e)",overflow:"hidden"}}>
            <div style={{display:"flex",justifyContent:"space-between",padding:"10px 12px"}}><span style={{fontWeight:700}}>{M.nome}</span><span style={{fontWeight:700,color:"var(--t7fc99a,#7fc99a)"}}>{fmt(somma(M.rr))}</span></div>
            {M.rr.map(s=><div key={s.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)"}}>
              <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:13}}>{l1(s)}</span><span style={{display:"block",fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>pagata il {fmtD(s.collabPagatoIl)}{s.metodoCollabPagato?" · "+nomeMet(s.metodoCollabPagato):""}</span></span>
              <span style={{fontSize:13}}>{fmt(compenso(s))}</span>
              <button onClick={()=>annulla([s.id])} style={{background:"none",border:"none",color:"var(--te8826b,#e8826b)",fontSize:12,cursor:"pointer"}}>Annulla</button>
            </div>)}
          </div>)}</div>}
        </>}
      </div>;
    })}

    {modal&&<Modal title="Segna pagate" onClose={()=>setModal(null)}>
      <div style={{color:"var(--ta39a8a,#a39a8a)",marginBottom:14}}>{modal.d.nome} · {modal.ids.length} {modal.ids.length===1?"fattura":"fatture"} · <span style={{...S.gld,fontWeight:700}}>{fmt(somma(servizi.filter(s=>modal.ids.includes(s.id))))}</span></div>
      <div style={S.lbl}>Come l'hai pagato</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,marginBottom:14}}>
        {MET.map(([k,l])=><button key={k} onClick={()=>setMetodo(k)} style={{height:44,borderRadius:10,cursor:"pointer",fontSize:13,fontWeight:600,border:"1px solid "+(metodo===k?"color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 53%,transparent)":"var(--l3a3226,#3a3226)"),background:metodo===k?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"transparent",color:metodo===k?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)"}}>{l}</button>)}
      </div>
      <div style={S.lbl}>IVA nella fattura del collaboratore</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:14}}>
        {[["10","10%"],["0","Senza IVA (forfettario)"]].map(([k,l])=><button key={k} onClick={()=>setAliq(k)} style={{height:44,borderRadius:10,cursor:"pointer",fontSize:13,fontWeight:600,border:"1px solid "+(aliq===k?"color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 53%,transparent)":"var(--l3a3226,#3a3226)"),background:aliq===k?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"transparent",color:aliq===k?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)"}}>{l}</button>)}
      </div>
      <div style={S.lbl}>Data del pagamento</div>
      <input type="date" value={dataPag} onChange={e=>setDataPag(e.target.value)} style={{...S.inp,height:44,fontSize:16}}/>
      <div style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)",marginTop:10}}>Per ogni fattura viene creata in automatico la spesa "Pagamento Driver", che trovi in Spese.</div>
      <button onClick={()=>paga(modal.d,modal.ids)} style={{...S.bG,width:"100%",justifyContent:"center",height:48,marginTop:14,fontSize:16}}>Conferma</button>
    </Modal>}
  </div>;
}

export default Collaboratori;
