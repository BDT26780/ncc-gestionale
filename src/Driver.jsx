import{useState}from"react";
import{supa,S,Ic,Badge,isExp,isNear,uid,DCOL,DelModal,Modal,F,deleteRecord}from"./shared.jsx";

// ── DRIVER ────────────────────────────────────────────────────────────────────
function Driver({driver,setDriver}){
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({});
  const [delId,setDelId]=useState(null);
  const set=k=>e=>setForm(p=>({...p,[k]:e.target.value}));
  const salva=async()=>{
    if(!form.nome)return alert("Inserire il nome");
    setDriver(p=>{const ex=p.find(d=>d.id===form.id);return ex?p.map(d=>d.id===form.id?form:d):[...p,form]});
    const p2=(form.nome||"").trim().split(" ");await supa.from("driver").upsert({id:form.id,nome:p2[0]||"",cognome:p2.slice(1).join("")||"",nome_completo:form.nome,genere:form.genere||"F",modello:form.modello||null,targa:form.targa||null,telefono:form.telefono||null,email:form.email||null,tipo:form.tipo||"interno",azienda:form.azienda||null,piva:form.piva||null,codice_fiscale:form.cf||null,indirizzo:form.indirizzo||null,licenza_ncc:form.licenza||null,scad_bollo:form.scadBollo||null,scad_patente:form.scadPatente||null,scad_assicurazione:form.scadAss||null,scad_revisione:form.scadRev||null,note:form.note||null,ztl:form.ztl||[]});
    setModal(null);
  };
  const ScT=({label,data})=>{
    if(!data)return null;
    return <Badge color={isExp(data)?"red":isNear(data)?"amber":"green"}>{label}: {data}</Badge>;
  };
  return <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
      <h2 style={{...S.gld,margin:0}}>Driver & Vetture</h2>
      <button style={S.bG} onClick={()=>{setForm({id:uid(),genere:"F",tipo:"interno"});setModal(1)}}><Ic n="pls" z={14}/>Nuovo</button>
    </div>
    {[["interno","I tuoi autisti"],["esterno","Collaboratori esterni"]].map(([tp,tit])=>{const lista=driver.map((d,i)=>({d,i})).filter(({d})=>(d.tipo||"interno")===tp);if(!lista.length)return null;return <div key={tp}>
    <div style={{...S.lbl,margin:"14px 0 8px"}}>{tit}</div>
    {lista.map(({d,i})=><div key={d.id} style={{...S.card,borderLeft:`4px solid ${DCOL[i%DCOL.length]}`}}>
      <div style={{display:"flex",justifyContent:"space-between"}}>
        <div>
          <div style={{color:"var(--tf2efe8,#f2efe8)",fontWeight:600}}>{d.nome}</div>
          {d.tipo==="esterno"&&(d.azienda||d.piva)&&<div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:12}}>{[d.azienda,d.piva&&"P.IVA "+d.piva,d.licenza&&"Lic. "+d.licenza].filter(Boolean).join(" · ")}</div>}
          <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{[d.modello,d.targa].filter(Boolean).join(" · ")}</div>
          {d.telefono&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>WA: {d.telefono}</div>}
        </div>
        <div style={{display:"flex",gap:6}}>
          <button style={S.bGr} onClick={()=>{setForm({...d});setModal(1)}}><Ic n="edt" z={13}/></button>
          <button style={S.bR} onClick={()=>setDelId(d.id)}><Ic n="trs" z={13}/></button>
        </div>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:7}}>
        {!d.telefono&&<Badge color="amber">Nessun WhatsApp</Badge>}
        <ScT label="Bollo" data={d.scadBollo}/>
        <ScT label="Patente" data={d.scadPatente}/>
        <ScT label="Assicurazione" data={d.scadAss}/>
        <ScT label="Revisione" data={d.scadRev}/>
        {(d.ztl||[]).filter(z=>z.comune).map((z,idx)=><ScT key={idx} label={"ZTL "+z.comune} data={z.scadenza||null}/>)}
      </div>
    </div>)}
    </div>;})}
    {driver.length===0&&<div style={{color:"var(--t5a564e,#5a564e)",textAlign:"center",padding:40}}>Nessun driver</div>}
    {delId&&<DelModal title="Eliminare questo driver?" onClose={()=>setDelId(null)} onConfirm={()=>{deleteRecord("driver",delId);setDriver(p=>p.filter(x=>x.id!==delId));setDelId(null);}}/>}
    {modal&&<Modal title={form.nome?"Modifica driver":"Nuovo driver"} onClose={()=>setModal(null)}>
      <F label="Tipo">
        <div style={{display:"flex",gap:8}}>
          {[["interno","Autista interno"],["esterno","Collaboratore esterno"]].map(([v,l])=><button key={v} type="button" onClick={()=>setForm(p=>({...p,tipo:v}))} style={{flex:1,padding:"9px 7px",borderRadius:8,border:`1px solid ${(form.tipo||"interno")===v?"var(--lf0cc7c,#f0cc7c)":"var(--l2e271e,#2e271e)"}`,background:(form.tipo||"interno")===v?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"var(--b0e0b08,#0e0b08)",color:(form.tipo||"interno")===v?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)",cursor:"pointer",fontSize:13,fontWeight:600}}>{l}</button>)}
        </div>
      </F>
      <F label="Nome e Cognome"><input style={S.inp} value={form.nome||""} onChange={set("nome")}/></F>
      {form.tipo==="esterno"&&<>
        <F label="Azienda"><input style={S.inp} value={form.azienda||""} onChange={set("azienda")}/></F>
        <div style={{display:"flex",gap:10}}>
          <F label="Partita IVA" w="50%"><input style={S.inp} value={form.piva||""} onChange={set("piva")}/></F>
          <F label="Codice fiscale" w="50%"><input style={S.inp} value={form.cf||""} onChange={set("cf")}/></F>
        </div>
        <div style={{display:"flex",gap:10}}>
          <F label="Indirizzo" w="65%"><input style={S.inp} value={form.indirizzo||""} onChange={set("indirizzo")}/></F>
          <F label="Licenza NCC n." w="35%"><input style={S.inp} value={form.licenza||""} onChange={set("licenza")}/></F>
        </div>
      </>}
      <F label="Genere (per messaggio WhatsApp)">
        <div style={{display:"flex",gap:8}}>
          {[["F","Femminile"],["M","Maschile"]].map(([v,l])=>(
            <button key={v} type="button" onClick={()=>setForm(p=>({...p,genere:v}))} style={{flex:1,padding:"7px",borderRadius:6,border:`1px solid ${form.genere===v?"var(--lf0cc7c,#f0cc7c)":"var(--l2e271e,#2e271e)"}`,background:form.genere===v?"color-mix(in srgb,var(--bf0cc7c,#f0cc7c) 13%,transparent)":"var(--b0e0b08,#0e0b08)",color:form.genere===v?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)",cursor:"pointer",fontWeight:600,fontSize:13}}>{l}</button>
          ))}
        </div>
      </F>
      <div style={{display:"flex",gap:10}}>
        <F label="Modello Vettura" w="60%"><input style={S.inp} value={form.modello||""} onChange={set("modello")}/></F>
        <F label="Targa" w="40%"><input style={S.inp} value={form.targa||""} onChange={e=>{const nuovaTarga=e.target.value;const vecchiaTarga=form.targa||"";setForm(p=>{const ztlAggiornate=(p.ztl||[]).map(z=>z.permanente&&nuovaTarga!==vecchiaTarga?{...z,scaduta:true}:z);return{...p,targa:nuovaTarga,ztl:ztlAggiornate};});}} placeholder="AA000BB"/></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="WhatsApp (+39...)" w="50%"><input style={S.inp} value={form.telefono||""} onChange={set("telefono")} placeholder="+393331234567"/></F>
        <F label="Email" w="50%"><input style={S.inp} value={form.email||""} onChange={set("email")}/></F>
      </div>
      <div style={{fontSize:11,color:"var(--t8c877c,#8c877c)",marginBottom:10}}>Formato internazionale per invio WA</div>
      <div style={{display:"flex",gap:10}}>
        <F label="Scad. Bollo" w="50%"><input style={S.inp} type="date" value={form.scadBollo||""} onChange={set("scadBollo")}/></F>
        <F label="Scad. Patente" w="50%"><input style={S.inp} type="date" value={form.scadPatente||""} onChange={set("scadPatente")}/></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Scad. Assicurazione" w="50%"><input style={S.inp} type="date" value={form.scadAss||""} onChange={set("scadAss")}/></F>
        <F label="Scad. Revisione" w="50%"><input style={S.inp} type="date" value={form.scadRev||""} onChange={set("scadRev")}/></F>
      </div>
      <div style={{marginBottom:10}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
          <div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",textTransform:"uppercase",letterSpacing:1}}>ZTL Autorizzazioni</div>
          <button onClick={()=>setForm(p=>({...p,ztl:[...(p.ztl||[]),{comune:"",scadenza:""}]}))} style={{...S.bG,padding:"3px 10px",fontSize:11}}>+ Aggiungi</button>
        </div>
        {(form.ztl||[]).map((z,idx)=>(
          <div key={idx} style={{display:"flex",gap:8,marginBottom:6,alignItems:"center"}}>
            <input style={{...S.inp,flex:2}} placeholder="Comune / ZTL" value={z.comune||""} onChange={e=>setForm(p=>({...p,ztl:p.ztl.map((x,j)=>j===idx?{...x,comune:e.target.value}:x)}))}/>
            <input style={{...S.inp,flex:1}} type="date" value={z.scadenza||""} onChange={e=>setForm(p=>({...p,ztl:p.ztl.map((x,j)=>j===idx?{...x,scadenza:e.target.value}:x)}))} title="Lascia vuoto se permanente"/>
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:"var(--ta39a8a,#a39a8a)",whiteSpace:"nowrap",cursor:"pointer"}}><input type="checkbox" checked={z.permanente||false} onChange={e=>setForm(p=>({...p,ztl:p.ztl.map((x,j)=>j===idx?{...x,permanente:e.target.checked,scadenza:e.target.checked?"":x.scadenza}:x)}))}/> Perm.</label>
            <button onClick={()=>setForm(p=>({...p,ztl:p.ztl.filter((_,j)=>j!==idx)}))} style={{...S.bR,padding:"3px 8px",fontSize:12}}>✕</button>
          </div>
        ))}
      </div>
      <F label="Note"><textarea style={{...S.inp,minHeight:48,resize:"vertical"}} value={form.note||""} onChange={set("note")}/></F>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:8}}>
        <button style={S.bGr} onClick={()=>setModal(null)}>Annulla</button>
        <button style={S.bG} onClick={salva}>Salva</button>
      </div>
    </Modal>}
  </div>;
}


export default Driver;
