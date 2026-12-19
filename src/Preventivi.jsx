import React,{useState,useEffect}from"react";
import{eur,S,Ic,Modal,DelModal,F,fmt,uid,today,supa}from"./shared.jsx";
import Indirizzo from "./Indirizzo.jsx";

// ── PREVENTIVI ────────────────────────────────────────────────────────────────
const AZIENDA={
  nome:"BLACK DIAMOND TRANSFERT DI MURRAY ESTHER",
  indirizzo:"Viale Don Giovanni Minzoni 38",
  citta:"20091 Bresso (MI)",
  piva:"14145490968",
  cf:"GRCRHS80L66Z505C",
  email:"blackdiamondtransfert@gmail.com",
  cell:"0039 3806543014",
  web:"www.blackdiamondtransfert.it",
  iban:"IT74R03268223000EMH02528613",
  intestatarioIBAN:"BLACK DIAMOND TRANSFERT DI MURRAY ESTHER",
  firmatario:"Esther Murray",
};

const calcolaPrev=(f,tariff)=>{
  const righe=f.righe||[];
  const sub=righe.reduce((a,r)=>{
    const imp=(parseFloat(r.prezzoUnit)||0)*(parseFloat(r.qta)||1);
    const sc=(parseFloat(r.sconto)||0)/100;
    return a+imp*(1-sc);
  },0);
  const sg=(parseFloat(f.scontoGlobale)||0)/100;
  const dopoSc=sub*(1-sg);
  const aliq=(parseFloat(f.aliqIva)||tariff.iva)/100;
  const iva=dopoSc*aliq;
  return{sub,sgAbs:sub*sg,dopoSc,iva,tot:dopoSc+iva};
};

const MSG={vitto:"Le spese di vitto e alloggio (hotel, pranzo e/o cena) qualora necessarie, sono a carico del cliente e non sono incluse nel presente preventivo.",conferma:"\u00c8 richiesta la conferma del preventivo in oggetto.",saluti:"Cordiali saluti"};
const noteFinali=p=>{const m=p.msgStd||{};const a=[m.vitto&&MSG.vitto,m.conferma&&MSG.conferma].filter(Boolean).join(" ");return [a,(p.note||"").trim(),m.saluti&&MSG.saluti].filter(Boolean).join("\n");};
const descRiga=r=>{
  let d=(r.descrizione||"").trim();
  if(r.tipo==="trasferimento"){
    const da=(r.da||"").trim(),a=(r.a||"").trim();
    if((da||a)&&!(da&&d.includes(da))&&!(a&&d.includes(a)))d+=(d?": ":"")+(da||"...")+" \u2192 "+(a||"...");
  }else if(r.tipo==="disposizione"){
    const n=parseFloat(r.qta)||1;
    if(!/\b(ora|ore)\b/i.test(d))d+=(d?" - ":"")+String(n).replace(".",",")+(n===1?" ora":" ore");
  }
  return d;
};

async function loadPrevTariff(){
  try{
    const[rp,rt]=await Promise.all([
      supa.from("preventivi").select("*").order("data",{ascending:false}),
      supa.from("tariffario").select("*").eq("id","default").single(),
    ]);
    const preventivi=(rp.data||[]).map(r=>({
      id:r.id,data:r.data||"",validita:r.validita||30,
      clienteNome:r.nome_cliente||"",clienteEmail:r.email_cliente||r.cliente_email||"",
      telefonoCli:r.telefono_cli||"",clienteRef:r.cliente_ref||"",
      veicolo:r.veicolo||"",giornoServizio:r.giorno_servizio||"",
      titoloServizio:r.titolo_servizio||"",aliqIva:r.aliq_iva||"",
      scontoGlobale:r.sconto_globale||"0",righe:r.righe_json||[],
      metodiPagamento:r.metodi_pagamento||"",note:r.note||"",
      committenteId:r.committente_id||"",stato:r.stato||"bozza",msgStd:r.messaggi_std||null,
    }));
    const tariff=rt.data?{
      prezzoTrasf:rt.data.prezzo_trasf||425,
      prezzoOra:rt.data.prezzo_ora||50,
      pedaggioStd:rt.data.pedaggio_std||13,
      iva:rt.data.iva||10,firma:rt.data.firma||"",
    }:{prezzoTrasf:425,prezzoOra:50,pedaggioStd:13,iva:10};
    return{preventivi,tariff};
  }catch(e){
    console.error("loadPrevTariff error",e);
    return{preventivi:[],tariff:{prezzoTrasf:425,prezzoOra:50,pedaggioStd:13,iva:10}};
  }
}

async function savePrevList(list){
  if(!list.length)return;
  const {error}=await supa.from("preventivi").upsert(list.map(p=>({
    id:p.id,numero:p.id,data:p.data||null,validita:parseInt(p.validita)||30,
    nome_cliente:p.clienteNome||null,email_cliente:p.clienteEmail||null,
    telefono_cli:p.telefonoCli||null,cliente_ref:p.clienteRef||null,
    veicolo:p.veicolo||null,giorno_servizio:p.giornoServizio||null,
    titolo_servizio:p.titoloServizio||null,aliq_iva:p.aliqIva||null,
    sconto_globale:p.scontoGlobale||"0",righe_json:p.righe||[],
    metodi_pagamento:p.metodiPagamento||null,note:p.note||null,
    committente_id:p.committenteId||null,stato:p.stato||"bozza",messaggi_std:p.msgStd||null,
  })));
  if(error)console.error("savePrevList error:",error);
}

async function saveTariffario(t){
  await supa.from("tariffario").upsert({
    id:"default",prezzo_trasf:t.prezzoTrasf,prezzo_ora:t.prezzoOra,
    pedaggio_std:t.pedaggioStd,iva:t.iva,
  });
}

const apriPercorso=r=>{
  if(!r.da||!r.a){alert("Compila prima Da e A");return;}
  window.open("https://maps.apple.com/?saddr="+encodeURIComponent(r.da)+"&daddr="+encodeURIComponent(r.a)+"&dirflg=d","_blank");
};
const stData={...S.inp,WebkitAppearance:"none",appearance:"none",display:"block"};
const creaServizioDaPrev=(p,c,tariff,cb)=>{
  if(!cb)return;
  const aliq=parseFloat(p.aliqIva)||parseFloat(tariff.iva)||10;
  if(aliq!==10)alert("Questo preventivo ha aliquota IVA "+aliq+"%. Il gestionale calcola l'IVA dei servizi al 10%: controlla il prezzo prima di salvare.");
  const q=r=>parseFloat(r.qta)||1;
  const righe=p.righe||[];
  const disp=righe.filter(r=>r.tipo==="disposizione");
  const nTrasf=righe.filter(r=>r.tipo==="trasferimento").reduce((a,r)=>a+q(r),0);
  const ore=disp.reduce((a,r)=>a+q(r),0);
  const tipo=disp.length&&nTrasf?"combinato":disp.length?"disposizione":"trasferimento";
  const durata=tipo==="combinato"?ore+1.5*nTrasf:tipo==="disposizione"?ore:null;
  const voci=righe.map(r=>(r.descrizione||r.tipo)+(q(r)!==1?" ×"+q(r):"")).join("; ");
  const trasfR=righe.filter(r=>r.tipo==="trasferimento");
  let tratte=null;
  if(trasfR.length+disp.length>=2){
    tratte=[];
    righe.forEach(r=>{
      if(r.tipo==="trasferimento"){const n=Math.max(1,Math.round(q(r)));for(let h=0;h<n;h++)tratte.push({id:uid(),tipo:"trasferimento",ora:"",da:r.da||"",a:r.a||"",ore:"",durata:""});}
      else if(r.tipo==="disposizione")tratte.push({id:uid(),tipo:"disposizione",ora:"",da:"",a:"",ore:q(r),durata:""});
    });
  }
  const unica=trasfR.length===1&&!disp.length?trasfR[0]:null;
  const primoT=tratte?tratte.find(t=>t.tipo==="trasferimento"):null;
  const ultimoT=tratte?[...tratte].reverse().find(t=>t.tipo==="trasferimento"):null;
  const pick=tratte?(primoT?primoT.da||"":""):(unica?unica.da||"":"");
  const drop=tratte?(ultimoT?ultimoT.a||"":""):(unica?unica.a||"":"");
  const altre=righe.filter(r=>!(tratte&&(r.tipo==="trasferimento"||r.tipo==="disposizione")));
  const vociNote=altre.map(r=>(r.descrizione||r.tipo)+(q(r)!==1?" ×"+q(r):"")).join("; ");
  cb({data:p.giornoServizio||"",prezzo:c.tot.toFixed(2),pickup:pick||"",dropoff:drop||"",tipo,oreDisp:ore?Math.min(12,Math.max(1,Math.round(ore))):2,durataManuale:durata,tratte,note:"Da preventivo "+p.id+(p.titoloServizio?" — "+p.titoloServizio:"")+(vociNote?" · "+vociNote:""),committenteId:p.committenteId||"",clienteNome:p.clienteNome||""});
};

function Preventivi({refreshTick=0,onCreaServizio,clienti=[]}){
  const [preventivi,setPrevR]=useState([]);
  const [kmStatus,setKmStatus]=useState("");
  const [sugDa,setSugDa]=useState([]);
  const [sugA,setSugA]=useState([]);
  const [tariff,setTariff]=useState({prezzoTrasf:425,prezzoOra:50,pedaggioStd:13,iva:10});
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({});
  const [delId,setDelId]=useState(null);
  const [showTariff,setShowTariff]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [msg,setMsg]=useState("");
  const [anteprimaPrev,setAnteprimaPrev]=useState(null);
  const [usaAnag,setUsaAnag]=useState(false);

  useEffect(()=>{(async()=>{
    const{preventivi:p,tariff:t}=await loadPrevTariff();
    setPrevR(p);setTariff(t);setLoaded(true);
  })();},[]);

  const savePrev=async list=>{
    setPrevR(list);
    await savePrevList(list);
  };
  const set=k=>e=>setForm(p=>({...p,[k]:e.target.value}));
  const scegliCliente=id=>{
    const c=clienti.find(x=>x.id===id);
    setForm(p=>c?({...p,committenteId:id,clienteNome:c.ragioneSociale||c.nome||"",clienteEmail:c.email||"",telefonoCli:c.telefono||"",clienteRef:c.referente||""}):({...p,committenteId:""}));
  };

  useEffect(()=>{if(refreshTick>0){loadPrevTariff().then(({preventivi:p,tariff:t})=>{setPrevR(p);setTariff(t);});}},[refreshTick]);
  const nuovoPreventivo=()=>{
    setForm({
      id:uid(),data:today(),validita:"30",
      clienteNome:"",clienteEmail:"",telefonoCli:"",clienteRef:"",
      veicolo:"Mercedes-Benz Classe E",giornoServizio:"",titoloServizio:"",
      aliqIva:String(tariff.iva),scontoGlobale:"0",
      righe:[],
      metodiPagamento:"Bonifico bancario intestato a "+AZIENDA.intestatarioIBAN+"\nIBAN: "+AZIENDA.iban,
      note:"",msgStd:{vitto:true,conferma:true,saluti:true},committenteId:"",
    });
    setUsaAnag(true);setModal("edit");
  };

  const addRiga=tipo=>{
    const r={id:uid(),tipo,descrizione:"",qta:1,prezzoUnit:0,sconto:"0",nascosta:false};
    if(tipo==="trasferimento"){r.descrizione="Trasferimento";r.prezzoUnit=tariff.prezzoTrasf;}
    if(tipo==="disposizione"){r.descrizione="Disposizione oraria";r.prezzoUnit=tariff.prezzoOra;}
    if(tipo==="pedaggio"){r.descrizione="Pedaggio Autostradale";r.prezzoUnit=tariff.pedaggioStd;}
    setForm(p=>({...p,righe:[...(p.righe||[]),r]}));
  };

  const updRiga=(rid,patch)=>setForm(p=>({...p,righe:p.righe.map(r=>r.id!==rid?r:{...r,...patch})}));
  const updRigaKm=(rid,patch)=>setForm(p=>({...p,righe:p.righe.map(r=>{
    if(r.id!==rid)return r;
    const n={...r,...patch};
    const km=parseFloat(n.km),pk=parseFloat(n.prezzoKm);
    if(km>0&&pk>0)n.prezzoUnit=Math.round(km*pk*100)/100;
    return n;
  })}));
  const delRiga=rid=>setForm(p=>({...p,righe:p.righe.filter(r=>r.id!==rid)}));

  const salva=async()=>{
    if(!form.clienteNome)return alert("Inserire nome cliente");
    const lista=preventivi.find(p=>p.id===form.id)?preventivi.map(p=>p.id===form.id?form:p):[...preventivi,form];
    await savePrev(lista);setModal(null);
  };

  const eliminaPrev=async id=>{
    await supa.from("preventivi").delete().eq("id",id);
    setPrevR(p=>p.filter(x=>x.id!==id));
  };

  const stampaPDF=prev=>{
    setAnteprimaPrev(prev);
  };

  const inviaWA=prev=>{
    const tel=(prev.telefonoCli||"").replace(/[^0-9]/g,"").replace(/^00/,"");
    if(!tel){alert("Inserire WhatsApp cliente nel preventivo");return;}
    const c=calcolaPrev(prev,tariff);
    const righeVis=(prev.righe||[]).filter(r=>!r.nascosta);
    const lines=[
      "*BLACK DIAMOND TRANSFERT*",
      "_Preventivo "+prev.id+"_","",
      "Gentile "+prev.clienteNome+",",
      "Le inviamo il preventivo per il servizio richiesto:","",
      ...righeVis.map(r=>"- "+descRiga(r)+": "+fmt((parseFloat(r.prezzoUnit)||0)*(parseFloat(r.qta)||1))),
      "",
      "Totale IVA inclusa: *"+fmt(c.tot)+"*","",
      "Per accettare risponda OK a questo messaggio.","",
      "Black Diamond Transfert",
    ].join("\n");
    window.open("https://wa.me/"+tel+"?text="+encodeURIComponent(lines),"_blank");
  };

  const calc=form.righe?calcolaPrev(form,tariff):{sub:0,sgAbs:0,dopoSc:0,iva:0,tot:0};

  if(!loaded)return <div style={{color:"var(--ta39a8a,#a39a8a)",textAlign:"center",padding:40}}>Caricamento preventivi...</div>;

  if(anteprimaPrev){
    const prev=anteprimaPrev;
    const cc=calcolaPrev(prev,tariff);
    const righeVis=(prev.righe||[]).filter(r=>!r.nascosta);
    const dataBella=prev.data?(s=>s.charAt(0).toUpperCase()+s.slice(1))(new Date(prev.data).toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})):"";
    return <div data-preventivo="true" style={{background:"var(--bffffff,#ffffff)",minHeight:"100vh",fontFamily:"Arial,sans-serif",fontSize:13,color:"var(--t111111,#111111)",padding:28,margin:"-18px"}}>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginBottom:20,borderBottom:"1px solid var(--ldddddd,#dddddd)",paddingBottom:12}} className="no-print">
        <button onClick={()=>setAnteprimaPrev(null)} style={{background:"var(--bf0f0f0,#f0f0f0)",border:"1px solid var(--lcccccc,#cccccc)",borderRadius:6,padding:"7px 16px",cursor:"pointer",fontSize:13}}>← Torna</button>
        <button onClick={async(e)=>{
          const btn=e.currentTarget;const lab=btn.textContent;btn.textContent="Creo il PDF...";btn.disabled=true;
          let box=null,wrap=null;
          try{
            const html2pdf=(await import("html2pdf.js")).default;
            box=document.querySelector("[data-preventivo]").cloneNode(true);
            box.querySelectorAll(".no-print").forEach(n=>n.remove());
            box.style.cssText="-webkit-text-size-adjust:none;text-size-adjust:none;width:680px;background:#fff;font-family:Arial,sans-serif;font-size:13px;color:#111;padding:0;margin:0;min-height:0";
            wrap=document.createElement("div");wrap.style.cssText="position:fixed;left:-10000px;top:0;-webkit-text-size-adjust:none;text-size-adjust:none";wrap.appendChild(box);
            document.body.appendChild(wrap);
            await new Promise(r=>setTimeout(r,300));
            const h=box.offsetHeight;
            if(h<1000){box.style.paddingTop=Math.floor((1000-h)/2)+"px";}
            const nome="Preventivo_"+String(prev.clienteNome||"").replace(/[^A-Za-z0-9]+/g,"_")+"_"+(prev.data||"")+".pdf";
            const opt={margin:[15,15,15,15],filename:nome,image:{type:"jpeg",quality:0.95},html2canvas:{scale:2,useCORS:true,backgroundColor:"#ffffff"},jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},pagebreak:{mode:["css","legacy"],avoid:["tr","img",".pv-keep"]}};
            const blob=await html2pdf().set(opt).from(box).outputPdf("blob");
            const file=new File([blob],nome,{type:"application/pdf"});
            let fatto=false;
            if(navigator.maxTouchPoints>1&&navigator.canShare&&navigator.canShare({files:[file]})){
              try{await navigator.share({files:[file]});fatto=true;}catch(err){if(err&&err.name==="AbortError")fatto=true;}
            }
            if(!fatto){const u=URL.createObjectURL(blob);const a=document.createElement("a");a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
          }catch(err){alert("Errore nella creazione del PDF: "+(err&&err.message?err.message:err));}
          finally{if(wrap)wrap.remove();btn.textContent=lab;btn.disabled=false;}
        }} style={{background:"#111",color:"#fff",border:"none",borderRadius:6,padding:"7px 20px",cursor:"pointer",fontSize:13,fontWeight:700}}>⬇ Scarica PDF</button>
        {prev.telefonoCli&&<button onClick={()=>{const tel=(prev.telefonoCli||"").replace(/[^0-9]/g,"").replace(/^00/,"");const msg="Gentile "+prev.clienteNome+",\ncome concordato Le invio in allegato il preventivo n. "+prev.id+" di Black Diamond Transfert.\nResto a disposizione per qualsiasi informazione.\nCordiali saluti,\nBlack Diamond Transfert";window.open("https://wa.me/"+tel+"?text="+encodeURIComponent(msg),"_blank");}} style={{background:"var(--b25d366,#25d366)",color:"var(--tffffff,#ffffff)",border:"none",borderRadius:6,padding:"7px 20px",cursor:"pointer",fontSize:13,fontWeight:700}}>📤 Invia via WhatsApp</button>}
      </div>
      <style>{`
        @media print {
          .no-print{display:none!important}
          * { color: #000 !important; background: #fff !important; border-color: #999 !important; -webkit-print-color-adjust: exact; }
          body { margin: 0 !important; padding: 0 !important; }
          table { border-collapse: collapse !important; }
          td, th { border: 1px solid #999 !important; padding: 4px 8px !important; }
        }
      `}</style>
      <div style={{textAlign:"center",borderBottom:"2px solid var(--l111111,#111111)",paddingBottom:14,marginBottom:18}}>
        <div style={{fontSize:15,fontWeight:"bold",letterSpacing:.5,marginBottom:6}}>{AZIENDA.nome}</div>
        <div style={{fontSize:12,lineHeight:1.7}}>
          <div>{AZIENDA.indirizzo} - {AZIENDA.citta}</div>
          <div>p.iva: {AZIENDA.piva} - c.f.: {AZIENDA.cf}</div>
          <div>Mail: {AZIENDA.email} &nbsp; Cell: {AZIENDA.cell}</div>
          <div>{AZIENDA.web}</div>
        </div>
      </div>
      <div style={{marginBottom:14,fontSize:12,lineHeight:1.8}}>
        <div>{dataBella}</div>
        {prev.clienteNome&&<div><strong>Spett.le: {prev.clienteNome}</strong>{prev.clienteRef&&" - Rif. "+prev.clienteRef}</div>}
        {prev.clienteEmail&&<div>{prev.clienteEmail}</div>}
        {prev.validita&&<div>Preventivo valido {prev.validita} giorni dalla data di emissione.</div>}
      </div>
      <div style={{fontSize:14,fontWeight:"bold",margin:"14px 0 6px",textTransform:"uppercase"}}>
        PREVENTIVO SERVIZIO CON {prev.veicolo||"VEICOLO NCC"}
      </div>
      {prev.giornoServizio&&<div style={{fontWeight:"bold",marginBottom:8}}>
        GIORNO {new Date(prev.giornoServizio).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"})}{prev.titoloServizio?" — "+prev.titoloServizio:""}
      </div>}
      <table style={{width:"100%",borderCollapse:"collapse",marginBottom:14}}>
        <thead>
          <tr style={{background:"var(--beeeeee,#eeeeee)"}}>
            <th style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",fontSize:12,textAlign:"left"}}>Servizio</th>
            <th style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",fontSize:12,textAlign:"left"}}>Descrizione</th>
            <th style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",fontSize:12,textAlign:"right"}}>Q.tà</th>
            <th style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",fontSize:12,textAlign:"right"}}>Importo (€)</th>
          </tr>
        </thead>
        <tbody>
          {righeVis.map(r=>{
            const imp=(parseFloat(r.prezzoUnit)||0)*(parseFloat(r.qta)||1);
            const sc=parseFloat(r.sconto)||0;
            const netto=imp*(1-sc/100);
            return <React.Fragment key={r.id}>
              <tr>
                <td style={{padding:"6px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:12,verticalAlign:"top"}}>{r.tipo==="trasferimento"?"Trasferimento":r.tipo==="disposizione"?"Disposizione oraria":r.tipo==="pedaggio"?"Pedaggio":""}</td>
                <td style={{padding:"6px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:12,verticalAlign:"top"}}>{descRiga(r)}</td>
                <td style={{padding:"6px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:12,textAlign:"right"}}>{r.qta}</td>
                <td style={{padding:"6px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:12,textAlign:"right"}}>{fmt(netto)}</td>
              </tr>
              {sc>0&&<tr>
                <td colSpan="3" style={{padding:"4px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:11,color:"var(--t666666,#666666)"}}>Sconto {sc}%</td>
                <td style={{padding:"4px 8px",border:"1px solid var(--lcccccc,#cccccc)",fontSize:11,textAlign:"right",color:"var(--tcc0000,#cc0000)"}}>- {fmt(imp*sc/100)}</td>
              </tr>}
            </React.Fragment>;
          })}
        </tbody>
      </table>
      <table style={{width:"100%",borderCollapse:"collapse",marginBottom:14}}>
        <tbody>
          <tr style={{fontWeight:"bold",background:"var(--bf5f5f5,#f5f5f5)"}}>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}>Totale servizi</td><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}/><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",textAlign:"right"}}>{fmt(cc.sub)}</td>
          </tr>
          {(parseFloat(prev.scontoGlobale)||0)>0&&<tr style={{fontWeight:"bold",background:"var(--bf5f5f5,#f5f5f5)"}}>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}>Sconto {prev.scontoGlobale}%</td><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}/><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",textAlign:"right",color:"var(--tcc0000,#cc0000)"}}>- {fmt(cc.sgAbs)}</td>
          </tr>}
          <tr style={{fontWeight:"bold",background:"var(--bf5f5f5,#f5f5f5)"}}>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}>Subtotale</td><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}/><td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",textAlign:"right"}}>{fmt(cc.dopoSc)}</td>
          </tr>
          <tr style={{fontWeight:"bold",background:"var(--bf5f5f5,#f5f5f5)"}}>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)"}}>IVA</td>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",fontSize:11}}>{prev.aliqIva||tariff.iva}% Aliquota servizio NCC</td>
            <td style={{padding:"6px 8px",border:"1px solid var(--lbbbbbb,#bbbbbb)",textAlign:"right"}}>{fmt(cc.iva)}</td>
          </tr>
          <tr style={{fontWeight:"bold",fontSize:14,background:"var(--b111111,#111111)",color:"var(--tffffff,#ffffff)"}}>
            <td colSpan="2" style={{padding:"8px",border:"1px solid var(--l333333,#333333)"}}>TOTALE</td>
            <td style={{padding:"8px",border:"1px solid var(--l333333,#333333)",textAlign:"right"}}>{fmt(cc.tot)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{marginTop:18,fontSize:12,borderTop:"1px solid var(--lbbbbbb,#bbbbbb)",paddingTop:10,lineHeight:1.7}}>
        <div><strong>MODALITÀ DI PAGAMENTO ACCETTATE:</strong></div>
        <div style={{marginTop:6,whiteSpace:"pre-line"}}>{prev.metodiPagamento||""}</div>
        {noteFinali(prev)&&<div style={{marginTop:12,fontStyle:"italic",whiteSpace:"pre-line"}}>{noteFinali(prev)}</div>}
      </div>
      <div className="pv-keep" style={{marginTop:30,textAlign:"right",fontWeight:"bold",lineHeight:1.9}}>
        <div>{AZIENDA.nome}</div>
        <div>{AZIENDA.firmatario}</div>
        {tariff.firma&&<img src={tariff.firma} alt="" style={{display:"block",height:60,marginLeft:"auto",marginTop:8,marginBottom:0}}/>}
        <div style={{marginTop:tariff.firma?0:20,height:tariff.firma?0:50,borderBottom:tariff.firma?"none":"1px solid var(--l111111,#111111)",width:200,marginLeft:"auto"}}/>
      </div>
    </div>;
  }

  return <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:8}}>
      <h2 style={{...S.gld,margin:0}}>Preventivi</h2>
      <div style={{display:"flex",gap:8}}>
        <button style={{...S.bGr,fontSize:12,borderColor:showTariff?"var(--ld99a2b,#d99a2b)":"var(--l2e271e,#2e271e)",color:showTariff?"var(--td99a2b,#d99a2b)":"var(--ta39a8a,#a39a8a)"}} onClick={()=>setShowTariff(t=>!t)}>Tariffario</button>
        <button style={S.bG} onClick={nuovoPreventivo}><Ic n="pls" z={14}/>Nuovo preventivo</button>
      </div>
    </div>
    {msg&&<div style={{background:"var(--b3a1a14,#3a1a14)",color:"var(--te8826b,#e8826b)",borderRadius:6,padding:"8px 12px",marginBottom:12,fontSize:12}}>{msg}</div>}

    {showTariff&&<div style={{background:"var(--b262019,#262019)",border:"1px solid var(--ld99a2b,#d99a2b)",borderRadius:8,padding:14,marginBottom:14}}>
      <div style={{color:"var(--td99a2b,#d99a2b)",fontWeight:700,fontSize:12,marginBottom:10,textTransform:"uppercase"}}>Tariffario base — non visibile al cliente</div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        {[["Trasferimento (€)","prezzoTrasf"],["Ora disposizione (€)","prezzoOra"],["Pedaggio std (€)","pedaggioStd"],["IVA default (%)","iva"]].map(([l,k])=>(
          <div key={k} style={{flex:"1 1 150px"}}>
            <div style={S.lbl}>{l}</div>
            <input style={S.inp} type="number" step="0.01" value={tariff[k]} onChange={e=>setTariff(t=>({...t,[k]:parseFloat(e.target.value)||0}))}/>
          </div>
        ))}
      </div>
      <button style={{...S.bG,marginTop:10}} onClick={async()=>{await saveTariffario(tariff);setMsg("Tariffario salvato!");setTimeout(()=>setMsg(""),2000);}}>Salva tariffario</button>
    </div>}

    {preventivi.length===0&&<div style={{...S.card,textAlign:"center",color:"var(--t5a564e,#5a564e)",padding:40}}>Nessun preventivo. Creane uno!</div>}
    {[...preventivi].reverse().map(p=>{
      const c=calcolaPrev(p,tariff);
      return <div key={p.id} style={{...S.card,borderLeft:"4px solid var(--lf0cc7c,#f0cc7c)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
          <div>
            <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontWeight:700,fontSize:13}}>{p.id}</div>
            <div style={{color:"var(--te6e0d4,#e6e0d4)",fontWeight:600,fontSize:14}}>{p.clienteNome||"—"}</div>
            <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{p.data} · {p.veicolo||"—"}</div>
            {p.giornoServizio&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>Giorno servizio: {p.giornoServizio}</div>}
            <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{p.righe?.filter(r=>!r.nascosta).length||0} voci</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
            <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontSize:20,fontWeight:700}}>{fmt(c.tot)}</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",justifyContent:"flex-end"}}>
              <button onClick={()=>{setForm({...p});setUsaAnag(!!p.committenteId);setModal("edit");}} style={{...S.bGr,padding:"5px 12px",fontSize:12}}>Modifica</button>
              <button onClick={()=>creaServizioDaPrev(p,c,tariff,onCreaServizio)} style={{background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 53%,transparent)",borderRadius:6,color:"var(--t7fc99a,#7fc99a)",padding:"5px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>→ Servizio</button>
              <button onClick={()=>stampaPDF(p)} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid var(--lf0cc7c,#f0cc7c)",borderRadius:6,color:"var(--tf0cc7c,#f0cc7c)",padding:"5px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>PDF / Stampa</button>
              <button onClick={()=>inviaWA(p)} style={{background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l25d366,#25d366) 53%,transparent)",borderRadius:6,color:"var(--t25d366,#25d366)",padding:"5px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>WhatsApp</button>
              <button onClick={()=>setDelId(p.id)} style={{...S.bR,padding:"5px 8px"}}>🗑</button>
            </div>
          </div>
        </div>
      </div>;
    })}

    {delId&&<DelModal title="Eliminare questo preventivo?" onClose={()=>setDelId(null)} onConfirm={async()=>{await eliminaPrev(delId);setDelId(null);}}/>}

    {modal==="edit"&&<Modal title={"Preventivo "+form.id} onClose={()=>setModal(null)}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <F label="Data preventivo" w="50%"><input style={stData} type="date" value={form.data||""} onChange={set("data")}/></F>
        <F label="Validità (giorni)" w="50%"><input style={S.inp} type="number" value={form.validita||30} onChange={set("validita")}/></F>
      </div>
      <label style={{display:"flex",alignItems:"center",gap:8,color:"var(--te6e0d4,#e6e0d4)",fontSize:13,margin:"4px 0 10px",cursor:"pointer"}}><input type="checkbox" checked={usaAnag} onChange={e=>{setUsaAnag(e.target.checked);if(!e.target.checked)setForm(p=>({...p,committenteId:""}));}}/> Cliente gia' in anagrafica (prendi i dati da li)</label>
      {usaAnag&&<F label="Cliente in anagrafica"><select style={S.inp} value={form.committenteId||""} onChange={e=>scegliCliente(e.target.value)}><option value="">— scegli il cliente —</option>{[...clienti].sort((a,b)=>(a.nome||"").localeCompare(b.nome||"")).map(c=><option key={c.id} value={c.id}>{c.nome}{c.ragioneSociale&&c.ragioneSociale!==c.nome?" ("+c.ragioneSociale+")":""}</option>)}</select></F>}
      <F label="Nome Cliente / Spett.le"><input style={S.inp} value={form.clienteNome||""} onChange={set("clienteNome")} placeholder="Es. Rossi Mario o Azienda Srl"/></F>
      <div style={{display:"flex",gap:10}}>
        <F label="Email cliente" w="55%"><input style={S.inp} type="email" value={form.clienteEmail||""} onChange={set("clienteEmail")}/></F>
        <F label="WhatsApp cliente" w="45%"><input style={S.inp} value={form.telefonoCli||""} onChange={set("telefonoCli")} placeholder="+39..."/></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Rif. / Attenzione" w="50%"><input style={S.inp} value={form.clienteRef||""} onChange={set("clienteRef")}/></F>
        <F label="Veicolo" w="50%"><input style={S.inp} value={form.veicolo||""} onChange={set("veicolo")} placeholder="Mercedes-Benz Classe E"/></F>
      </div>
      <div style={{display:"flex",gap:10}}>
        <F label="Giorno del servizio" w="50%"><input style={stData} type="date" value={form.giornoServizio||""} onChange={set("giornoServizio")}/></F>
        <F label="Titolo servizio" w="50%"><input style={S.inp} value={form.titoloServizio||""} onChange={set("titoloServizio")} placeholder="Es. TRASFERIMENTO E DISPOSIZIONE"/></F>
      </div>

      <div style={{display:"flex",gap:10}}>
        <div style={{flex:1,position:"relative"}}>
        </div>
        <div style={{flex:1,position:"relative"}}>
        </div>
      </div>
      <div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",textTransform:"uppercase",letterSpacing:1,margin:"12px 0 8px",borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:12}}>Voci del preventivo</div>
      {(form.righe||[]).map((r)=>(
        <div key={r.id} style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,padding:10,marginBottom:8}}>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
            <div style={{flex:"2 1 180px"}}>
              <div style={S.lbl}>Descrizione</div>
              <input style={S.inp} value={r.descrizione} onChange={e=>updRiga(r.id,{descrizione:e.target.value})} placeholder="Descrizione servizio"/>
            </div>
            <div style={{flex:"1 1 60px"}}>
              <div style={S.lbl}>Q.tà</div>
              <input style={S.inp} type="number" step="0.5" min="0" defaultValue={r.qta} key={"qta-"+r.id} onBlur={e=>updRiga(r.id,{qta:parseFloat(e.target.value)||1})}/>
            </div>
            <div style={{flex:"1 1 80px"}}>
              <div style={S.lbl}>Prezzo unit.</div>
              <input style={S.inp} type="number" step="0.01" defaultValue={r.prezzoUnit} key={"pu-"+r.id+"-"+r.prezzoUnit} onBlur={e=>updRiga(r.id,{prezzoUnit:parseFloat(e.target.value)||0})}/>
            </div>
            <div style={{flex:"1 1 60px"}}>
              <div style={S.lbl}>Sconto %</div>
              <input style={S.inp} type="number" min="0" max="100" defaultValue={r.sconto||"0"} key={"sc-"+r.id} onBlur={e=>updRiga(r.id,{sconto:e.target.value})}/>
            </div>
            <div style={{flex:"1 1 70px",textAlign:"right"}}>
              <div style={S.lbl}>Importo</div>
              <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontWeight:700,padding:"7px 0",fontSize:14}}>
                {fmt((parseFloat(r.prezzoUnit)||0)*(parseFloat(r.qta)||1)*(1-(parseFloat(r.sconto)||0)/100))}
              </div>
            </div>
            <div style={{display:"flex",gap:6,alignItems:"center",paddingBottom:2}}>
              <label style={{display:"flex",alignItems:"center",gap:4,color:"var(--ta39a8a,#a39a8a)",fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>
                <input type="checkbox" checked={!!r.nascosta} onChange={e=>updRiga(r.id,{nascosta:e.target.checked})}/>
                nascosta
              </label>
              <button onClick={()=>delRiga(r.id)} style={{...S.bR,padding:"4px 6px",fontSize:12}}>✕</button>
            </div>
          </div>
          {r.tipo==="trasferimento"&&<div style={{display:"flex",gap:8,marginTop:8}}>
            <div style={{flex:"1 1 0",minWidth:0}}><div style={S.lbl}>Da</div><Indirizzo value={r.da||""} onChange={t=>updRiga(r.id,{da:t})} placeholder="Es. Malpensa T1"/></div>
            <div style={{flex:"1 1 0",minWidth:0}}><div style={S.lbl}>A</div><Indirizzo value={r.a||""} onChange={t=>updRiga(r.id,{a:t})} placeholder="Es. Milano Centrale"/></div>
          </div>}
          {r.tipo==="trasferimento"&&<div style={{display:"flex",gap:8,marginTop:8,alignItems:"flex-end"}}>
            <div style={{flex:"1 1 0",minWidth:0}}><div style={S.lbl}>Km</div><input style={S.inp} type="number" step="0.1" min="0" value={r.km||""} onChange={e=>updRigaKm(r.id,{km:e.target.value})} placeholder="Es. 52"/></div>
            <div style={{flex:"1 1 0",minWidth:0}}><div style={S.lbl}>€/km</div><input style={S.inp} type="number" step="0.01" min="0" value={r.prezzoKm||""} onChange={e=>updRigaKm(r.id,{prezzoKm:e.target.value})} placeholder="Es. 2.20"/></div>
            <button type="button" onClick={()=>apriPercorso(r)} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"0 12px",height:34,cursor:"pointer",fontSize:12,whiteSpace:"nowrap"}}>📍 Percorso</button>
          </div>}
        </div>
      ))}

      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14}}>
        {[["trasferimento","+ Trasferimento"],["disposizione","+ Disposizione"],["pedaggio","+ Pedaggio"],["custom","+ Personalizzata"]].map(([tipo,label])=>(
          <button key={tipo} onClick={()=>addRiga(tipo)} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"6px 12px",cursor:"pointer",fontSize:12}}>{label}</button>
        ))}
      </div>

      <div style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:8,padding:12,marginBottom:12}}>
        <div style={{display:"flex",gap:10,marginBottom:10,flexWrap:"wrap"}}>
          <div style={{flex:"1 1 120px"}}>
            <div style={S.lbl}>Sconto globale %</div>
            <input style={S.inp} type="number" min="0" max="100" value={form.scontoGlobale||"0"} onChange={set("scontoGlobale")}/>
          </div>
          <div style={{flex:"1 1 100px"}}>
            <div style={S.lbl}>IVA %</div>
            <input style={S.inp} type="number" value={form.aliqIva||String(tariff.iva)} onChange={set("aliqIva")}/>
          </div>
        </div>
        <div style={{borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:8}}>
          <div style={{display:"flex",justifyContent:"space-between",color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:3}}><span>Subtotale</span><span>{fmt(calc.sub)}</span></div>
          {(parseFloat(form.scontoGlobale)||0)>0&&<div style={{display:"flex",justifyContent:"space-between",color:"var(--te8826b,#e8826b)",fontSize:12,marginBottom:3}}><span>Sconto {form.scontoGlobale}%</span><span>- {fmt(calc.sgAbs)}</span></div>}
          <div style={{display:"flex",justifyContent:"space-between",color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:3}}><span>IVA {form.aliqIva||tariff.iva}%</span><span>{fmt(calc.iva)}</span></div>
          <div style={{display:"flex",justifyContent:"space-between",color:"var(--t7fc99a,#7fc99a)",fontSize:16,fontWeight:700,fontFamily:"Georgia,serif",borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:6,marginTop:4}}><span>TOTALE</span><span>{fmt(calc.tot)}</span></div>
        </div>
      </div>

      <F label="Modalità di pagamento"><textarea style={{...S.inp,minHeight:55,resize:"vertical"}} value={form.metodiPagamento||""} onChange={set("metodiPagamento")}/></F>
      <div style={S.lbl}>Messaggi sul preventivo (visibili al cliente)</div>
      {[["vitto","Spese di vitto e alloggio a carico del cliente"],["conferma","Richiesta di conferma del preventivo"],["saluti","Cordiali saluti"]].map(([k,l])=>(<label key={k} style={{display:"flex",alignItems:"center",gap:8,color:"var(--te6e0d4,#e6e0d4)",fontSize:13,margin:"4px 0",cursor:"pointer"}}><input type="checkbox" checked={!!(form.msgStd||{})[k]} onChange={e=>setForm(p=>({...p,msgStd:{...(p.msgStd||{}),[k]:e.target.checked}}))}/>{l}</label>))}
      <F label="Messaggio personalizzato (scrivilo tu)"><textarea style={{...S.inp,minHeight:65,resize:"vertical"}} value={form.note||""} onChange={set("note")} placeholder="Testo solo per questo preventivo"/></F>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,gap:8,flexWrap:"wrap"}}>
        <button style={{...S.bGr,fontSize:12}} onClick={()=>stampaPDF(form)}>Anteprima PDF</button>
        <div style={{display:"flex",gap:8}}>
          <button style={S.bGr} onClick={()=>setModal(null)}>Annulla</button>
          <button style={S.bG} onClick={salva}>Salva</button>
        </div>
      </div>
    </Modal>}
  </div>;
}



export default Preventivi;
