import React,{useState,useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {S,F,Modal,supa,uid,fmtD} from "./shared.jsx";

// ── DOCUMENTI ZTL: patenti per autista, carte di circolazione per targa, licenza dell'azienda ──
const TIPI=[["patente","Patente"],["circolazione","Carta di circolazione"],["licenza","Licenza NCC"],["altro","Altro"]];
const NOME_TIPO=Object.fromEntries(TIPI);
const oro="var(--tf0cc7c,#f0cc7c)",grigio="var(--ta39a8a,#a39a8a)",bianco="var(--tf2efe8,#f2efe8)";
const pulisci=s=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]+/g,"_");

export default function Documenti({driver}){
  const [docs,setDocs]=useState([]);
  const [err,setErr]=useState("");
  const [sel,setSel]=useState({});
  const [pronti,setPronti]=useState({});
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({});
  const [file,setFile]=useState(null);
  const [lavoro,setLavoro]=useState("");
  const [canc,setCanc]=useState(null);
  const cache=useRef({});

  const carica=()=>supa.from("documenti").select("*").order("creato",{ascending:false}).then(({data,error})=>{
    if(error){console.error("Errore documenti:",error);setErr("Non riesco a leggere i documenti: controlla di aver creato la tabella su Supabase.");return;}
    setErr("");setDocs(data||[]);});
  useEffect(()=>{carica();},[]);

  const targhe=[...new Set([...driver.map(d=>(d.targa||"").toUpperCase().trim()),...docs.map(d=>(d.targa||"").toUpperCase().trim())].filter(Boolean))].sort();
  const nomeDrv=id=>{const d=driver.find(x=>x.id===id);return d?d.nome:"Autista";};

  // scarica in anticipo i file selezionati: così l'invio parte subito al tocco (serve su iPhone)
  const prepara=d=>{
    if(cache.current[d.id])return;
    supa.storage.from("documenti").download(d.path).then(({data,error})=>{
      if(error||!data){console.error("Errore download:",error);return;}
      const est=(d.path.split(".").pop()||"pdf");
      cache.current[d.id]=new File([data],pulisci(d.nome||"documento")+"."+est,{type:d.mime||data.type||"application/octet-stream"});
      setPronti(p=>({...p,[d.id]:true}));
    });
  };
  const tocca=d=>{setSel(p=>{const n={...p};if(n[d.id])delete n[d.id];else{n[d.id]=true;prepara(d);}return n;});};
  const selIds=Object.keys(sel);
  const tuttiPronti=selIds.length>0&&selIds.every(id=>pronti[id]);

  const invia=()=>{
    const files=selIds.map(id=>cache.current[id]).filter(Boolean);
    if(!files.length)return;
    const dati={files,title:"Documenti",text:"In allegato i documenti richiesti per l'accesso ZTL."};
    if(navigator.canShare&&navigator.canShare({files})){
      navigator.share(dati).catch(e=>{if(e&&e.name!=="AbortError"){console.error("Condivisione:",e);setErr("Condivisione non riuscita: riprova.");}});
    }else{
      files.forEach(f=>{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();});
      setErr("Questo browser non allega i file da solo: li ho scaricati, allegali alla mail a mano.");
    }
  };

  const apri=d=>{
    const w=window.open("","_blank");
    supa.storage.from("documenti").createSignedUrl(d.path,300).then(({data,error})=>{
      if(error||!data){console.error("Errore apertura:",error);if(w)w.close();setErr("Non riesco ad aprire il documento.");return;}
      if(w)w.location.href=data.signedUrl;else window.location.href=data.signedUrl;
    });
  };

  const nuovo=(tipo,extra)=>{setForm({tipo,nome:"",...extra});setFile(null);setModal("nuovo");};
  const salva=()=>{
    if(!file){setErr("Scegli il file da caricare.");return;}
    const id=uid();const est=(file.name.split(".").pop()||"pdf").toLowerCase();
    const tipo=form.tipo||"altro";
    const nome=(form.nome||"").trim()||(NOME_TIPO[tipo]+(tipo==="patente"&&form.driverId?" "+nomeDrv(form.driverId):"")+(tipo==="circolazione"&&form.targa?" "+form.targa.toUpperCase():""));
    const path=tipo+"/"+id+"."+est;
    setLavoro("Carico…");
    supa.storage.from("documenti").upload(path,file,{contentType:file.type||undefined,upsert:false}).then(({error})=>{
      if(error){console.error("Errore caricamento:",error);setLavoro("");setErr("Caricamento non riuscito: controlla la cartella documenti su Supabase.");return;}
      const rec={id,nome,tipo,driver_id:tipo==="patente"?(form.driverId||null):null,targa:tipo==="circolazione"?((form.targa||"").toUpperCase().trim()||null):null,path,mime:file.type||null,dimensione:file.size||null};
      supa.from("documenti").insert(rec).then(({error:e2})=>{
        setLavoro("");
        if(e2){console.error("Errore salvataggio documento:",e2);setErr("File caricato ma non registrato: riprova.");return;}
        setModal(null);setErr("");carica();
      });
    });
  };
  const elimina=d=>{
    supa.storage.from("documenti").remove([d.path]).then(({error})=>{
      if(error)console.error("Errore eliminazione file:",error);
      supa.from("documenti").delete().eq("id",d.id).then(({error:e2})=>{
        if(e2){console.error("Errore eliminazione:",e2);setErr("Eliminazione non riuscita.");return;}
        setSel(p=>{const n={...p};delete n[d.id];return n;});delete cache.current[d.id];setCanc(null);carica();
      });
    });
  };

  const riga=d=>{const on=!!sel[d.id];return <div key={d.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderTop:"1px solid var(--l2e271e,#2e271e)",background:on?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 12%,transparent)":"transparent"}}>
    <button onClick={()=>tocca(d)} aria-pressed={on} aria-label={"Seleziona "+d.nome} style={{width:26,height:26,flex:"none",borderRadius:7,border:on?"none":"2px solid var(--l8c877c,#8c877c)",background:on?"var(--bf0cc7c,#f0cc7c)":"transparent",color:"var(--t0e0b08,#0e0b08)",fontWeight:800,fontSize:15,cursor:"pointer"}}>{on?"✓":""}</button>
    <button onClick={()=>tocca(d)} style={{flex:1,minWidth:0,textAlign:"left",background:"none",border:"none",padding:0,cursor:"pointer",fontFamily:"inherit"}}>
      <span style={{display:"block",fontSize:15,fontWeight:600,color:bianco,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{d.nome}</span>
      <span style={{display:"block",fontSize:12,color:grigio}}>{NOME_TIPO[d.tipo]||d.tipo}{d.creato?" · caricato il "+fmtD(d.creato.slice(0,10)):""}{on&&!pronti[d.id]?" · preparo…":""}</span>
    </button>
    <button onClick={()=>apri(d)} style={{...S.bGr,padding:"6px 10px",fontSize:13}}>Apri</button>
    <button onClick={()=>setCanc(d)} aria-label={"Elimina "+d.nome} style={{background:"none",border:"none",color:"var(--te8826b,#e8826b)",fontSize:18,cursor:"pointer",padding:"4px 6px"}}>✕</button>
  </div>;};

  const gruppo=(titolo,sotto,lista,aggiungi)=><div key={titolo} style={{...S.card,padding:0,overflow:"hidden",marginBottom:12}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"12px 14px"}}>
      <div style={{minWidth:0}}><div style={{fontSize:16,fontWeight:700,color:oro}}>{titolo}</div>{sotto&&<div style={{fontSize:12,color:grigio}}>{sotto}</div>}</div>
      <button onClick={aggiungi} style={{...S.bGr,padding:"7px 12px",fontSize:13,flex:"none"}}>+ Aggiungi</button>
    </div>
    {lista.length===0?<div style={{padding:"10px 14px 14px",fontSize:13,color:grigio,borderTop:"1px solid var(--l2e271e,#2e271e)"}}>Nessun documento</div>:lista.map(riga)}
  </div>;

  const azienda=docs.filter(d=>d.tipo==="licenza"||d.tipo==="altro"||(d.tipo==="patente"&&!d.driver_id)||(d.tipo==="circolazione"&&!d.targa));

  return <div>
    <h2 style={{...S.gld,marginTop:0}}>Documenti</h2>
    <div style={{fontSize:13,color:grigio,marginBottom:14}}>Tocca i documenti da mandare, poi "Invia via mail": si apre la condivisione e scegli Mail, i file partono come allegati.</div>
    {err&&<div style={{marginBottom:12,padding:"10px 12px",borderRadius:10,background:"var(--b43180f,#43180f)",border:"1px solid var(--ld9634b,#d9634b)",color:"var(--te8826b,#e8826b)",fontSize:13}}>{err}</div>}

    <div style={{fontSize:12,letterSpacing:1,textTransform:"uppercase",color:grigio,margin:"6px 0 8px"}}>Azienda</div>
    {gruppo("Licenza e altri documenti","Licenza NCC, visure, assicurazioni…",azienda,()=>nuovo("licenza"))}

    <div style={{fontSize:12,letterSpacing:1,textTransform:"uppercase",color:grigio,margin:"16px 0 8px"}}>Autisti · patenti</div>
    {driver.map(d=>gruppo(d.nome+(d.cognome?" "+d.cognome:""),d.tipo==="esterno"?(d.azienda||"Collaboratore esterno"):"Patente",docs.filter(x=>x.tipo==="patente"&&x.driver_id===d.id),()=>nuovo("patente",{driverId:d.id})))}

    <div style={{fontSize:12,letterSpacing:1,textTransform:"uppercase",color:grigio,margin:"16px 0 8px"}}>Auto · carte di circolazione</div>
    {targhe.map(t=>gruppo(t,(driver.filter(d=>(d.targa||"").toUpperCase().trim()===t).map(d=>d.nome).join(", "))||"Carta di circolazione",docs.filter(x=>x.tipo==="circolazione"&&(x.targa||"").toUpperCase().trim()===t),()=>nuovo("circolazione",{targa:t})))}
    <button onClick={()=>nuovo("circolazione",{targa:""})} style={{...S.bGr,marginBottom:90}}>+ Carta di circolazione di un'altra auto</button>

    {selIds.length>0&&createPortal(<div style={{position:"fixed",left:0,right:0,bottom:"calc(var(--tabbar-h,0px) + 12px + env(safe-area-inset-bottom))",zIndex:60,display:"flex",justifyContent:"center",padding:"0 12px",pointerEvents:"none"}}>
      <div style={{pointerEvents:"auto",display:"flex",alignItems:"center",gap:10,maxWidth:560,width:"100%",padding:"10px 12px",borderRadius:16,background:"var(--b262019,#262019)",border:"1px solid var(--l4a3d2a,#4a3d2a)",boxShadow:"0 14px 36px rgba(0,0,0,0.5)"}}>
        <span style={{flex:1,fontSize:14,color:bianco}}>{selIds.length} {selIds.length===1?"documento":"documenti"}</span>
        <button onClick={()=>setSel({})} style={{...S.bGr,padding:"8px 12px"}}>Annulla</button>
        <button onClick={invia} disabled={!tuttiPronti} style={{...S.bG,padding:"8px 14px",opacity:tuttiPronti?1:0.6}}>{tuttiPronti?"Invia via mail":"Preparo…"}</button>
      </div>
    </div>,document.body)}

    {modal==="nuovo"&&<Modal title="Nuovo documento" onClose={()=>setModal(null)}>
      <F label="Tipo"><select style={S.inp} value={form.tipo} onChange={e=>setForm(p=>({...p,tipo:e.target.value}))}>{TIPI.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></F>
      {form.tipo==="patente"&&<F label="Autista"><select style={S.inp} value={form.driverId||""} onChange={e=>setForm(p=>({...p,driverId:e.target.value}))}><option value="">—</option>{driver.map(d=><option key={d.id} value={d.id}>{d.nome}{d.cognome?" "+d.cognome:""}</option>)}</select></F>}
      {form.tipo==="circolazione"&&<F label="Targa"><input style={S.inp} value={form.targa||""} placeholder="Es. GR389RD" onChange={e=>setForm(p=>({...p,targa:e.target.value.toUpperCase()}))}/></F>}
      <F label="Nome (facoltativo)"><input style={S.inp} value={form.nome||""} placeholder="Es. Patente fronte e retro" onChange={e=>setForm(p=>({...p,nome:e.target.value}))}/></F>
      <F label="File (PDF o foto)"><input type="file" accept="application/pdf,image/*" onChange={e=>setFile(e.target.files&&e.target.files[0]||null)} style={{...S.inp,height:"auto",lineHeight:"normal",padding:"10px 12px"}}/></F>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:8}}>
        <button onClick={()=>setModal(null)} style={S.bGr}>Annulla</button>
        <button onClick={salva} disabled={!!lavoro} style={{...S.bG,opacity:lavoro?0.6:1}}>{lavoro||"Carica"}</button>
      </div>
    </Modal>}
    {canc&&<Modal title="Eliminare il documento?" onClose={()=>setCanc(null)}>
      <div style={{fontSize:14,color:bianco,marginBottom:14}}>{canc.nome} verrà eliminato definitivamente.</div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button onClick={()=>setCanc(null)} style={S.bGr}>Annulla</button><button onClick={()=>elimina(canc)} style={{...S.bG,background:"var(--bd9634b,#d9634b)",color:"#fff"}}>Elimina</button></div>
    </Modal>}
  </div>;
}
