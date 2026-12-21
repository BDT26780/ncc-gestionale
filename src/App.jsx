import React,{useState,useEffect,useMemo,useRef}from"react";
import {SUPA_URL,SUPA_KEY,supa,loadAll,saveAll,deleteRecord,uid,fmt,fmtD,today,isExp,isNear,DCOL,dcol,ALIQ_MAP,ivaS,ivaImpon,prezzoLordo,S,Ic,Badge,Modal,DelModal,SwipeToDelete,PagModal,F,mkTracc,IMPOST} from "./shared.jsx";
import Driver from "./Driver.jsx";
import Clienti from "./Clienti.jsx";
import Preventivi from "./Preventivi.jsx";
import Spese from "./Spese.jsx";
import Servizi from "./Servizi.jsx";
import Calendario from "./Calendario.jsx";
import Banca from "./Banca.jsx";
import Commissioni from "./Commissioni.jsx";
import Impostazioni from "./Impostazioni.jsx";
import Collaboratori from "./Collaboratori.jsx";
import Grafici from "./Grafici.jsx";
import Documenti from "./Documenti.jsx";
import logoBDT from "./bdt-logo.png";
// ── IVA TRIMESTRALE ───────────────────────────────────────────────────────────
const TRIM=[
  {label:"1° Trim.",months:[1,2,3],scad:"16 Maggio"},
  {label:"2° Trim.",months:[4,5,6],scad:"16 Agosto"},
  {label:"3° Trim.",months:[7,8,9],scad:"16 Novembre"},
  {label:"4° Trim.",months:[10,11,12],scad:"16 Feb."},
];

// ── IRPEF 2024 ────────────────────────────────────────────────────────────────
const calcIRPEF=base=>{
  const sc=[{f:28000,a:.23},{f:50000,a:.35},{f:Infinity,a:.43}];
  let tax=0,prev=0;
  for(const s of sc){if(base<=prev)break;tax+=(Math.min(base,s.f)-prev)*s.a;prev=s.f;}
  const det=base<=15000?1265:base<=55000?Math.max(0,1265*(55000-base)/40000):0;
  return Math.max(0,tax-det);
};

// ── HOME ──────────────────────────────────────────────────────────────────────
function FatturatoMensile({servizi,anno,setVista,tracc}){
  const [apertoMese,setApertoMese]=useState(null);
  const dati=useMemo(()=>{
    const filtrati=anno&&anno!=="tutti"?servizi.filter(s=>(s.data||"").slice(0,4)===anno):servizi;
    const mesiMap={};
    filtrati.forEach(s=>{
      if(!s.data)return;
      const m=s.data.slice(0,7);
      if(!mesiMap[m])mesiMap[m]={mese:m,totale:0,nonIncassato:0,tracciato:0,nonTracciato:0,mance:0,nonPagati:[]};
      const importo=prezzoLordo(s);
      mesiMap[m].totale+=importo;
      if(!s.dataPagamento){mesiMap[m].nonIncassato+=importo;mesiMap[m].nonPagati.push(s);}
      else if(tracc(s.metodoPagamento,s.dataPagamento)){mesiMap[m].tracciato+=importo;}
      else{mesiMap[m].nonTracciato+=importo;}
      const mc=parseFloat(s.mancia)||0;if(mc>0){mesiMap[m].totale+=mc;mesiMap[m].mance+=mc;if(tracc(s.metodoMancia,s.dataPagamento||s.data))mesiMap[m].tracciato+=mc;else mesiMap[m].nonTracciato+=mc;}
    });
    return Object.values(mesiMap).sort((a,b)=>b.mese.localeCompare(a.mese));
  },[servizi,anno,tracc]);

  return <div>
    <button onClick={()=>setVista("dashboard")} style={{...S.bGr,marginBottom:12}}>← Torna a Dashboard</button>
    <h2 style={{...S.gld,marginTop:0}}>Fatturato diviso per mesi {anno!=="tutti"&&<span style={{fontSize:14,color:"var(--tf0cc7c,#f0cc7c)"}}>— {anno}</span>}</h2>
    {dati.length===0&&<div style={{color:"var(--t5a564e,#5a564e)",textAlign:"center",padding:40}}>Nessun servizio</div>}
    {dati.map(m=>{
      const nomeM=new Date(m.mese+"-15").toLocaleDateString("it-IT",{month:"long",year:"numeric"});
      const aperto=apertoMese===m.mese;
      return <div key={m.mese} style={{...S.card,marginBottom:12}}>
        <div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>{nomeM}</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10}}>
          <div><div style={{fontSize:11,color:"var(--ta39a8a,#a39a8a)",marginBottom:3}}>Totale mese</div><div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:18,fontFamily:"Georgia,serif",fontWeight:700}}>{fmt(m.totale)}</div></div>
          <div onClick={()=>m.nonPagati.length&&setApertoMese(aperto?null:m.mese)} style={{cursor:m.nonPagati.length?"pointer":"default"}}><div style={{fontSize:11,color:"var(--ta39a8a,#a39a8a)",marginBottom:3}}>Non incassato {m.nonPagati.length>0&&(aperto?"▾":"▸")}</div><div style={{color:"var(--te8826b,#e8826b)",fontSize:18,fontFamily:"Georgia,serif",fontWeight:700}}>{fmt(m.nonIncassato)}</div></div>
          <div><div style={{fontSize:11,color:"var(--ta39a8a,#a39a8a)",marginBottom:3}}>Tracciato</div><div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:18,fontFamily:"Georgia,serif",fontWeight:700}}>{fmt(m.tracciato)}</div></div>
          <div><div style={{fontSize:11,color:"var(--ta39a8a,#a39a8a)",marginBottom:3}}>Non tracciato</div><div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:18,fontFamily:"Georgia,serif",fontWeight:700}}>{fmt(m.nonTracciato)}</div></div>
        </div>
        {m.mance>0&&<div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11,marginTop:8}}>di cui mance: {fmt(m.mance)}</div>}
        {aperto&&<div style={{marginTop:12,borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:10}}>
          {m.nonPagati.sort((a,b)=>a.data+a.ora>b.data+b.ora?1:-1).map(s=><div key={s.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid color-mix(in srgb,var(--l2e271e,#2e271e) 20%,transparent)",fontSize:13}}><span style={{color:"var(--ta39a8a,#a39a8a)"}}>{fmtD(s.data)} · {(s.pickup||"—")+" → "+(s.dropoff||"—")}</span><span style={{color:"var(--te8826b,#e8826b)",fontWeight:600}}>{fmt(prezzoLordo(s))}</span></div>)}
        </div>}
      </div>;
    })}
  </div>;
}

function Home({servizi,spese,anno,tutteSpese,tracc}){
  const [vista,setVista]=useState("dashboard");
  const [showSpeseDett,setShowSpeseDett]=useState(false);
  const [ivaRiportata,setIvaRiportata]=useState(0);
  useEffect(()=>{if(anno&&anno!=="tutti"){supa.from("tariffario").select("iva_credito_riportato").eq("id","default").single().then(({data})=>{const r=data?.iva_credito_riportato||{};const annoPrev=String(parseInt(anno)-1);setIvaRiportata(parseFloat(r[annoPrev])||0);});}},[anno]);
  const salvaRiportoAnno=async()=>{const {data}=await supa.from("tariffario").select("iva_credito_riportato").eq("id","default").single();const r=data?.iva_credito_riportato||{};const giaSalvato=parseFloat(r[anno]);const residuo=!isNaN(giaSalvato)?giaSalvato:(st.trim[3]?.nuovoCred||0);r[anno]=residuo;await supa.from("tariffario").update({iva_credito_riportato:r}).eq("id","default");alert("Riporto IVA "+anno+" → "+String(parseInt(anno)+1)+": euro"+residuo.toFixed(2));};
  const [redditoTaxi,setRedditoTaxi]=useState(0);
  useEffect(()=>{supa.from("tariffario").select("reddito_taxi_2025").eq("id","default").single().then(({data})=>{if(data?.reddito_taxi_2025)setRedditoTaxi(parseFloat(data.reddito_taxi_2025)||0);});},[]);
  const mnImp=s=>parseFloat(s.mancia)||0;
  const mn=(servizi||[]).filter(s=>mnImp(s)>0);
  const manciaTr=mn.filter(s=>tracc(s.metodoMancia,s.dataPagamento||s.data)).reduce((a,s)=>a+mnImp(s),0);
  const manciaTot=mn.reduce((a,s)=>a+mnImp(s),0);
  const manciaNonTr=manciaTot-manciaTr;
  const st=useMemo(()=>{
    const pag=servizi.filter(s=>s.dataPagamento);
    const tot=pag.reduce((a,s)=>a+prezzoLordo(s),0)+manciaTot;
    const totCommissioni=servizi.reduce((a,s)=>a+(parseFloat(s.commissione)||0),0);
    const xm={contanti:0,bonifico:0,carta:0,mypos:0,paypal:0};
    pag.forEach(s=>{if(s.metodoPagamento)xm[s.metodoPagamento]=(xm[s.metodoPagamento]||0)+prezzoLordo(s)});
    mn.forEach(s=>{const k=s.metodoMancia||"contanti";xm[k]=(xm[k]||0)+mnImp(s);});
    const taxiExtra=anno==="2025"?redditoTaxi:0;
    const dichNCC=pag.filter(s=>tracc(s.metodoPagamento,s.dataPagamento)).reduce((a,s)=>a+prezzoLordo(s),0)+manciaTr;
    const dich=dichNCC+taxiExtra;
    const iva=pag.filter(s=>tracc(s.metodoPagamento,s.dataPagamento)).reduce((a,s)=>a+ivaS(s),0)+(manciaTr-manciaTr/1.1);
    const dichNetto=dichNCC-iva+taxiExtra;
    const ts=spese||[];
    const totSp=ts.filter(s=>s.tipo!=="inps_anno_prec"&&s.tipo!=="detrazioni_19"&&s.tipo!=="perdita_anno_prec").reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const commB=ts.filter(s=>s.tipo==="comm_bon").reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const inpsPre=ts.filter(s=>s.tipo==="inps_anno_prec").reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const perditaPre=ts.filter(s=>s.tipo==="perdita_anno_prec").reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const impDet=ts.filter(s=>s.tipo==="detrazioni_19").reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const det19=impDet*0.19;
    const baseOrd=Math.max(0,dichNetto-totSp-inpsPre-perditaPre);
    const irpef=calcIRPEF(baseOrd);
    const irpefN=Math.max(0,irpef-det19);
    const inps=Math.min(baseOrd,113520)*0.2672;
    const baseForf=dich*0.67;
    const detIRPEF=[
      {label:"fino a 28.000 (23%)",base:Math.min(Math.max(0,baseOrd),28000),a:.23},
      {label:"28.001-50.000 (35%)",base:Math.min(Math.max(0,baseOrd-28000),22000),a:.35},
      {label:"oltre 50.000 (43%)",base:Math.max(0,baseOrd-50000),a:.43},
    ].filter(s=>s.base>0);
    const allSp=spese||[];
    const ivaCred=allSp.reduce((a,s)=>{const m=s.descrizione?.match(/\[IVA:([\d.]+)\]/);if(m)return a+parseFloat(m[1]);if(s.isQuota)return a;const imp=parseFloat(s.importo)||0;const al=ALIQ_MAP[s.aliqIva]||0;return a+imp*(al/(1+al))},0);
    const ivaNet=iva-ivaCred;
    // IVA cumulativa: il credito non usato si riporta al trimestre successivo
    const trim=(()=>{
      let riporto=ivaRiportata;
      return TRIM.map(t=>{
        const mOk=d=>t.months.includes(parseInt(d?.slice(5,7)));
        const deb=pag.filter(s=>tracc(s.metodoPagamento,s.dataPagamento)&&mOk(s.dataPagamento)).reduce((a,s)=>a+ivaS(s),0)+mn.filter(s=>tracc(s.metodoMancia,s.dataPagamento||s.data)&&mOk(s.data)).reduce((a,s)=>a+mnImp(s)-mnImp(s)/1.1,0);
        const cred=allSp.filter(s=>mOk(s.data)).reduce((a,s)=>{const m=s.descrizione?.match(/\[IVA:([\d.]+)\]/);if(m)return a+parseFloat(m[1]);if(s.isQuota)return a;const imp=parseFloat(s.importo)||0;const al=ALIQ_MAP[s.aliqIva]||0;return a+imp*(al/(1+al))},0);
        const saldo=deb-(cred+riporto);
        const daVersare=Math.max(0,saldo);
        const nuovoCred=Math.max(0,-saldo);
        const rip=riporto;
        riporto=nuovoCred;
        return{...t,iva:deb,cred,riportoPre:rip,daVersare,nuovoCred};
      });
    })();
    const annoC=new Date().getFullYear();
    const ammort=Object.values(
      allSp.filter(s=>s.isQuota&&["acquisto_auto","beni_durevoli"].includes(s.tipo))
        .reduce((map,s)=>{
          const k=(s.descrizione||"").replace(/ quota \d+\/\d+.*/,"").replace(/ \[IVA.*/,"").trim()||s.id;
          if(!map[k])map[k]={desc:k,tipo:s.tipo,quote:[],totale:0};
          map[k].quote.push({anno:parseInt(s.data?.slice(0,4)),imp:parseFloat(s.importo)||0,n:s.quotaNum,tot:s.quotaTot});
          map[k].totale+=(parseFloat(s.importo)||0);
          return map;
        },{})
    ).map(b=>{
      const ded=b.quote.filter(q=>q.anno<=annoC).reduce((a,q)=>a+q.imp,0);
      return{...b,ded,res:b.totale-ded,future:b.quote.filter(q=>q.anno>annoC).sort((a,z)=>a.anno-z.anno)};
    }).filter(b=>b.totale>0);
    return{tot,xm,dich,dichNetto,iva,ivaCred,ivaNet,totSp,commB,inpsPre,perditaPre,det19,impDet,baseOrd,irpef,irpefN,inps,tassaOrd:irpefN+inps,baseForf,tassaForf:baseForf*0.15,detIRPEF,trim,ammort,annoC,totCommissioni,dichNCC};
  },[servizi,spese,tutteSpese,tracc,anno,redditoTaxi,ivaRiportata]);

  const Row=({l,v,s})=><div style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid var(--l2a231c,#2a231c)"}}>
    <span style={{color:s?"var(--ta39a8a,#a39a8a)":"var(--te6e0d4,#e6e0d4)",fontSize:s?11:13}}>{l}</span>
    <span style={{color:s?"var(--ta39a8a,#a39a8a)":"var(--tf0cc7c,#f0cc7c)",fontWeight:600,fontFamily:"Georgia,serif"}}>{v}</span>
  </div>;
  const Card=({title,col,children})=><div style={{background:"var(--b262019,#262019)",border:`1px solid ${col||"var(--l2e271e,#2e271e)"}`,borderRadius:10,padding:14,marginBottom:12}}>
    <div style={{fontSize:11,color:col||"var(--ta39a8a,#a39a8a)",textTransform:"uppercase",letterSpacing:1.5,marginBottom:10}}>{title}</div>
    {children}
  </div>;
  const Big=({val,col})=><div style={{color:col||"var(--tf0cc7c,#f0cc7c)",fontSize:24,fontFamily:"Georgia,serif",fontWeight:700,marginBottom:8}}>{fmt(val)}</div>;

  return <div>{vista==="dashboard"?<>
    <h2 style={{...S.gld,marginTop:0}}>Dashboard {anno!=="tutti"&&<span style={{fontSize:14,color:"var(--tf0cc7c,#f0cc7c)"}}>— {anno}</span>}</h2>
    <div style={{display:"flex",gap:8,marginBottom:16}}><button onClick={()=>setVista("dashboard")} style={vista==="dashboard"?S.bG:S.bGr}>Dashboard</button><button onClick={()=>setVista("fatturato")} style={vista==="fatturato"?S.bG:S.bGr}>Fatturato</button></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:12}}>
      <Card title="Entrate totali" col="#f0cc7c">
        <Big val={st.totCommissioni>0?st.tot-st.totCommissioni:st.tot}/>
        {Object.entries(st.xm).map(([k,v])=><Row key={k} l={k} v={fmt(v)} s/>)}
        {st.totCommissioni>0&&<><Row l="Totale lordo" v={fmt(st.tot)} s/><Row l="— Commissioni" v={"- "+fmt(st.totCommissioni)} s/></>}
      </Card>
      {anno==="2025"&&<Card title="Reddito Taxi 2025 (esente IVA)" col="#f59e0b">
        <div style={{fontSize:11,color:"var(--te6e0d4,#e6e0d4)",marginBottom:8}}>Reddito da attività taxi precedente all'NCC — esente IVA, sommato al reddito NCC per IRPEF</div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}><input type="number" id="taxi-input" style={{background:"var(--b262019,#262019)",border:"1px solid color-mix(in srgb,var(--lf59e0b,#f59e0b) 40%,transparent)",borderRadius:6,padding:"6px 10px",color:"var(--tf0cc7c,#f0cc7c)",fontSize:15,fontFamily:"Georgia,serif",flex:1}} defaultValue={redditoTaxi||""} placeholder="0"/><button onClick={()=>{const v=parseFloat(document.getElementById("taxi-input").value)||0;setRedditoTaxi(v);supa.from("tariffario").update({reddito_taxi_2025:v}).eq("id","default").then(({error})=>{if(error)console.error("Errore salvataggio reddito taxi:",error);});}} style={{background:"var(--bf59e0b,#f59e0b)",color:"var(--t000000,#000000)",border:"none",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontWeight:700,fontSize:12}}>Salva</button></div>
        <div style={{fontSize:11,color:"var(--tf59e0b,#f59e0b)"}}>Totale incluso nel reddito: € {fmt(redditoTaxi)}</div>
      </Card>}
      <Card title="Reddito totale 2025" col="#f0cc7c">
        <Big val={st.dich} col="#f0cc7c"/>
        <Row l="NCC (metodi tracciati)" v={fmt(st.dichNCC)}/>
        {redditoTaxi>0&&anno==="2025"&&<Row l="Taxi (esente IVA)" v={fmt(redditoTaxi)}/>}
        <Row l="Imponibile netto NCC" v={fmt((st.dichNCC||(st.dich-redditoTaxi))-st.iva)}/>
        <Row l="IVA 10% a debito (solo NCC)" v={fmt(st.iva)}/>
      </Card>
      <Card title="Regime Forfettario ATECO 49.33.20" col="#b08a45">
        <Row l="Ricavi dichiarati (metodi tracciati)" v={fmt(st.dich)}/>
        <Row l="× 67% = Reddito imponibile" v={fmt(st.baseForf)} s/>
        <div style={{background:"color-mix(in srgb,var(--bb08a45,#b08a45) 13%,transparent)",border:"1px solid color-mix(in srgb,var(--lb08a45,#b08a45) 40%,transparent)",borderRadius:6,padding:"8px 10px",margin:"8px 0"}}>
          <div style={{color:"var(--tb08a45,#b08a45)",fontWeight:700,fontSize:13}}>Imposta sostitutiva 15%</div>
          <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontSize:22,fontWeight:700}}>{fmt(st.tassaForf)}</div>
          <div style={{fontSize:10,color:"var(--t8c877c,#8c877c)",marginTop:2}}>5% per i primi 5 anni</div>
        </div>
      </Card>
      <Card title="Regime Ordinario — IRPEF 2024" col="#f97316">
        <Row l="Dichiarato (metodi tracciati)" v={fmt(st.dich)}/>
        <Row l="IVA scorporata" v={fmt(st.iva)} s/>
        <Row l="Totale netto fiscale" v={fmt(st.dichNetto)}/>
        <Row l="Spese deducibili" v={fmt(st.totSp)} s/>
        {st.inpsPre>0&&<Row l="INPS anno prec. (dedotta)" v={fmt(st.inpsPre)} s/>}
        {st.perditaPre>0&&<Row l="Perdita anno prec. (dedotta)" v={fmt(st.perditaPre)} s/>}
        <Row l="Reddito imponibile" v={fmt(st.baseOrd)}/>
        <div style={{background:"color-mix(in srgb,var(--bf97316,#f97316) 13%,transparent)",border:"1px solid color-mix(in srgb,var(--lf97316,#f97316) 27%,transparent)",borderRadius:6,padding:"8px 10px",margin:"8px 0"}}>
          <div style={{color:"var(--tf97316,#f97316)",fontSize:11,fontWeight:700,marginBottom:4}}>Scaglioni IRPEF 2024</div>
          {st.detIRPEF.map((s,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"var(--te6e0d4,#e6e0d4)",marginBottom:2}}>
            <span>{s.label}</span><span style={{color:"var(--tf0cc7c,#f0cc7c)",fontWeight:600}}>{fmt(s.base*s.a)}</span>
          </div>)}
          <div style={{borderTop:"1px solid color-mix(in srgb,var(--lf97316,#f97316) 27%,transparent)",marginTop:4,paddingTop:4,display:"flex",justifyContent:"space-between",fontSize:12,fontWeight:700}}>
            <span style={{color:"var(--tf97316,#f97316)"}}>IRPEF lorda</span><span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif"}}>{fmt(st.irpef)}</span>
          </div>
        </div>
        {st.det19>0&&<div style={{background:"color-mix(in srgb,var(--bb08a45,#b08a45) 13%,transparent)",border:"1px solid color-mix(in srgb,var(--lb08a45,#b08a45) 27%,transparent)",borderRadius:6,padding:"8px 10px",marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12}}>
            <span style={{color:"var(--tb08a45,#b08a45)"}}>Detrazioni 19% (su {fmt(st.impDet)})</span>
            <span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontWeight:700}}>- {fmt(st.det19)}</span>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:13,fontWeight:700,marginTop:4}}>
            <span style={{color:"var(--tb08a45,#b08a45)"}}>IRPEF netta</span><span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif"}}>{fmt(st.irpefN)}</span>
          </div>
        </div>}
        <Row l="INPS gest. separata (26,72%)" v={fmt(st.inps)}/>
        <div style={{background:"color-mix(in srgb,var(--bf97316,#f97316) 20%,transparent)",border:"1px solid var(--lf97316,#f97316)",borderRadius:6,padding:"8px 10px",marginTop:8}}>
          <div style={{color:"var(--tf97316,#f97316)",fontWeight:700}}>Totale IRPEF netta + INPS</div>
          <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontSize:22,fontWeight:700}}>{fmt(st.tassaOrd)}</div>
        </div>
        <div style={{fontSize:10,color:"var(--t8c877c,#8c877c)",marginTop:6}}>* Verificare con commercialista.</div>
      </Card>
      <Card title="Mance" col="#f0cc7c">
        <Big val={manciaTot}/>
        <Row l="Tracciate" v={fmt(manciaTr)}/>
        <Row l="Non tracciate" v={fmt(manciaNonTr)}/>
      </Card>
      <Card title="Spese totali (deducibili)" col="#e8826b">
        <Big val={st.totSp} col="#e8826b"/>
        <button onClick={()=>setShowSpeseDett(p=>!p)} style={{...S.bGr,fontSize:11,padding:"5px 10px"}}>{showSpeseDett?"Nascondi dettaglio":"Mostra dettaglio"}</button>
        {showSpeseDett&&<div style={{marginTop:10,maxHeight:300,overflowY:"auto"}}>
          {spese.filter(s=>s.tipo!=="inps_anno_prec"&&s.tipo!=="detrazioni_19"&&s.tipo!=="perdita_anno_prec").map(s=>(
            <div key={s.id} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid var(--l2a231c,#2a231c)",fontSize:11}}>
              <span style={{color:"var(--te6e0d4,#e6e0d4)"}}>{s.descrizione||s.tipo}<br/><span style={{color:"var(--t8c877c,#8c877c)"}}>{fmtD(s.data)} · {s.tipo}</span></span>
              <span style={{color:"var(--te8826b,#e8826b)",fontWeight:700}}>{fmt(s.importo)}</span>
            </div>
          ))}
          {spese.filter(s=>s.tipo!=="inps_anno_prec"&&s.tipo!=="detrazioni_19"&&s.tipo!=="perdita_anno_prec").length===0&&<div style={{color:"var(--t8c877c,#8c877c)",fontSize:11,padding:"6px 0"}}>Nessuna spesa in questo periodo</div>}
        </div>}
      </Card>
      {st.totCommissioni>0&&<Card title="Commissioni" col="#e8826b">
        <Big val={st.totCommissioni} col="#e8826b"/>
      </Card>}
    </div>

    {/* IVA COMPENSAZIONE */}
    <div style={{marginTop:16}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
        <h3 style={{...S.gld,margin:0,fontSize:15}}>IVA — Compensazione {anno!=="tutti"?anno:""}</h3>
        {anno!=="tutti"&&<div style={{display:"flex",gap:6}}>
          <button onClick={salvaRiportoAnno} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:5,color:"var(--tf0cc7c,#f0cc7c)",padding:"5px 12px",cursor:"pointer",fontSize:11}}>📋 Riporta IVA anno succ.</button>
          <button onClick={async()=>{const credito=st.trim[3]?.nuovoCred||0;if(credito<=0){alert("Nessun credito IVA residuo da compensare");return;}const usato=parseFloat(prompt("Quanto IVA hai usato in compensazione F24? (Credito disponibile: "+credito.toFixed(2)+"€)",""));if(isNaN(usato)||usato<=0)return;const residuo=Math.max(0,credito-usato);const {data}=await supa.from("tariffario").select("iva_credito_riportato").eq("id","default").single();const r=data?.iva_credito_riportato||{};r[anno]=residuo;await supa.from("tariffario").update({iva_credito_riportato:r}).eq("id","default");alert("Usati "+usato.toFixed(2)+"€ in F24. Residuo riportato: "+residuo.toFixed(2)+"€");}} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid var(--le8826b,#e8826b)",borderRadius:5,color:"var(--te8826b,#e8826b)",padding:"5px 12px",cursor:"pointer",fontSize:11}}>✓ Usata in compensazione F24</button>
        </div>}
      </div>
      {ivaRiportata>0&&<div style={{background:"var(--b1a2a1e,#1a2a1e)",border:"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 27%,transparent)",borderRadius:6,padding:"6px 12px",marginBottom:8,fontSize:11,color:"var(--t7fc99a,#7fc99a)"}}>↩ Credito IVA riportato dall'anno precedente: {fmt(ivaRiportata)}</div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:10,marginBottom:12}}>
        {[
          {label:"IVA a Debito",val:st.iva,col:"#e8826b",sub:"Servizi con metodi tracciati"},
          {label:"IVA a Credito",val:st.ivaCred,col:"#7fc99a",sub:"Dalle spese con IVA"},
          {label:st.ivaNet>0?"Netto annuale da versare":"Netto annuale a credito",val:Math.abs(st.ivaNet),col:st.ivaNet>0?"#ffcf4d":"#7fc99a",sub:st.ivaNet<=0?"Compensazione totale — versamento €0":"Debito totale - Credito totale"},
        ].map((x,i)=><div key={i} style={{background:"var(--b262019,#262019)",border:`1px solid ${x.col}`,borderRadius:8,padding:"10px 13px"}}>
          <div style={{fontSize:10,color:x.col,textTransform:"uppercase",marginBottom:3}}>{x.label}</div>
          <div style={{color:x.col,fontSize:20,fontFamily:"Georgia,serif",fontWeight:700}}>{fmt(x.val)}</div>
          <div style={{fontSize:10,color:"var(--t8c877c,#8c877c)",marginTop:2}}>{x.sub}</div>
        </div>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:10}}>
        {st.trim.map((t,i)=>{
          const mese=new Date().getMonth()+1;
          const cur=mese<=3?0:mese<=6?1:mese<=9?2:3;
          const past=i<cur,isCur=i===cur;
          const bc=t.daVersare>0?(past?"#d9634b":isCur?"#f59e0b":"#34d399"):"#5fae7e";
          return <div key={i} style={{background:"var(--b262019,#262019)",border:`1px solid ${bc}`,borderRadius:10,padding:12,position:"relative"}}>
            {isCur&&<div style={{position:"absolute",top:0,right:0,background:"var(--bf59e0b,#f59e0b)",color:"var(--t0e0b08,#0e0b08)",fontSize:9,fontWeight:700,padding:"2px 6px",borderBottomLeftRadius:6}}>IN CORSO</div>}
            {past&&t.daVersare>0&&<div style={{position:"absolute",top:0,right:0,background:"var(--bd9634b,#d9634b)",color:"white",fontSize:9,fontWeight:700,padding:"2px 6px",borderBottomLeftRadius:6}}>SCADUTO</div>}
            <div style={{fontSize:11,color:"var(--ta39a8a,#a39a8a)",marginBottom:5}}>{t.label}</div>
            <div style={{fontSize:11,color:"var(--te8826b,#e8826b)"}}>Debito: {fmt(t.iva)}</div>
            <div style={{fontSize:11,color:"var(--t7fc99a,#7fc99a)"}}>Credito: {fmt(t.cred)}</div>
            {t.riportoPre>0&&<div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)"}}>Riporto prec.: {fmt(t.riportoPre)}</div>}
            <div style={{borderTop:"1px solid var(--l2e271e,#2e271e)",marginTop:6,paddingTop:5}}>
              {t.daVersare>0
                ?<div style={{color:isCur?"var(--tffcf4d,#ffcf4d)":"var(--tf0cc7c,#f0cc7c)",fontSize:16,fontFamily:"Georgia,serif",fontWeight:700}}>Da versare: {fmt(t.daVersare)}</div>
                :<div>
                  <div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:12,fontWeight:700}}>Compensato ✓</div>
                  {t.nuovoCred>0&&<div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:11}}>Credito riportato: {fmt(t.nuovoCred)}</div>}
                </div>
              }
            </div>
            <div style={{fontSize:10,color:"var(--t5a564e,#5a564e)",marginTop:3}}>Scad: {t.scad}</div>
          </div>;
        })}
      </div>
    </div>

    {/* AMMORTAMENTI */}
    {st.ammort.length>0&&<div style={{marginTop:16}}>
      <h3 style={{...S.gld,margin:"0 0 12px",fontSize:15}}>Ammortamenti in corso</h3>
      {st.ammort.map((b,i)=>{
        const pct=b.totale>0?(b.ded/b.totale*100).toFixed(0):0;
        return <div key={i} style={{...S.card,marginBottom:10}}>
          <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8,marginBottom:8}}>
            <div>
              <div style={{color:"var(--te6e0d4,#e6e0d4)",fontWeight:600}}>{b.desc}</div>
              <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11}}>{b.tipo==="acquisto_auto"?"Auto":"Bene Durevole"} · {b.quote.length} quote</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{color:"var(--te8826b,#e8826b)",fontSize:11}}>Totale: {fmt(b.totale)}</div>
              <div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11}}>Dedotto: {fmt(b.ded)}</div>
              <div style={{color:b.res>0?"var(--tffcf4d,#ffcf4d)":"var(--t7fc99a,#7fc99a)",fontWeight:700,fontFamily:"Georgia,serif"}}>{b.res>0?"Residuo: "+fmt(b.res):"Completato ✓"}</div>
            </div>
          </div>
          <div style={{background:"var(--b0e0b08,#0e0b08)",borderRadius:20,height:6,marginBottom:6,overflow:"hidden"}}>
            <div style={{background:"var(--b7fc99a,#7fc99a)",height:"100%",width:pct+"%",borderRadius:20}}/>
          </div>
          <div style={{fontSize:10,color:"var(--t8c877c,#8c877c)",marginBottom:b.future.length?6:0}}>{pct}% ammortizzato</div>
          {b.future.length>0&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {b.future.map((q,j)=><div key={j} style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,padding:"3px 9px",fontSize:11}}>
              <span style={{color:"var(--ta39a8a,#a39a8a)"}}>{q.anno}: </span><span style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontWeight:600}}>{fmt(q.imp)}</span>
            </div>)}
          </div>}
        </div>;
      })}
    </div>}
  </>:<FatturatoMensile servizi={servizi} anno={anno} setVista={setVista} tracc={tracc}/>}</div>;
}

// ── FATTURAZIONE ──────────────────────────────────────────────────────────────
// ── DA PAGARE ─────────────────────────────────────────────────────────────────
function DaPagare({servizi,clienti,driver,setServizi,onApriServizio}){
  const apriDa=id=>e=>{if(e.target.closest&&e.target.closest("button,input,select,textarea,a,label"))return;if(onApriServizio)onApriServizio(id);};
  const [filtroC,setFiltroC]=useState("");
  const [pagId,setPagId]=useState(null);
  const [pagAperti,setPagAperti]=useState({});
  const upd=(id,patch)=>{setServizi(p=>p.map(s=>s.id===id?{...s,...patch}:s));supa.from("servizi").update(Object.fromEntries(Object.entries(patch).map(([k,v])=>[{dataPagamento:"data_pagamento",metodoPagamento:"metodo_pagamento",dataFattura:"data_fattura",statoFattura:"stato_fattura",inFattura:"in_fattura",commissione:"commissione",metodoCommissione:"metodo_commissione",commissionePagataIl:"commissione_pagata_il",affido:"affido",commRic:"comm_ricevere",commRicIl:"comm_ricevuta_il",metodoCommRic:"metodo_comm_ricevuta",collabPagatoIl:"collab_pagato_il",metodoCollabPagato:"metodo_collab_pagato",gruppoFattura:"gruppo_fattura",noShow:"no_show"}[k]||k,v]))).eq("id",id).then(({error})=>{if(error)console.error("Errore salvataggio servizio:",error);});};
  const toggleFattura=async(s)=>{
    if(s.inFattura){setServizi(p=>p.map(x=>x.id===s.id?{...x,inFattura:false,gruppoFattura:null}:x));await supa.from("servizi").update({in_fattura:false,gruppo_fattura:null}).eq("id",s.id);return;}
    const aperti=servizi.filter(x=>x.inFattura&&x.committenteId===s.committenteId&&x.statoFattura!=="emessa"&&x.gruppoFattura);
    const gid=aperti.length?aperti[0].gruppoFattura:"G"+Date.now();
    setServizi(p=>p.map(x=>x.id===s.id?{...x,inFattura:true,gruppoFattura:gid}:x));
    await supa.from("servizi").update({in_fattura:true,gruppo_fattura:gid}).eq("id",s.id);
  };
  const updBulk=async(ids,dt)=>{setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,statoFattura:"emessa",dataFattura:dt}:s));await Promise.all(ids.map(id=>supa.from("servizi").update({stato_fattura:"emessa",data_fattura:dt}).eq("id",id)));};
  const [pagBulkModal,setPagBulkModal]=useState(null);
  const [fattModal,setFattModal]=useState(null);
  const updPagaBulk=async(ids,met,dt)=>{const d=dt||today();setServizi(p=>p.map(s=>ids.includes(s.id)?{...s,dataPagamento:d,metodoPagamento:met}:s));await Promise.all(ids.map(id=>supa.from("servizi").update({data_pagamento:d,metodo_pagamento:met}).eq("id",id)));};
  const cycleFattura=async(s)=>{const sf=s.statoFattura||"mancante";if(sf==="mancante"){const patch={statoFattura:"preparata"};setServizi(p=>p.map(x=>x.id===s.id?{...x,...patch}:x));await supa.from("servizi").update({stato_fattura:patch.statoFattura}).eq("id",s.id);}else if(sf==="preparata"){const patch={statoFattura:"emessa",dataFattura:today()};setServizi(p=>p.map(x=>x.id===s.id?{...x,...patch}:x));await supa.from("servizi").update({stato_fattura:patch.statoFattura,data_fattura:patch.dataFattura}).eq("id",s.id);}else{setConfMancanteId(s.id);}};
  const [filtroTesto,setFiltroTesto]=useState("");
  const [delPagId,setDelPagId]=useState(null);
  const [confMancanteId,setConfMancanteId]=useState(null);
  const inFatturaList=servizi.filter(s=>s.inFattura&&!s.dataPagamento&&s.data&&s.data<=today());
  const oggiMese=new Date().toISOString().slice(0,7);
  const gruppiMap={};
  inFatturaList.forEach(s=>{const gid=s.gruppoFattura||("legacy-"+(s.committenteId||"none"));(gruppiMap[gid]=gruppiMap[gid]||[]).push(s);});
  const perCli=Object.keys(gruppiMap).map(gid=>{const all=gruppiMap[gid];const cl=clienti.find(c=>c.id===all[0].committenteId)||{id:gid,nome:"Senza committente"};const nonPag=all.filter(s=>!s.dataPagamento).sort((a,b)=>a.data+a.ora>b.data+b.ora?1:-1);const pag=all.filter(s=>s.dataPagamento).sort((a,b)=>a.data+a.ora>b.data+b.ora?1:-1);const ss=[...nonPag,...pag];const chiuso=all.every(s=>s.statoFattura==="emessa");return{gid,cli:cl,ss,chiuso,tot:nonPag.reduce((a,s)=>a+prezzoLordo(s),0)};}).sort((a,b)=>a.cli.nome>b.cli.nome?1:-1);
  const meseGruppo=g=>{const d=g.ss.map(s=>s.data).filter(Boolean).sort();return d.length?d[0].slice(0,7):oggiMese;};
  const matchTesto=s=>{if(!filtroTesto)return true;const q=filtroTesto.toLowerCase().trim();const oggiStr=today();if(q==="non pagati"||q==="non pagato"||q==="non pagate")return !s.dataPagamento&&s.data&&s.data<=oggiStr;if(q==="pagati"||q==="pagato"||q==="pagate")return !!s.dataPagamento;const cli=clienti.find(c=>c.id===s.committenteId);const drv=driver.find(d=>d.id===s.driverId);return(fmtD(s.data)||"").toLowerCase().includes(q)||(s.data||"").includes(q)||(s.nomeUtente||"").toLowerCase().includes(q)||(cli?.nome||"").toLowerCase().includes(q)||(drv?.nome||"").toLowerCase().includes(q)||(s.pickup||"").toLowerCase().includes(q)||(s.dropoff||"").toLowerCase().includes(q);};
  const lista=servizi.filter(s=>(!filtroC||s.committenteId===filtroC)&&(!s.inFattura||s.dataPagamento)&&s.data&&s.data<=today()&&matchTesto(s));
  const oggi=new Date().toISOString().slice(0,7);
  const mesi=[...new Set([...lista.map(s=>s.data?.slice(0,7)),...perCli.filter(g=>meseGruppo(g)<oggiMese).map(meseGruppo)])].filter(Boolean).sort((a,b)=>{if(a===oggi)return -1;if(b===oggi)return 1;const aPass=a<oggi;const bPass=b<oggi;if(aPass&&!bPass)return 1;if(!aPass&&bPass)return -1;return a>b?1:-1;});
  const tot=lista.filter(s=>!s.dataPagamento).reduce((a,s)=>a+prezzoLordo(s),0);
  const totDovuto=tot+inFatturaList.filter(s=>(!filtroC||s.committenteId===filtroC)&&matchTesto(s)).reduce((a,s)=>a+prezzoLordo(s),0);
  return <div>
    <h2 style={{...S.gld,marginTop:0}}>Da Pagare</h2>
    <Banca servizi={servizi} clienti={clienti} setServizi={setServizi}/>
    <div style={{display:"flex",gap:10,marginBottom:10,alignItems:"center",flexWrap:"wrap"}}>
      <select style={{...S.inp,flex:1,minWidth:180}} value={filtroC} onChange={e=>setFiltroC(e.target.value)}>
        <option value="">Tutti i committenti</option>
        {clienti.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
      </select>
      <div style={{background:"color-mix(in srgb,var(--bd9634b,#d9634b) 33%,transparent)",border:"1px solid var(--ld9634b,#d9634b)",borderRadius:8,padding:"5px 12px",color:"var(--te8826b,#e8826b)",fontWeight:700,whiteSpace:"nowrap"}}>{fmt(totDovuto)}</div>
    </div>
    <div style={{position:"relative",marginBottom:14}}>
      <input style={{...S.inp,paddingLeft:32}} placeholder="Cerca data, nome, committente, percorso..." value={filtroTesto} onChange={e=>setFiltroTesto(e.target.value)}/>
      <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--ta39a8a,#a39a8a)",pointerEvents:"none"}}>🔍</span>
    </div>
    {perCli.filter(g=>meseGruppo(g)>=oggiMese).length>0&&<div style={{marginBottom:20}}>
      <div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",textTransform:"uppercase",letterSpacing:1,marginBottom:10}}>Da fatturare e incassare</div>
      {perCli.filter(g=>meseGruppo(g)>=oggiMese).map(({gid,cli,ss,chiuso,tot:totG})=>(
        <div key={gid} style={{...S.card,border:chiuso?"2px solid var(--l7fc99a,#7fc99a)":"2px solid var(--lf0cc7c,#f0cc7c)",marginBottom:10}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:8}}>
            <div style={{flex:1,minWidth:0}}><div style={{color:"var(--tf0cc7c,#f0cc7c)",fontWeight:700,fontSize:14}}>{cli.nome}{chiuso&&<span style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11,fontWeight:600,marginLeft:8}}>✅ Fatturato</span>}</div><div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{ss.length} servizi</div></div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6,flexShrink:0}}>
              <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontSize:18,fontWeight:700}}>{fmt(totG)}</div>
              {!chiuso&&<button onClick={()=>setFattModal(ss.map(s=>s.id))} style={{background:"var(--b2a2218,#2a2218)",border:"1px solid var(--lf0cc7c,#f0cc7c)",color:"var(--tf0cc7c,#f0cc7c)",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>📄 Emetti fattura</button>}
              <button onClick={()=>{const ids=ss.filter(s=>!s.dataPagamento).map(s=>s.id);if(ids.length)setPagBulkModal(ids);}} style={{background:"var(--b5fae7e,#5fae7e)",border:"none",color:"white",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>💳 Segna tutti pagati</button>
            </div>
          </div>
          <div style={{borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:6}}>
            {ss.map(s=>{
              const drv=driver.find(d=>d.id===s.driverId);
              const sf=s.statoFattura||"mancante";
              const fattColor=sf==="emessa"?"#7fc99a":sf==="preparata"?"#ffcf4d":"#e8826b";
              const fattLabel=sf==="emessa"?"✅ Emessa":sf==="preparata"?"🟡 Preparata":"🔴 Mancante";
              const pagato=!!s.dataPagamento;
              const scaduto=!pagato&&s.data&&(new Date()-new Date(s.data+"T00:00:00"))/86400000>30;
              return <div key={s.id} onClick={apriDa(s.id)} style={{cursor:"pointer",padding:"7px 8px",marginBottom:4,borderRadius:6,background:pagato?"var(--b1d4029,#1d4029)":"var(--b43180f,#43180f)",border:s.noShow?"3px solid var(--l00d4ff,#00d4ff)":pagato?"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 20%,transparent)":s.statoFattura==="emessa"?"2px solid var(--l7fc99a,#7fc99a)":scaduto?"3px solid var(--le8584a,#e8584a)":"1px solid color-mix(in srgb,var(--ld9634b,#d9634b) 20%,transparent)"}}>
                <div style={{marginBottom:5}}>
                  <div style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:13}}>{fmtD(s.data)} {s.ora} — {s.nomeUtente||"—"}</div>
                  <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{drv?.nome||"—"} · {s.pickup||"—"} → {s.dropoff||"—"}</div>
                  {pagato&&<div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:12}}>✓ Pagato {fmtD(s.dataPagamento)} · {s.metodoPagamento}</div>}
                </div>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:5}}>
                  <span style={{color:"var(--t7fc99a,#7fc99a)",fontWeight:700,fontFamily:"Georgia,serif",fontSize:13}}>{fmt(prezzoLordo(s))}</span>
                  <div style={{display:"flex",gap:5}}>
                    <button onClick={()=>cycleFattura(s)} style={{background:"none",border:"2px solid "+fattColor,color:fattColor,cursor:"pointer",fontSize:11,padding:"2px 8px",borderRadius:4}}>{fattLabel}</button>
                    {!pagato&&<button onClick={()=>setPagId(s.id)} style={{background:"var(--b5fae7e,#5fae7e)",border:"none",color:"white",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:11,fontWeight:600}}>Paga</button>}
                    <button onClick={()=>toggleFattura(s)} style={{background:"var(--b3a1a14,#3a1a14)",border:"none",color:"var(--te8826b,#e8826b)",borderRadius:4,padding:"3px 8px",cursor:"pointer",fontSize:11}}>Rimuovi</button>
                  </div>
                </div>
              </div>;
            })}
          </div>
        </div>
      ))}
    </div>}
    {mesi.map(mese=>{
      const nomeM=new Date(mese+"-15").toLocaleDateString("it-IT",{month:"long",year:"numeric"});
      const servMese=lista.filter(s=>s.data?.startsWith(mese));
      const nonPagati=servMese.filter(s=>!s.dataPagamento).sort((a,b)=>a.data+a.ora>b.data+b.ora?1:-1);
      const pagati=servMese.filter(s=>s.dataPagamento).sort((a,b)=>a.data+a.ora>b.data+b.ora?1:-1);
      const gruppiMese=perCli.filter(g=>meseGruppo(g)<oggiMese&&meseGruppo(g)===mese);
      const totPag=pagati.reduce((a,s)=>a+prezzoLordo(s),0);const togglePag=<div onClick={()=>setPagAperti(p=>({...p,[mese]:!p[mese]}))} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"var(--b13221a,#13221a)",border:"2px solid var(--l7fc99a,#7fc99a)",borderRadius:8,padding:"10px 12px",marginBottom:8,cursor:"pointer",color:"var(--t7fc99a,#7fc99a)",fontSize:13}}><span>✓ Pagati · {pagati.length} {pagati.length===1?"servizio":"servizi"}</span><span>{fmt(totPag)} {pagAperti[mese]?"▾":"▸"}</span></div>;
      return <div key={mese} style={{marginBottom:20}}>
        <div style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",textTransform:"uppercase",letterSpacing:2,marginBottom:8,borderBottom:"1px solid var(--l2e271e,#2e271e)",paddingBottom:6}}>{nomeM}</div>
        {gruppiMese.map(({gid,cli,ss,chiuso,tot:totG})=>(
          <div key={gid} style={{...S.card,border:chiuso?"2px solid var(--l7fc99a,#7fc99a)":"2px solid var(--lf0cc7c,#f0cc7c)",marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:8}}>
              <div style={{flex:1,minWidth:0}}><div style={{color:"var(--tf0cc7c,#f0cc7c)",fontWeight:700,fontSize:14}}>{cli.nome}{chiuso&&<span style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11,fontWeight:600,marginLeft:8}}>✅ Fatturato</span>}</div><div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{ss.length} servizi</div></div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6,flexShrink:0}}>
                <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontSize:18,fontWeight:700}}>{fmt(totG)}</div>
                {!chiuso&&<button onClick={()=>setFattModal(ss.map(s=>s.id))} style={{background:"var(--b2a2218,#2a2218)",border:"1px solid var(--lf0cc7c,#f0cc7c)",color:"var(--tf0cc7c,#f0cc7c)",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>📄 Emetti fattura</button>}
                <button onClick={()=>{const ids=ss.filter(s=>!s.dataPagamento).map(s=>s.id);if(ids.length)setPagBulkModal(ids);}} style={{background:"var(--b5fae7e,#5fae7e)",border:"none",color:"white",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>💳 Segna tutti pagati</button>
              </div>
            </div>
            <div style={{borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:6}}>
              {ss.map(s=>{
                const drv=driver.find(d=>d.id===s.driverId);
                const sf=s.statoFattura||"mancante";
                const fattColor=sf==="emessa"?"#7fc99a":sf==="preparata"?"#ffcf4d":"#e8826b";
                const fattLabel=sf==="emessa"?"✅ Emessa":sf==="preparata"?"🟡 Preparata":"🔴 Mancante";
                const pagato=!!s.dataPagamento;
                const scaduto=!pagato&&s.data&&(new Date()-new Date(s.data+"T00:00:00"))/86400000>30;
                return <div key={s.id} onClick={apriDa(s.id)} style={{cursor:"pointer",padding:"7px 8px",marginBottom:4,borderRadius:6,background:pagato?"var(--b1d4029,#1d4029)":"var(--b43180f,#43180f)",border:s.noShow?"3px solid var(--l00d4ff,#00d4ff)":pagato?"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 20%,transparent)":s.statoFattura==="emessa"?"2px solid var(--l7fc99a,#7fc99a)":scaduto?"3px solid var(--le8584a,#e8584a)":"1px solid color-mix(in srgb,var(--ld9634b,#d9634b) 20%,transparent)"}}>
                  <div style={{marginBottom:5}}>
                    <div style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:13}}>{fmtD(s.data)} {s.ora} — {s.nomeUtente||"—"}</div>
                    <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>{drv?.nome||"—"} · {s.pickup||"—"} → {s.dropoff||"—"}</div>
                    {pagato&&<div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:12}}>✓ Pagato {fmtD(s.dataPagamento)} · {s.metodoPagamento}</div>}
                  </div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:5}}>
                    <span style={{color:"var(--t7fc99a,#7fc99a)",fontWeight:700,fontFamily:"Georgia,serif",fontSize:13}}>{fmt(prezzoLordo(s))}</span>
                    <div style={{display:"flex",gap:5}}>
                      <button onClick={()=>cycleFattura(s)} style={{background:"none",border:"2px solid "+fattColor,color:fattColor,cursor:"pointer",fontSize:11,padding:"2px 8px",borderRadius:4}}>{fattLabel}</button>
                      {!pagato&&<button onClick={()=>setPagId(s.id)} style={{background:"var(--b5fae7e,#5fae7e)",border:"none",color:"white",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:11,fontWeight:600}}>Paga</button>}
                      <button onClick={()=>toggleFattura(s)} style={{background:"var(--b3a1a14,#3a1a14)",border:"none",color:"var(--te8826b,#e8826b)",borderRadius:4,padding:"3px 8px",cursor:"pointer",fontSize:11}}>Rimuovi</button>
                    </div>
                  </div>
                </div>;
              })}
            </div>
          </div>
        ))}
        {[...nonPagati,...pagati].map((s,idx)=>{
          const primoPag=pagati.length>0&&idx===nonPagati.length;if(s.dataPagamento&&!pagAperti[mese])return primoPag?<React.Fragment key={"tg"+mese}>{togglePag}</React.Fragment>:null;
          const drv=driver.find(d=>d.id===s.driverId);
          const cli=clienti.find(c=>c.id===s.committenteId);
          const pagato=!!s.dataPagamento;
          const noFatt=["contanti","paypal","mypos"].includes(s.metodoPagamento);
          const sf=s.statoFattura||"mancante";
          const fattColor=sf==="emessa"?"#7fc99a":sf==="preparata"?"#ffcf4d":"#e8826b";
          const fattLabel=sf==="emessa"?"✅ Fattura emessa":sf==="preparata"?"🟡 Preparata":"🔴 Mancante";
          const scaduto=!pagato&&s.data&&(new Date()-new Date(s.data+"T00:00:00"))/86400000>30;
          const giallo=!pagato&&!s.inFattura&&sf==="preparata";
          return <React.Fragment key={s.id}>{primoPag?togglePag:null}<div key={s.id} onClick={apriDa(s.id)} style={{cursor:"pointer",...S.card,border:s.noShow?"3px solid var(--l00d4ff,#00d4ff)":pagato?"2px solid var(--l7fc99a,#7fc99a)":s.statoFattura==="emessa"?"2px solid var(--l7fc99a,#7fc99a)":scaduto?"3px solid var(--le8584a,#e8584a)":giallo?"3px solid var(--lffcf4d,#ffcf4d)":"2px solid var(--ld9634b,#d9634b)",boxShadow:s.noShow?"0 0 10px color-mix(in srgb,var(--l00d4ff,#00d4ff) 40%,transparent)":pagato?"0 0 8px color-mix(in srgb,var(--l7fc99a,#7fc99a) 40%,transparent)":s.statoFattura==="emessa"?"0 0 8px color-mix(in srgb,var(--l7fc99a,#7fc99a) 40%,transparent)":scaduto?"0 0 10px color-mix(in srgb,var(--le8584a,#e8584a) 40%,transparent)":giallo?"0 0 8px color-mix(in srgb,var(--lffcf4d,#ffcf4d) 40%,transparent)":"none",background:pagato?"var(--b1d4029,#1d4029)":"var(--b43180f,#43180f)",marginBottom:8,opacity:pagato?0.7:1}}>
            <div style={{marginBottom:6}}>
              <div style={{display:"flex",gap:5,marginBottom:4,flexWrap:"wrap",alignItems:"center"}}>
                <Badge color={s.tipo==="trasferimento"?"blue":s.tipo==="ar"?"teal":s.tipo==="combinato"?"green":"amber"}>{s.tipo==="trasferimento"?"Trasf.":s.tipo==="ar"?"A/R":s.tipo==="combinato"?"Comb. "+(s.oreDisp||"?")+"h":"Disp. "+(s.oreDisp||"?")+"h"}</Badge>
                {!noFatt&&<button onClick={()=>cycleFattura(s)} style={{background:"none",border:"2px solid "+fattColor,color:fattColor,cursor:"pointer",fontSize:11,padding:"2px 8px",borderRadius:4}}>{fattLabel}</button>}
                {pagato&&<span style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11}}>✓ {fmtD(s.dataPagamento)} · {s.metodoPagamento}</span>}
              </div>
              <div style={{color:"var(--te6e0d4,#e6e0d4)",fontSize:15,fontWeight:600}}>{fmtD(s.data)} {s.ora} — {s.nomeUtente||"—"}</div>
              <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:13}}><span style={{fontWeight:700,color:"var(--tf0cc7c,#f0cc7c)",fontSize:15}}>{cli?.nome}</span> · {drv?.nome}</div>
              <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:13}}>{[s.pickup,s.dropoff].filter(Boolean).join(" → ")}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,borderTop:"1px solid var(--l2e271e,#2e271e)",paddingTop:6}}>
              <span style={{color:"var(--t7fc99a,#7fc99a)",fontWeight:700,fontFamily:"Georgia,serif",fontSize:16}}>{fmt(prezzoLordo(s))}</span>
              <div style={{display:"flex",gap:6}}>
                {!pagato&&!s.inFattura&&<button onClick={()=>toggleFattura(s)} style={{background:"var(--b2a2218,#2a2218)",border:"1px solid var(--lf0cc7c,#f0cc7c)",color:"var(--tf0cc7c,#f0cc7c)",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:11,fontWeight:600}}>+ Aggiungi</button>}
                {!pagato&&<button onClick={()=>setPagId(s.id)} style={{background:"var(--b5fae7e,#5fae7e)",border:"none",color:"white",borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>Paga</button>}
                {pagato&&<input type="date" value={s.dataPagamento||""} onChange={e=>upd(s.id,{dataPagamento:e.target.value})} style={{background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l5fae7e,#5fae7e)",borderRadius:4,color:"var(--t7fc99a,#7fc99a)",padding:"3px 6px",fontSize:11,cursor:"pointer"}}/>}
                {pagato&&<button onClick={()=>setDelPagId(s.id)} style={{background:"color-mix(in srgb,var(--b5fae7e,#5fae7e) 27%,transparent)",border:"1px solid var(--l5fae7e,#5fae7e)",borderRadius:4,padding:"3px 8px",cursor:"pointer",color:"var(--t7fc99a,#7fc99a)",fontSize:11}}>✓ Pagato</button>}
              </div>
            </div>
          </div></React.Fragment>;
        })}
      </div>;
    })}
    {mesi.length===0&&<div style={{color:"var(--t5a564e,#5a564e)",textAlign:"center",padding:40}}>Nessun servizio</div>}
    {pagId&&<PagModal onClose={()=>setPagId(null)} onConfirm={(m,d)=>{upd(pagId,{dataPagamento:d||today(),metodoPagamento:m});setPagId(null);}}/>}
    {delPagId&&<DelModal title="Annullare il pagamento?" onClose={()=>setDelPagId(null)} onConfirm={()=>{upd(delPagId,{dataPagamento:null,metodoPagamento:null});setDelPagId(null);}}/> }
    {confMancanteId&&<DelModal title="Vuoi tornare a Mancante?" onClose={()=>setConfMancanteId(null)} onConfirm={()=>{upd(confMancanteId,{statoFattura:"mancante",dataFattura:null});setConfMancanteId(null);}}/>}
    {pagBulkModal&&pagBulkModal.length>0&&<PagModal onClose={()=>setPagBulkModal(null)} onConfirm={async(m,d)=>{await updPagaBulk(pagBulkModal,m,d);setPagBulkModal(null);}}/>}
    {fattModal&&<Modal title="Data fattura" onClose={()=>setFattModal(null)}>
      <div style={{marginBottom:14}}>
        <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:6}}>Data emissione fattura</div>
        <input type="date" id="fattDate" defaultValue={today()} style={{...S.inp,fontSize:16}}/>
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
        <button style={S.bGr} onClick={()=>setFattModal(null)}>Annulla</button>
        <button style={S.bG} onClick={()=>{const d=document.getElementById("fattDate").value||today();updBulk(fattModal,d);setFattModal(null);}}>Conferma</button>
      </div>
    </Modal>}

  </div>;
}

// ── APP ───────────────────────────────────────────────────────────────────────
// ── REPORT ───────────────────────────────────────────────────────────────────
function Report({servizi,spese,clienti,driver,anno}){
  const [filtroC,setFiltroC]=useState("");
  const [filtroD,setFiltroD]=useState("");
  const MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
  const srv=servizi.filter(s=>(!filtroC||s.committenteId===filtroC)&&(!filtroD||s.driverId===filtroD));
  const sp=spese.filter(s=>(!filtroD||s.driverId===filtroD));
  const mesiDati=MESI.map((nome,mi)=>{
    const mm=String(mi+1).padStart(2,"0");
    const srvM=srv.filter(s=>s.data?.slice(5,7)===mm);
    const spM=sp.filter(s=>s.data?.slice(5,7)===mm);
    const mancM=srvM.filter(s=>(parseFloat(s.mancia)||0)>0);
    const mancaM=f=>mancM.filter(f).reduce((a,s)=>a+(parseFloat(s.mancia)||0),0);
    const entrate=srvM.filter(s=>s.dataPagamento).reduce((a,s)=>a+prezzoLordo(s),0)+mancaM(()=>true);
    const commissioni=srvM.reduce((a,s)=>a+(parseFloat(s.commissione)||0),0);
    const spese_tot=spM.reduce((a,s)=>a+(parseFloat(s.importo)||0),0);
    const contanti=srvM.filter(s=>s.dataPagamento&&s.metodoPagamento==="contanti").reduce((a,s)=>a+prezzoLordo(s),0)+mancaM(s=>(s.metodoMancia||"contanti")==="contanti");
    const bonifico=srvM.filter(s=>s.dataPagamento&&s.metodoPagamento==="bonifico").reduce((a,s)=>a+prezzoLordo(s),0)+mancaM(s=>s.metodoMancia==="bonifico");
    const carta=srvM.filter(s=>s.dataPagamento&&s.metodoPagamento==="carta").reduce((a,s)=>a+prezzoLordo(s),0)+mancaM(s=>s.metodoMancia==="carta");
    const altro=srvM.filter(s=>s.dataPagamento&&!["contanti","bonifico","carta"].includes(s.metodoPagamento)).reduce((a,s)=>a+prezzoLordo(s),0)+mancaM(s=>!["contanti","bonifico","carta"].includes(s.metodoMancia||"contanti"));
    const nServ=srvM.filter(s=>s.dataPagamento).length;
    return{nome,mm,entrate,commissioni,spese_tot,contanti,bonifico,carta,altro,nServ};
  }).filter(m=>m.entrate>0||m.spese_tot>0);
  const totEntrate=mesiDati.reduce((a,m)=>a+m.entrate,0);
  const totCommissioni=mesiDati.reduce((a,m)=>a+m.commissioni,0);
  const totSpese=mesiDati.reduce((a,m)=>a+m.spese_tot,0);
  return <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
      <h2 style={{...S.gld,margin:0}}>Report {anno!=="tutti"?anno:""}</h2>
      <button onClick={()=>{
        const cli=clienti.find(c=>c.id===filtroC);
        const drv=driver.find(d=>d.id===filtroD);
        const w=window.open("","_blank");
        w.document.write("<html><head><title>Report "+anno+"</title><style>body{font-family:Arial,sans-serif;font-size:12px;color:var(--t000000,#000000);padding:20px;margin:0}h1{font-size:18px;border-bottom:2px solid var(--l000000,#000000);padding-bottom:8px}h2{font-size:14px;border-bottom:1px solid var(--lcccccc,#cccccc);padding-bottom:4px;margin-top:20px}table{width:100%;border-collapse:collapse;margin-bottom:12px}td,th{border:1px solid var(--lcccccc,#cccccc);padding:5px 8px;text-align:left}th{background:var(--bf0f0f0,#f0f0f0);font-weight:bold}.totale{font-weight:bold;font-size:14px}.verde{color:var(--t5fae7e,#5fae7e)}.rosso{color:var(--td9634b,#d9634b)}</style></head><body>");
        w.document.write("<h1>BLACK DIAMOND TRANSFERT — Report "+anno+(cli?" — "+cli.nome:"")+(drv?" — "+drv.nome:"")+"</h1>");
        w.document.write("<p>Generato il: "+new Date().toLocaleDateString("it-IT")+"</p>");
        w.document.write("<h2>Riepilogo Annuale</h2>");
        w.document.write("<table><tr><th>Voce</th><th>Importo</th></tr>");
        w.document.write("<tr><td>Totale Entrate</td><td class=verde>€ "+fmt(totEntrate)+"</td></tr>");
        w.document.write("<tr><td>Totale Spese</td><td class=rosso>€ "+fmt(totSpese)+"</td></tr>");
        w.document.write("<tr><td class=totale>Utile Lordo</td><td class=totale>€ "+fmt(totEntrate-totSpese)+"</td></tr>");
        w.document.write("</table>");
        w.document.write("<h2>Dettaglio Mensile</h2>");
        w.document.write("<table><tr><th>Mese</th><th>Servizi</th><th>Entrate</th><th>Contanti</th><th>Bonifico</th><th>Carta</th><th>Altro</th><th>Spese</th></tr>");
        mesiDati.forEach(m=>{w.document.write("<tr><td>"+m.nome+"</td><td>"+m.nServ+"</td><td>€ "+fmt(m.entrate)+"</td><td>€ "+fmt(m.contanti)+"</td><td>€ "+fmt(m.bonifico)+"</td><td>€ "+fmt(m.carta)+"</td><td>€ "+fmt(m.altro)+"</td><td>€ "+fmt(m.spese_tot)+"</td></tr>");});
        w.document.write("</table>");
        w.document.write("<h2>Lista Servizi</h2>");
        w.document.write("<table><tr><th>Data</th><th>Ora</th><th>Passeggero</th><th>Committente</th><th>Driver</th><th>Tipo</th><th>Metodo</th><th>Importo</th></tr>");
        srv.filter(s=>s.dataPagamento).sort((a,b)=>a.data>b.data?1:-1).forEach(s=>{const c=clienti.find(x=>x.id===s.committenteId);const d=driver.find(x=>x.id===s.driverId);w.document.write("<tr><td>"+s.data+"</td><td>"+(s.ora||"")+"</td><td>"+(s.nomeUtente||"")+"</td><td>"+(c?.nome||"")+"</td><td>"+(d?.nome||"")+"</td><td>"+s.tipo+"</td><td>"+(s.metodoPagamento||"")+"</td><td>€ "+fmt(prezzoLordo(s))+"</td></tr>");});
        w.document.write("</table>");
        w.document.write("<h2>Spese per Categoria</h2>");
        w.document.write("<table><tr><th>Data</th><th>Categoria</th><th>Descrizione</th><th>Importo</th></tr>");
        sp.sort((a,b)=>a.data>b.data?1:-1).forEach(s=>{w.document.write("<tr><td>"+s.data+"</td><td>"+s.tipo+"</td><td>"+(s.descrizione||"")+"</td><td>€ "+fmt(s.importo)+"</td></tr>");});
        w.document.write("</table>");
        w.document.write("</body></html>");
        w.document.close();
        setTimeout(()=>w.print(),500);
      }} style={{background:"var(--bf0cc7c,#f0cc7c)",color:"var(--t000000,#000000)",border:"none",borderRadius:6,padding:"7px 16px",cursor:"pointer",fontSize:13,fontWeight:700}}>📄 Esporta PDF</button>
    </div>
    <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
      <select style={{...S.inp,flex:1,minWidth:160}} value={filtroC} onChange={e=>setFiltroC(e.target.value)}>
        <option value="">Tutti i committenti</option>
        {clienti.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
      </select>
      <select style={{...S.inp,flex:1,minWidth:160}} value={filtroD} onChange={e=>setFiltroD(e.target.value)}>
        <option value="">Tutti i driver</option>
        {driver.map(d=><option key={d.id} value={d.id}>{d.nome}</option>)}
      </select>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:12,marginBottom:16}}>
      <div style={{...S.card,border:"1px solid color-mix(in srgb,var(--l7fc99a,#7fc99a) 27%,transparent)",textAlign:"center"}}>
        <div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Totale Entrate</div>
        <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontSize:26,fontWeight:700}}>{fmt(totEntrate)}</div>
        {totCommissioni>0&&<div style={{color:"var(--t7fc99a,#7fc99a)",fontSize:11,marginTop:4}}>Netto commissioni: {fmt(totEntrate-totCommissioni)}</div>}
      </div>
      {totCommissioni>0&&<div style={{...S.card,border:"1px solid color-mix(in srgb,var(--lb08a45,#b08a45) 27%,transparent)",textAlign:"center"}}>
        <div style={{color:"var(--tb08a45,#b08a45)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Commissioni</div>
        <div style={{color:"var(--tb08a45,#b08a45)",fontFamily:"Georgia,serif",fontSize:26,fontWeight:700}}>-{fmt(totCommissioni)}</div>
      </div>}
      <div style={{...S.card,border:"1px solid color-mix(in srgb,var(--le8826b,#e8826b) 27%,transparent)",textAlign:"center"}}>
        <div style={{color:"var(--te8826b,#e8826b)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Totale Spese</div>
        <div style={{color:"var(--te8826b,#e8826b)",fontFamily:"Georgia,serif",fontSize:26,fontWeight:700}}>{fmt(totSpese)}</div>
      </div>
      <div style={{...S.card,border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",textAlign:"center"}}>
        <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:11,textTransform:"uppercase",letterSpacing:1}}>Utile Lordo</div>
        <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontFamily:"Georgia,serif",fontSize:26,fontWeight:700}}>{fmt(totEntrate-totSpese)}</div>
      </div>
    </div>
    {mesiDati.map(m=><div key={m.mm} style={{...S.card,marginBottom:10}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
        <div style={{color:"var(--tf0cc7c,#f0cc7c)",fontWeight:700,fontSize:15}}>{m.nome}</div>
        <div style={{color:"var(--t7fc99a,#7fc99a)",fontFamily:"Georgia,serif",fontWeight:700,fontSize:16}}>{fmt(m.entrate)}</div>
      </div>
      <div style={{display:"flex",gap:16,flexWrap:"wrap",fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>
        <span>📋 {m.nServ} servizi</span>
        {m.contanti>0&&<span>💵 Contanti: {fmt(m.contanti)}</span>}
        {m.bonifico>0&&<span>🏦 Bonifico: {fmt(m.bonifico)}</span>}
        {m.carta>0&&<span>💳 Carta: {fmt(m.carta)}</span>}
        {m.altro>0&&<span>📱 Altro: {fmt(m.altro)}</span>}
        {m.spese_tot>0&&<span style={{color:"var(--te8826b,#e8826b)"}}>🔴 Spese: {fmt(m.spese_tot)}</span>}
      </div>
    </div>)}
    {mesiDati.length===0&&<div style={{color:"var(--t5a564e,#5a564e)",textAlign:"center",padding:40}}>Nessun dato per questo periodo</div>}
  </div>;
}
function Login({onLogin}){
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [err,setErr]=useState("");
  const [loading,setLoading]=useState(false);
  const [showPwd,setShowPwd]=useState(false);
  const accedi=async()=>{
    setLoading(true);setErr("");
    const{error}=await supa.auth.signInWithPassword({email,password});
    if(error){setErr("Email o password errati");setLoading(false);}
    else onLogin();
  };
  return <div style={{minHeight:"100vh",background:"var(--b0b0906,#0b0906)",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
    <div style={{background:"var(--b262019,#262019)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:16,padding:"40px 32px",width:"100%",maxWidth:380}}>
      <div style={{textAlign:"center",marginBottom:32}}>
        <img src={logoBDT} alt="BDT" style={{height:96,width:"auto",display:"block",margin:"0 auto 14px"}}/>
        <div style={{fontFamily:"Georgia,serif",fontSize:20,fontWeight:700,letterSpacing:2,marginBottom:4,backgroundImage:"linear-gradient(180deg,var(--bf8e9b6,#f8e9b6) 0%,var(--be0b84e,#e0b84e) 40%,var(--bc08f22,#c08f22) 70%,var(--b8a6212,#8a6212) 100%)",WebkitBackgroundClip:"text",backgroundClip:"text",WebkitTextFillColor:"transparent",display:"inline-block"}}>BLACK DIAMOND TRANSFERT</div>
        <div style={{color:"var(--tb5ac9c,#b5ac9c)",fontSize:13,letterSpacing:1}}>Gestionale NCC</div>
      </div>
      <div style={{marginBottom:16}}>
        <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:6}}>Email</div>
        <input style={{width:"100%",background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,color:"var(--tf2efe8,#f2efe8)",padding:"10px 12px",fontSize:15,fontFamily:"inherit",boxSizing:"border-box"}} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="email@esempio.com" onKeyDown={e=>e.key==="Enter"&&accedi()} autoComplete="username"/>
      </div>
      <div style={{marginBottom:24}}>
        <div style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12,marginBottom:6}}>Password</div>
        <div style={{position:"relative"}}><input style={{width:"100%",background:"var(--b0e0b08,#0e0b08)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,color:"var(--tf2efe8,#f2efe8)",padding:"10px 40px 10px 12px",fontSize:15,fontFamily:"inherit",boxSizing:"border-box"}} type={showPwd?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&accedi()} autoComplete="current-password"/><button type="button" onClick={()=>setShowPwd(p=>!p)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"var(--ta39a8a,#a39a8a)",fontSize:16}}>{showPwd?"🙈":"👁"}</button></div>
      </div>
      {err&&<div style={{color:"var(--te8826b,#e8826b)",fontSize:13,marginBottom:16,textAlign:"center"}}>{err}</div>}
      <div style={{textAlign:"center",marginBottom:16}}><button type="button" onClick={async()=>{if(!email){setErr("Inserisci prima la tua email");return;}const{error}=await supa.auth.resetPasswordForEmail(email,{redirectTo:"https://gestionale.blackdiamondtransfert.it"});if(error)setErr("Errore: "+error.message);else setErr("✓ Email di reset inviata — controlla la tua casella");}} style={{background:"none",border:"none",color:"var(--ta39a8a,#a39a8a)",fontSize:12,cursor:"pointer",textDecoration:"underline"}}>Password dimenticata?</button></div>
      <button onClick={accedi} disabled={loading} style={{width:"100%",background:"var(--bf0cc7c,#f0cc7c)",border:"none",color:"var(--t0b0906,#0b0906)",borderRadius:8,padding:"12px",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"Georgia,serif",letterSpacing:1}}>{loading?"Accesso in corso...":"Accedi"}</button>
    </div>
  </div>;
}
export default function App(){
  const [sessione,setSessione]=useState(null);
  const [checkSess,setCheckSess]=useState(false);
  useEffect(()=>{
    supa.auth.getSession().then(({data:{session}})=>{setSessione(session);setCheckSess(true);});
    const{data:{subscription}}=supa.auth.onAuthStateChange((_,session)=>setSessione(session));
    return()=>subscription.unsubscribe();
  },[]);
  if(!checkSess)return <div style={{minHeight:"100vh",background:"var(--b0b0906,#0b0906)"}}/>;
  if(!sessione)return <Login onLogin={()=>supa.auth.getSession().then(({data:{session}})=>setSessione(session))}/>;
  return <AppContent/>;
}
function AppContent(){
  const [page,setPage]=useState("servizi");
  const [bozzaServizio,setBozzaServizio]=useState(null);
  const [apriServizioId,setApriServizioId]=useState(null);
  const [isPhone,setIsPhone]=useState(()=>window.innerWidth<768);
  const [kbAperta,setKbAperta]=useState(false);
  const [altroAperto,setAltroAperto]=useState(false);
  const [latoAperto,setLatoAperto]=useState(true);
  const [latoHover,setLatoHover]=useState(false);
  const [largo3D,setLargo3D]=useState(()=>window.innerWidth>=1200);
  useEffect(()=>{const f=()=>setLargo3D(window.innerWidth>=1200);window.addEventListener("resize",f);return()=>window.removeEventListener("resize",f);},[]);
  const rif3D=useRef(null);
  useEffect(()=>{
    const campo=t=>t&&(t.tagName==="TEXTAREA"||t.tagName==="SELECT"||(t.tagName==="INPUT"&&!["checkbox","radio","button","submit"].includes(t.type)));
    const r=()=>setIsPhone(window.innerWidth<768);
    const fi=e=>{if(campo(e.target))setKbAperta(true);};
    const fo=()=>setTimeout(()=>{if(!campo(document.activeElement))setKbAperta(false);},120);
    window.addEventListener("resize",r);document.addEventListener("focusin",fi);document.addEventListener("focusout",fo);
    return()=>{window.removeEventListener("resize",r);document.removeEventListener("focusin",fi);document.removeEventListener("focusout",fo);};
  },[]);
  useEffect(()=>{document.documentElement.style.setProperty("--tabbar-h",isPhone?"64px":"0px");},[isPhone]);
  const daPreventivoAServizio=b=>{
    const nome=(b.clienteNome||"").trim().toLowerCase();
    const cli=clienti.find(c=>c.id===b.committenteId)||(nome?clienti.find(c=>(c.nome||"").trim().toLowerCase()===nome):null);
    setBozzaServizio({data:b.data||"",prezzo:b.prezzo,pickup:b.pickup||"",dropoff:b.dropoff||"",note:b.note||"",tipo:b.tipo||"trasferimento",oreDisp:b.oreDisp||2,durataManuale:b.durataManuale||null,tratte:b.tratte||null,committenteId:cli?cli.id:""});
    setPage("servizi");
  };
  const [clienti,setClientiR]=useState([]);
  const [driver,setDriverR]=useState([]);
  const [servizi,setServiziR]=useState([]);
  const [spese,setSpeseR]=useState([]);
  const [anno,setAnno]=useState(String(new Date().getFullYear()));
  const [loaded,setLoaded]=useState(false);
  const [saveStatus,setSaveStatus]=useState("");
  const saveTimer=useRef(null);
  const dataRef=useRef({clienti:[],driver:[],servizi:[],spese:[]});

  useEffect(()=>{(async()=>{
    setSaveStatus("Caricamento...");
    const data=await loadAll();
    setClientiR(data.clienti);setDriverR(data.driver);setServiziR(data.servizi);setSpeseR(data.spese);
    dataRef.current={clienti:data.clienti,driver:data.driver,servizi:data.servizi,spese:data.spese};
    setSaveStatus(data.found?"Dati caricati":"Primo avvio");
    setTimeout(()=>setSaveStatus(""),2500);
    setLoaded(true);
  })();},[]);

  useEffect(()=>{dataRef.current={clienti,driver,servizi,spese};},[clienti,driver,servizi,spese]);
  const [refreshTick,setRefreshTick]=useState(0);
  const [regole,setRegole]=useState([]);
  const [impAperte,setImpAperte]=useState(false);
  useEffect(()=>{supa.from("tariffario").select("metodi_tracciati").eq("id","default").single().then(({data})=>{if(Array.isArray(data?.metodi_tracciati))setRegole(data.metodi_tracciati);});},[refreshTick]);
  const tracc=useMemo(()=>mkTracc(regole),[regole]);
  const [sugg,setSugg]=useState(true);
  useEffect(()=>{supa.from("tariffario").select("suggerimenti_indirizzi").eq("id","default").single().then(({data})=>{const v=data?.suggerimenti_indirizzi!==false;IMPOST.suggerimenti=v;setSugg(v);});},[refreshTick]);
  const refreshData=async()=>{
    if(saveTimer.current)return;
    setSaveStatus("Aggiornamento...");
    const data=await loadAll();
    if(saveTimer.current)return;
    setClientiR(data.clienti);setDriverR(data.driver);setServiziR(data.servizi);setSpeseR(data.spese);
    dataRef.current={clienti:data.clienti,driver:data.driver,servizi:data.servizi,spese:data.spese};
    setRefreshTick(t=>t+1);
    setSaveStatus("Aggiornato");
    setTimeout(()=>setSaveStatus(""),2000);
  };
  useEffect(()=>{
    const interval=setInterval(refreshData,30000);
    return()=>clearInterval(interval);
  },[]);

  const triggerSave=()=>{
    if(saveTimer.current)clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(async()=>{
      setSaveStatus("Salvataggio...");
      const{clienti:c,driver:d,servizi:s,spese:sp}=dataRef.current;
      await saveAll(c,d,s,sp);
      saveTimer.current=null;
      setSaveStatus("Salvato ("+s.length+" servizi)");
      setTimeout(()=>setSaveStatus(""),2500);
    },500);
  };

  const mk=(setter,rk)=>fn=>{setter(p=>{const n=typeof fn==="function"?fn(p):fn;dataRef.current={...dataRef.current,[rk]:n};triggerSave();return n;});};
  const setClienti=mk(setClientiR,"clienti");
  const setDriver=mk(setDriverR,"driver");
  const setServizi=mk(setServiziR,"servizi");
  const setSpese=mk(setSpeseR,"spese");

  const anni=useMemo(()=>{
    const s=new Set([...servizi.map(x=>x.data?.slice(0,4)),...spese.map(x=>x.data?.slice(0,4))].filter(Boolean));
    const l=[...s].sort().reverse();
    const cur=String(new Date().getFullYear());
    if(!l.includes(cur))l.unshift(cur);
    if(!l.includes("2025"))l.push("2025");
    l.sort().reverse();
    return l;
  },[servizi,spese]);

  const srvF=useMemo(()=>anno==="tutti"?servizi:servizi.filter(s=>s.data?.startsWith(anno)),[servizi,anno]);
  const spF=useMemo(()=>anno==="tutti"?spese:spese.filter(s=>s.data?.startsWith(anno)),[spese,anno]);
  const srvFisc=useMemo(()=>srvF.filter(s=>s.affido!=="commissione"),[srvF]);

  const exportBk=()=>{
    const blob=new Blob([JSON.stringify({clienti,driver,servizi,spese,at:new Date().toISOString()},null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="ncc-backup-"+today()+".json";a.click();
  };
  const importBk=()=>{
    const inp=document.createElement("input");inp.type="file";inp.accept=".json";
    inp.onchange=e=>{
      const f=e.target.files[0];if(!f)return;
      const r=new FileReader();r.onload=ev=>{
        try{
          const d=JSON.parse(ev.target.result);
          if(!d.clienti||!d.servizi){alert("File non valido");return;}
          if(!confirm("Importare backup del "+(d.at?.slice(0,10)||"?")+"? I dati attuali verranno SOSTITUITI."))return;
          setClienti(d.clienti||[]);setDriver(d.driver||[]);setServizi(d.servizi||[]);setSpese(d.spese||[]);
          alert("Backup importato.");
        }catch{alert("Errore nel file.");}
      };r.readAsText(f);
    };inp.click();
  };

  const alerts=driver.filter(d=>isExp(d.scadBollo)||isExp(d.scadPatente)||isExp(d.scadAss)||isExp(d.scadRev)||isNear(d.scadBollo)||isNear(d.scadPatente)||isNear(d.scadAss)||isNear(d.scadRev)||(d.ztl||[]).some(z=>z.scaduta||(z.scadenza&&(isExp(z.scadenza)||isNear(z.scadenza)))));
  const daPagare=srvFisc.filter(s=>!s.dataPagamento).length;

  const NAV=[
    {id:"servizi",l:"Servizi",i:"list"},
    {id:"calendario",l:"Calendario",i:"cal"},
    {id:"dapagare",l:"Da Pagare",i:"clk",badge:daPagare},
    {id:"commissioni",l:"Commissioni",i:"eur"},
    {id:"collaboratori",l:"Collaboratori",i:"users"},
    {id:"spese",l:"Spese",i:"eur"},
    {id:"home",l:"Fiscalità",i:"home"},
    {id:"preventivi",l:"Preventivi",i:"fatt"},
    {id:"clienti",l:"Committenti",i:"users"},
    {id:"driver",l:"Driver",i:"car",badge:alerts.length},
    {id:"documenti",l:"Documenti",i:"fatt"},
    {id:"report",l:"Report",i:"fatt"},
  ];


  // ── iPad e Mac: tre pannelli in vetro con profondità 3D ──
  const contenuto=<>
      {page==="home"&&<Grafici servizi={srvFisc} tutti={servizi} clienti={clienti} anno={anno}/>}
      {page==="home"&&<Home servizi={srvFisc} spese={spF} anno={anno} tutteSpese={spese} tracc={tracc}/>}
      {page==="calendario"&&<Calendario servizi={servizi} setServizi={setServizi} driver={driver}/>}
      {page==="servizi"&&<Servizi servizi={srvF} setServizi={setServizi} clienti={clienti} driver={driver} anno={anno} bozza={bozzaServizio} onBozzaUsata={()=>setBozzaServizio(null)} apriId={apriServizioId} onApriUsato={()=>setApriServizioId(null)}/>}
      {page==="dapagare"&&<DaPagare servizi={srvFisc} clienti={clienti} driver={driver} setServizi={setServizi} onApriServizio={id=>{setApriServizioId(id);setPage("servizi");}}/>}
      {page==="commissioni"&&<Commissioni servizi={servizi} setServizi={setServizi} clienti={clienti} driver={driver}/>}
      {page==="documenti"&&<Documenti driver={driver}/>}
      {page==="collaboratori"&&<Collaboratori servizi={servizi} setServizi={setServizi} driver={driver} clienti={clienti} setSpese={setSpese} onVai={id=>{setPage(id);window.scrollTo(0,0);}}/>}
      {page==="spese"&&<Spese spese={spF} setSpese={setSpese} driver={driver} anno={anno}/>}
      {page==="preventivi"&&<Preventivi refreshTick={refreshTick} onCreaServizio={daPreventivoAServizio} clienti={clienti}/>}
      {page==="clienti"&&<Clienti clienti={clienti} setClienti={setClienti} servizi={servizi}/>}
      {page==="driver"&&<Driver driver={driver} setDriver={setDriver}/>}
      {page==="report"&&<Report servizi={srvFisc} spese={spF} clienti={clienti} driver={driver} anno={anno}/>}
  </>;
  const annoRif=anno==="tutti"?String(new Date().getFullYear()):anno;
  const annoPrec=String(+annoRif-1);
  const oggiISO=today();
  const finoA=annoRif===oggiISO.slice(0,4)?annoPrec+oggiISO.slice(4):annoPrec+"-12-31";
  const srvConto=servizi.filter(x=>x.affido!=="commissione");
  const incAnno=srvConto.filter(x=>x.dataPagamento&&x.data&&x.data.startsWith(annoRif)).reduce((a,x)=>a+prezzoLordo(x),0);
  const incPrec=srvConto.filter(x=>x.dataPagamento&&x.data&&x.data.startsWith(annoPrec)&&x.data<=finoA).reduce((a,x)=>a+prezzoLordo(x),0);
  const varPerc=incPrec>0?Math.round((incAnno/incPrec-1)*100):null;
  const archi=incPrec>0?Math.min(100,Math.round(incAnno/incPrec*89)):(incAnno>0?100:0);
  const adesso=oggiISO+"T"+new Date().toTimeString().slice(0,5);
  const prossimo=servizi.filter(x=>x.data&&x.ora&&(x.data+"T"+x.ora)>=adesso).sort((a,b)=>(a.data+a.ora).localeCompare(b.data+b.ora))[0];
  const daIncTot=srvFisc.filter(x=>!x.dataPagamento).reduce((a,x)=>a+prezzoLordo(x),0);
  const oggiLista=servizi.filter(x=>x.data===oggiISO&&x.ora).sort((a,b)=>a.ora.localeCompare(b.ora));
  const largoL=latoAperto||latoHover;
  const vai3=id=>{setPage(id);};
  const CSS3D=".gl{background:linear-gradient(180deg,color-mix(in srgb,var(--b2c2319,#2c2319) 74%,transparent),color-mix(in srgb,var(--b16120d,#16120d) 66%,transparent));backdrop-filter:blur(26px) saturate(150%);-webkit-backdrop-filter:blur(26px) saturate(150%);border:1px solid color-mix(in srgb,var(--lffe2aa,#ffe2aa) 10%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--lffecc8,#ffecc8) 16%,transparent),inset 1px 0 0 color-mix(in srgb,var(--lffecc8,#ffecc8) 5%,transparent),inset -1px 0 0 color-mix(in srgb,var(--l000000,#000000) 25%,transparent),0 34px 70px color-mix(in srgb,var(--l000000,#000000) 60%,transparent),0 10px 22px color-mix(in srgb,var(--l000000,#000000) 40%,transparent);border-radius:26px}"
   +".p3{transition:transform 500ms cubic-bezier(0.32,0.72,0,1)}.lato{transition:width 380ms cubic-bezier(0.32,0.72,0,1)}"
   +".sb{transition:transform 100ms ease-out,background 180ms ease,color 180ms ease}.sb:active{transform:scale(0.96)}.sb .sbi,.sb .sbt{transition:transform 200ms cubic-bezier(0.32,0.72,0,1)}.sb .sbt{transform-origin:left center}"
   +"@media (hover:hover){.sb:not(.att):not(.sbn):hover{background:color-mix(in srgb,var(--bd6b46a,#d6b46a) 13%,transparent)!important;color:var(--tf2d998,#f2d998)!important}.sb:hover .sbi{transform:scale(1.4)}.sb:hover + .sb .sbi,.sb:has(+ .sb:hover) .sbi{transform:scale(1.18)}.sb:hover .sbt{transform:translateX(4px) scale(1.16)}.sb:hover + .sb .sbt,.sb:has(+ .sb:hover) .sbt{transform:translateX(2px) scale(1.07)}.pr:hover{background:color-mix(in srgb,var(--bd6b46a,#d6b46a) 10%,transparent)}}"
   +"@keyframes pg3d{from{opacity:0;transform:translateY(12px) scale(0.99)}}.pg3d{animation:pg3d 420ms cubic-bezier(0.32,0.72,0,1) backwards}"
   +"@media (prefers-reduced-motion: reduce){.p3,.lato,.sb,.sb .sbi,.sb .sbt{transition:none}.sb:active,.sb .sbi,.sb .sbt{transform:none!important}.pg3d{animation:none}}"
   +"@media (prefers-reduced-transparency: reduce){.gl{background:var(--b262019,#262019);backdrop-filter:none;-webkit-backdrop-filter:none}}";
  const voce3={width:"100%",height:44,flex:"none",display:"flex",alignItems:"center",gap:12,padding:"0 13px",boxSizing:"border-box",border:"none",borderRadius:14,cursor:"pointer",fontFamily:"inherit",fontSize:15,textAlign:"left",whiteSpace:"nowrap",position:"relative"};
  const ctl={height:34,padding:"0 12px",borderRadius:11,border:"1px solid color-mix(in srgb,var(--lffe2aa,#ffe2aa) 12%,transparent)",background:"color-mix(in srgb,var(--bffecc8,#ffecc8) 5%,transparent)",color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:6};
  const mostraDestra=false;
  const tiltOn=!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const muovi=e=>{if(!tiltOn||e.pointerType!=="mouse"||!rif3D.current)return;const x=e.clientX/window.innerWidth-0.5,y=e.clientY/window.innerHeight-0.5;rif3D.current.style.setProperty("--tx",(-y*3).toFixed(2)+"deg");rif3D.current.style.setProperty("--ty",(x*4).toFixed(2)+"deg");};
  const ferma=()=>{if(rif3D.current){rif3D.current.style.setProperty("--tx","0deg");rif3D.current.style.setProperty("--ty","0deg");}};
  const sezione=(titolo,destraTxt,corpo,extra)=><section className="gl" style={{padding:"16px 18px",...(extra||{})}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8}}><h2 style={{margin:0,fontSize:15,fontWeight:600,color:"var(--tf2efe8,#f2efe8)"}}>{titolo}</h2>{destraTxt&&<span style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{destraTxt}</span>}</div>{corpo}</section>;
  if(!loaded)return <div style={{...S.pg,display:"flex",alignItems:"center",justifyContent:"center",color:"var(--ta39a8a,#a39a8a)",fontFamily:"Georgia,serif"}}>Caricamento...</div>;


  if(!isPhone)return <div ref={rif3D} onPointerMove={muovi} onPointerLeave={ferma} style={{position:"fixed",inset:0,overflow:"hidden",color:"var(--tf2efe8,#f2efe8)",fontFamily:"system-ui,-apple-system,'Segoe UI',sans-serif",background:"radial-gradient(45% 40% at 22% 18%,color-mix(in srgb,var(--bb07a34,#b07a34) 26%,transparent) 0%,color-mix(in srgb,var(--bb07a34,#b07a34) 0%,transparent) 70%),radial-gradient(40% 45% at 82% 78%,color-mix(in srgb,var(--b78542c,#78542c) 22%,transparent) 0%,color-mix(in srgb,var(--b78542c,#78542c) 0%,transparent) 70%),linear-gradient(180deg,var(--b1c1611,#1c1611) 0%,var(--b100d0b,#100d0b) 100%)"}}>
    <style>{CSS3D}</style>
    <div style={{position:"absolute",inset:0,padding:"22px 24px",boxSizing:"border-box",display:"flex",gap:20}}>
      <div className="lato" style={{position:"relative",flex:"none",width:latoAperto?226:72,zIndex:20}}>
        <nav className="gl p3 lato" aria-label="Menu" onPointerEnter={e=>{if(e.pointerType==="mouse"&&!latoAperto)setLatoHover(true);}} onPointerLeave={()=>setLatoHover(false)} style={{position:"absolute",top:0,left:0,bottom:0,width:largoL?226:72,boxSizing:"border-box",padding:"16px 10px",display:"flex",flexDirection:"column",gap:4,overflowX:"hidden",overflowY:"auto",transformOrigin:"right center",transform:"perspective(1600px) rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg))"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,height:48,flex:"none",padding:"0 6px",marginBottom:6}}>
            <img src={logoBDT} alt="BDT" style={{height:34,width:"auto",flex:"none"}}/>
            {largoL&&<span style={{whiteSpace:"nowrap",fontFamily:"Georgia,serif",fontSize:15,fontWeight:700,backgroundImage:"linear-gradient(180deg,var(--bf8e9b6,#f8e9b6) 0%,var(--be0b84e,#e0b84e) 40%,var(--bc08f22,#c08f22) 70%,var(--b8a6212,#8a6212) 100%)",WebkitBackgroundClip:"text",backgroundClip:"text",WebkitTextFillColor:"transparent"}}>BDT Gestionale</span>}
          </div>
          {NAV.map(n=>{const att=page===n.id;return <button key={n.id} className={"sb"+(att?" att":"")} onClick={()=>vai3(n.id)} aria-label={n.l} aria-current={att?"page":undefined} title={largoL?undefined:n.l} style={{...voce3,background:att?"linear-gradient(180deg,var(--bf7dc9e,#f7dc9e),var(--bdcb767,#dcb767))":"none",color:att?"var(--t0e0b08,#0e0b08)":"var(--te6e0d4,#e6e0d4)",fontWeight:att?700:400,boxShadow:att?"0 6px 16px color-mix(in srgb,var(--ld6b46a,#d6b46a) 35%,transparent), inset 0 1px 0 color-mix(in srgb,var(--lffffff,#ffffff) 35%,transparent)":"none"}}>
            <span className="sbi" style={{display:"flex",flex:"none",position:"relative"}}><Ic n={n.i} z={21}/>{n.badge>0&&<span style={{position:"absolute",top:-6,left:13,minWidth:16,height:16,boxSizing:"border-box",padding:"0 4px",borderRadius:8,background:"var(--bd9634b,#d9634b)",color:"var(--tffffff,#ffffff)",fontSize:10,fontWeight:700,lineHeight:"16px",textAlign:"center"}}>{n.badge}</span>}</span>
            {largoL&&<span className="sbt" style={{flex:1,overflow:"hidden",textOverflow:"ellipsis"}}>{n.l}</span>}
          </button>;})}
          <div style={{flex:1,minHeight:10}}/>
          <div style={{height:1,flex:"none",background:"color-mix(in srgb,var(--bffe2aa,#ffe2aa) 8%,transparent)",margin:"6px 6px"}}/>
          <button className="sb" onClick={()=>supa.auth.signOut()} aria-label="Esci" title={largoL?undefined:"Esci"} style={{...voce3,background:"none",color:"var(--te8826b,#e8826b)"}}>
            <svg className="sbi" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flex:"none"}}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
            {largoL&&<span className="sbt">Esci</span>}
          </button>
          <button className="sb sbn" onClick={()=>{setLatoAperto(v=>!v);setLatoHover(false);}} aria-label={latoAperto?"Chiudi barra":"Tieni aperta la barra"} style={{...voce3,background:"color-mix(in srgb,var(--bffecc8,#ffecc8) 6%,transparent)",color:"var(--ta39a8a,#a39a8a)",fontSize:13}}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flex:"none"}}><path d={latoAperto?"M15 18l-6-6 6-6":"M9 18l6-6-6-6"}/></svg>
            {largoL&&<span>{latoAperto?"Chiudi barra":"Tieni aperta"}</span>}
          </button>
        </nav>
      </div>
      <main style={{flex:1,minWidth:0,boxSizing:"border-box",padding:"18px 22px 0",display:"flex",flexDirection:"column",gap:12,position:"relative",borderRadius:26,transition:"transform 500ms cubic-bezier(0.32,0.72,0,1)",transform:"perspective(2200px) rotateX(calc(var(--tx,0deg) * 0.4)) rotateY(calc(var(--ty,0deg) * 0.4))"}}>
        <div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:0,borderRadius:26,background:"linear-gradient(180deg,var(--b231c15,#231c15),var(--b17130f,#17130f))",border:"1px solid color-mix(in srgb,var(--lffe2aa,#ffe2aa) 10%,transparent)",boxShadow:"inset 0 1px 0 color-mix(in srgb,var(--lffecc8,#ffecc8) 14%,transparent),0 34px 70px color-mix(in srgb,var(--l000000,#000000) 60%,transparent),0 10px 22px color-mix(in srgb,var(--l000000,#000000) 40%,transparent)"}}/>
        <div style={{position:"relative",zIndex:1,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",flex:"none"}}>
          <div style={{fontSize:13,color:"var(--ta39a8a,#a39a8a)",textTransform:"capitalize"}}>{new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})} · Anno {anno==="tutti"?"tutti":anno}</div>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            {saveStatus&&<span style={{fontSize:12,color:saveStatus.includes("Errore")?"var(--te8826b,#e8826b)":"var(--t7fc99a,#7fc99a)"}}>{saveStatus}</span>}
            {alerts.length>0&&<button onClick={()=>vai3("driver")} style={{...ctl,color:"var(--te8826b,#e8826b)",borderColor:"color-mix(in srgb,var(--ld9634b,#d9634b) 53%,transparent)",background:"color-mix(in srgb,var(--b7a2e1e,#7a2e1e) 20%,transparent)"}}><Ic n="wrn" z={13}/>{alerts.length} scadenz{alerts.length===1?"a":"e"}</button>}
            <div style={{...ctl,cursor:"default",gap:4}}><span style={{color:"var(--ta39a8a,#a39a8a)",fontSize:12}}>Anno</span>
              <select value={anno} onChange={e=>setAnno(e.target.value)} style={{background:"transparent",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,fontWeight:700,cursor:"pointer",outline:"none",fontFamily:"Georgia,serif"}}><option value="tutti">Tutti</option>{anni.map(a=><option key={a} value={a}>{a}</option>)}</select></div>
            <button onClick={refreshData} style={ctl}>⟳ Aggiorna</button>
            <button onClick={()=>setImpAperte(true)} aria-label="Impostazioni" style={{...ctl,fontSize:15,padding:"0 10px"}}>⚙️</button>
            <button onClick={exportBk} style={{...ctl,color:"var(--t7fc99a,#7fc99a)"}}>Backup</button>
            <button onClick={importBk} style={ctl}>Ripristina</button>
            <button onClick={()=>{setBozzaServizio({});setPage("servizi");}} style={{...ctl,border:"none",background:"var(--bf0cc7c,#f0cc7c)",color:"var(--t0e0b08,#0e0b08)",fontWeight:700,fontSize:14,padding:"0 14px",boxShadow:"0 6px 16px color-mix(in srgb,var(--ld6b46a,#d6b46a) 30%,transparent)"}}>+ Nuovo servizio</button>
          </div>
        </div>
        <div key={page} className="pg3d" style={{position:"relative",zIndex:1,flex:1,minHeight:0,overflowY:"auto",paddingBottom:24}}>{contenuto}</div>
      </main>
      {mostraDestra&&<aside className="p3" style={{flex:"none",width:262,display:"flex",flexDirection:"column",gap:16,transformOrigin:"left center",transform:"perspective(1600px) rotateX(var(--tx,0deg)) rotateY(calc(-14deg + var(--ty,0deg))) translateZ(-10px)"}}>
        {sezione("Incassato "+annoRif,"vs "+annoPrec,<div style={{position:"relative",width:200,height:110,margin:"12px auto 0"}}>
          <svg width="200" height="110" viewBox="0 0 200 110" role="img" aria-label={"Incassato "+annoRif}>
            <path d="M15 100 A85 85 0 0 1 185 100" fill="none" className="g-ax" strokeWidth="14" strokeLinecap="round"/>
            {archi>0&&<path d="M15 100 A85 85 0 0 1 185 100" fill="none" className="g-oro" strokeWidth="14" strokeLinecap="round" pathLength="100" strokeDasharray={archi+" 100"} style={{filter:"drop-shadow(0 0 6px rgba(214,180,106,0.5))"}}/>}
          </svg>
          <div style={{position:"absolute",left:0,right:0,bottom:2,textAlign:"center"}}><div style={{fontSize:22,fontWeight:700,fontVariantNumeric:"tabular-nums"}}>{fmt(incAnno)}</div><div style={{fontSize:12,color:varPerc===null?"var(--ta39a8a,#a39a8a)":varPerc>=0?"var(--t7fc99a,#7fc99a)":"var(--te8826b,#e8826b)"}}>{varPerc===null?"nessun dato "+annoPrec:(varPerc>=0?"+":"")+varPerc+"% · "+annoPrec+": "+fmt(incPrec)}</div></div>
        </div>)}
        <section className="gl" style={{padding:"16px 18px"}}>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:1.2,textTransform:"uppercase",color:"var(--ta39a8a,#a39a8a)"}}>Prossimo servizio</div>
          {prossimo?<div className="pr" onClick={()=>{setApriServizioId(prossimo.id);setPage("servizi");}} style={{cursor:"pointer",borderRadius:10,margin:"4px -6px 0",padding:"2px 6px"}}>
            <div style={{fontSize:22,fontWeight:700,color:"var(--tf0cc7c,#f0cc7c)"}}>{prossimo.ora}{prossimo.data!==oggiISO&&<span style={{fontSize:13,fontWeight:500,color:"var(--ta39a8a,#a39a8a)"}}> · {fmtD?fmtD(prossimo.data):prossimo.data}</span>}</div>
            <div style={{fontSize:13,color:"var(--te6e0d4,#e6e0d4)"}}>{prossimo.nomeUtente||"—"}{clienti.find(c=>c.id===prossimo.committenteId)?" · "+clienti.find(c=>c.id===prossimo.committenteId).nome:""}</div>
            <div style={{fontSize:12,color:"var(--ta39a8a,#a39a8a)"}}>{[prossimo.pickup,prossimo.dropoff].filter(Boolean).join(" → ")}</div>
          </div>:<div style={{fontSize:13,color:"var(--t8c877c,#8c877c)",marginTop:6}}>Nessun servizio in programma</div>}
          <div style={{height:1,background:"color-mix(in srgb,var(--bffe2aa,#ffe2aa) 8%,transparent)",margin:"12px 0"}}/>
          <div className="pr" onClick={()=>setPage("dapagare")} style={{display:"flex",justifyContent:"space-between",fontSize:13,cursor:"pointer",borderRadius:8,margin:"0 -6px",padding:"4px 6px"}}><span style={{color:"var(--ta39a8a,#a39a8a)"}}>Da incassare</span><span style={{color:"var(--te8826b,#e8826b)",fontWeight:700,fontVariantNumeric:"tabular-nums"}}>{fmt(daIncTot)}</span></div>
        </section>
        {sezione("Oggi",oggiLista.length?String(oggiLista.length):"",<div style={{display:"flex",flexDirection:"column",gap:2,marginTop:8,overflowY:"auto",minHeight:0,flex:1}}>
          {oggiLista.length===0&&<div style={{fontSize:13,color:"var(--t8c877c,#8c877c)"}}>Nessun servizio oggi</div>}
          {oggiLista.map(x=><div key={x.id} className="pr" onClick={()=>{setApriServizioId(x.id);setPage("servizi");}} style={{display:"flex",alignItems:"center",gap:10,padding:"6px",borderRadius:10,cursor:"pointer"}}>
            <span style={{width:8,height:8,borderRadius:4,background:dcol(x.driverId,driver),flex:"none"}}/>
            <span style={{fontWeight:700,color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,fontVariantNumeric:"tabular-nums"}}>{x.ora}</span>
            <span style={{flex:1,minWidth:0,fontSize:13,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{x.nomeUtente||x.pickup||x.id}</span>
          </div>)}
          <div style={{flex:1}}/>
          {alerts.length>0&&<div className="pr" onClick={()=>vai3("driver")} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 10px",borderRadius:12,background:"color-mix(in srgb,var(--b7a2e1e,#7a2e1e) 20%,transparent)",border:"1px solid color-mix(in srgb,var(--ld9634b,#d9634b) 40%,transparent)",fontSize:13,color:"var(--te8826b,#e8826b)",cursor:"pointer",marginTop:8}}><span style={{width:8,height:8,borderRadius:"50%",background:"var(--be8826b,#e8826b)",flex:"none"}}/>{alerts.length} {alerts.length===1?"autista con scadenze":"autisti con scadenze"}</div>}
        </div>,{flex:1,minHeight:0,display:"flex",flexDirection:"column"})}
      </aside>}
    </div>
    {impAperte&&<Impostazioni regole={regole} setRegole={setRegole} sugg={sugg} setSugg={v=>{IMPOST.suggerimenti=v;setSugg(v);}} onClose={()=>setImpAperte(false)}/>}
  </div>;

  return <div style={S.pg}>
    <div style={S.hdr}>
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"11px 0"}}>
        <img src={logoBDT} alt="BDT" style={{height:46,width:"auto",display:"block"}}/>
        <div>
          <div style={{fontFamily:"Georgia,serif",fontSize:15,fontWeight:700,letterSpacing:0.5,backgroundImage:"linear-gradient(180deg,var(--bf8e9b6,#f8e9b6) 0%,var(--be0b84e,#e0b84e) 40%,var(--bc08f22,#c08f22) 70%,var(--b8a6212,#8a6212) 100%)",WebkitBackgroundClip:"text",backgroundClip:"text",WebkitTextFillColor:"transparent",display:"inline-block"}}>BDT Gestionale</div>
          <div style={{color:"var(--tf0f2f5,#f0f2f5)",fontSize:10,letterSpacing:2,textTransform:"uppercase",textShadow:"0 1px 2px var(--l000000,#000000),0 0 3px #0008"}}>Noleggio Con Conducente</div>
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6,padding:"8px 0",flexWrap:"wrap"}}>
        {saveStatus&&<span style={{fontSize:11,color:saveStatus.includes("Errore")?"var(--te8826b,#e8826b)":"var(--t7fc99a,#7fc99a)",background:"var(--b262019,#262019)",border:"1px solid var(--l2e271e,#2e271e)",borderRadius:6,padding:"3px 10px"}}>{saveStatus}</span>}
        <button onClick={refreshData} style={{fontSize:11,color:"var(--tf0cc7c,#f0cc7c)",background:"var(--b262019,#262019)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 20%,transparent)",borderRadius:6,padding:"3px 10px",cursor:"pointer"}}>⟳ Aggiorna</button>
        <button onClick={()=>setImpAperte(true)} aria-label="Impostazioni" style={{fontSize:15,lineHeight:1,color:"var(--tf0cc7c,#f0cc7c)",background:"var(--b262019,#262019)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 20%,transparent)",borderRadius:6,padding:"3px 9px",cursor:"pointer"}}>⚙️</button>
        {alerts.length>0&&<div style={{display:"flex",alignItems:"center",gap:5,background:"color-mix(in srgb,var(--b7a2e1e,#7a2e1e) 20%,transparent)",border:"1px solid var(--ld9634b,#d9634b)",borderRadius:6,padding:"4px 10px"}}><Ic n="wrn" z={13}/><span style={{color:"var(--te8826b,#e8826b)",fontSize:11}}>{alerts.length} scadenza critica</span></div>}
        <div style={{display:"flex",alignItems:"center",gap:5,background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 20%,transparent)",borderRadius:6,padding:"3px 10px"}}>
          <span style={{color:"var(--ta39a8a,#a39a8a)",fontSize:11}}>Anno:</span>
          <select value={anno} onChange={e=>setAnno(e.target.value)} style={{background:"transparent",border:"none",color:"var(--tf0cc7c,#f0cc7c)",fontSize:13,fontWeight:700,cursor:"pointer",outline:"none",fontFamily:"Georgia,serif"}}>
            <option value="tutti">Tutti</option>
            {anni.map(a=><option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <button onClick={exportBk} style={{background:"var(--b13221a,#13221a)",border:"1px solid color-mix(in srgb,var(--l5fae7e,#5fae7e) 33%,transparent)",borderRadius:6,color:"var(--t7fc99a,#7fc99a)",padding:"5px 10px",cursor:"pointer",fontSize:12}}>Backup</button>
        <button onClick={importBk} style={{background:"var(--b2a231c,#2a231c)",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 33%,transparent)",borderRadius:6,color:"var(--tf0cc7c,#f0cc7c)",padding:"5px 10px",cursor:"pointer",fontSize:12}}>Ripristina</button>
      </div>
    </div>
    {anno!=="tutti"&&<div style={{background:"var(--b1a1410,#1a1410)",borderBottom:"1px solid var(--l2e271e,#2e271e)",padding:"5px 14px",display:"flex",alignItems:"center",gap:8}}>
      <span style={{color:"var(--tf0cc7c,#f0cc7c)",fontSize:12}}>Anno {anno}</span>
      <button onClick={()=>setAnno("tutti")} style={{marginLeft:"auto",background:"none",border:"1px solid color-mix(in srgb,var(--lf0cc7c,#f0cc7c) 27%,transparent)",borderRadius:4,color:"var(--tf0cc7c,#f0cc7c)",fontSize:11,padding:"1px 8px",cursor:"pointer"}}>Mostra tutti</button>
    </div>}
    {!isPhone&&<div style={{...S.nav,justifyContent:"space-between"}}>
      <div style={{display:"flex",overflowX:"auto"}}>
      {NAV.map(n=><button key={n.id} onClick={()=>setPage(n.id)} style={{background:"none",border:"none",borderBottom:"2px solid "+(page===n.id?"var(--lf0cc7c,#f0cc7c)":"transparent"),color:page===n.id?"var(--tffffff,#ffffff)":"var(--tb5ac9c,#b5ac9c)",fontWeight:page===n.id?700:400,padding:"9px 11px",cursor:"pointer",display:"flex",alignItems:"center",gap:5,fontSize:15,whiteSpace:"nowrap"}}>
        <Ic n={n.i} z={13}/>{n.l}
        {n.badge>0&&<span style={{background:"var(--bd9634b,#d9634b)",color:"white",borderRadius:10,padding:"1px 5px",fontSize:10,fontWeight:700}}>{n.badge}</span>}
      </button>)}
      </div>
      <button onClick={()=>supa.auth.signOut()} style={{background:"none",border:"none",color:"var(--t8c877c,#8c877c)",fontSize:12,cursor:"pointer",padding:"9px 11px",whiteSpace:"nowrap",flexShrink:0}}>Esci</button>
    </div>}
    <div style={{...S.cnt,paddingBottom:isPhone?"calc(110px + env(safe-area-inset-bottom))":18}}>
      {contenuto}
    </div>
    {impAperte&&<Impostazioni regole={regole} setRegole={setRegole} sugg={sugg} setSugg={v=>{IMPOST.suggerimenti=v;setSugg(v);}} onClose={()=>setImpAperte(false)}/>}
    {isPhone&&(()=>{
      const rm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const ALTRO=NAV.filter(n=>!["servizi","calendario","dapagare"].includes(n.id));
      const inAltro=altroAperto||ALTRO.some(n=>n.id===page);
      const vai=id=>{setAltroAperto(false);setPage(id);window.scrollTo(0,0);};
      const dots="M5 12h.01 M12 12h.01 M19 12h.01";
      const tab=(id,l,icona,badge,attivo,onClick,dPath)=><button key={id} className="tb" onClick={onClick} aria-label={l} aria-current={attivo?"page":undefined} style={{flex:1,minWidth:0,border:"none",background:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,padding:0,color:attivo?"var(--tf0cc7c,#f0cc7c)":"var(--ta39a8a,#a39a8a)",WebkitTapHighlightColor:"transparent"}}>
        <span style={{position:"relative",display:"flex"}}>
          {dPath?<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d={dPath}/></svg>:<Ic n={icona} z={24}/>}
          {badge>0&&<span style={{position:"absolute",top:-5,left:14,minWidth:16,height:16,boxSizing:"border-box",padding:"0 4px",borderRadius:8,background:"var(--bd9634b,#d9634b)",color:"var(--tffffff,#ffffff)",fontSize:10,fontWeight:700,lineHeight:"16px",textAlign:"center"}}>{badge}</span>}
        </span>
        <span style={{fontSize:11,fontWeight:attivo?700:500}}>{l}</span>
      </button>;
      return <>
        <style>{".tb{transition:transform 100ms ease-out}.tb:active{transform:scale(0.94)}@media (prefers-reduced-motion: reduce){.tb{transition:none}.tb:active{transform:none}}"}</style>
        <div onClick={()=>setAltroAperto(false)} style={{position:"fixed",inset:0,zIndex:880,background:"color-mix(in srgb,var(--b000000,#000000) 55%,transparent)",opacity:altroAperto?1:0,pointerEvents:altroAperto?"auto":"none",transition:rm?"none":"opacity 300ms ease"}}/>
        <div role="dialog" aria-label="Altro" aria-hidden={!altroAperto} style={{position:"fixed",left:0,right:0,bottom:0,zIndex:890,boxSizing:"border-box",padding:"8px 14px calc(76px + env(safe-area-inset-bottom))",background:"var(--b262019,#262019)",borderTop:"1px solid var(--l3a3020,#3a3020)",borderRadius:"20px 20px 0 0",transform:altroAperto?"translateY(0)":"translateY(105%)",visibility:altroAperto?"visible":"hidden",transition:rm?"none":"transform 380ms cubic-bezier(0.32,0.72,0,1), visibility 0s linear "+(altroAperto?"0ms":"380ms")}}>
          <div style={{width:36,height:5,borderRadius:3,background:"color-mix(in srgb,var(--bffffff,#ffffff) 25%,transparent)",margin:"0 auto 10px"}}/>
          <div style={{fontSize:22,fontWeight:700,letterSpacing:-0.3,padding:"0 8px 6px",color:"var(--tf2efe8,#f2efe8)"}}>Altro</div>
          {ALTRO.map(n=><button key={n.id} onClick={()=>vai(n.id)} style={{width:"100%",height:50,display:"flex",alignItems:"center",gap:14,padding:"0 8px",border:"none",borderRadius:10,background:page===n.id?"color-mix(in srgb,var(--bd6b46a,#d6b46a) 14%,transparent)":"none",color:page===n.id?"var(--tf0cc7c,#f0cc7c)":"var(--tf2efe8,#f2efe8)",fontSize:17,cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
            <span style={{color:"var(--tf0cc7c,#f0cc7c)",display:"flex"}}><Ic n={n.i} z={22}/></span>
            <span style={{flex:1}}>{n.l}</span>
            {n.badge>0&&<span style={{minWidth:18,height:18,boxSizing:"border-box",padding:"0 5px",borderRadius:9,background:"var(--bd9634b,#d9634b)",color:"var(--tffffff,#ffffff)",fontSize:11,fontWeight:700,lineHeight:"18px",textAlign:"center"}}>{n.badge}</span>}
            <span style={{color:"var(--ta39a8a,#a39a8a)",fontSize:20}}>›</span>
          </button>)}
          <div style={{height:1,background:"var(--b2e271e,#2e271e)",margin:"6px 8px"}}/>
          <button onClick={()=>supa.auth.signOut()} style={{width:"100%",height:50,display:"flex",alignItems:"center",gap:14,padding:"0 8px",border:"none",background:"none",color:"var(--te8826b,#e8826b)",fontSize:17,cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>Esci</button>
        </div>
        {!kbAperta&&<nav style={{position:"fixed",left:0,right:0,bottom:0,zIndex:900,height:"calc(64px + env(safe-area-inset-bottom))",paddingBottom:"env(safe-area-inset-bottom)",boxSizing:"border-box",display:"flex",alignItems:"center",background:"color-mix(in srgb,var(--b15110d,#15110d) 82%,transparent)",WebkitBackdropFilter:"blur(24px) saturate(180%)",backdropFilter:"blur(24px) saturate(180%)",borderTop:"1px solid color-mix(in srgb,var(--lffffff,#ffffff) 8%,transparent)"}}>
          {tab("servizi","Servizi","list",0,!inAltro&&page==="servizi",()=>vai("servizi"))}
          {tab("calendario","Calendario","cal",0,!inAltro&&page==="calendario",()=>vai("calendario"))}
          <div style={{flex:1,display:"flex",justifyContent:"center"}}><button className="tb" aria-label="Nuovo servizio" onClick={()=>{setAltroAperto(false);setBozzaServizio({});setPage("servizi");}} style={{width:52,height:52,marginTop:-14,borderRadius:26,border:"none",background:"var(--bf0cc7c,#f0cc7c)",color:"var(--t0e0b08,#0e0b08)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:"0 6px 18px color-mix(in srgb,var(--ld6b46a,#d6b46a) 35%,transparent)"}}><Ic n="pls" z={26}/></button></div>
          {tab("dapagare","Da Pagare","clk",daPagare,!inAltro&&page==="dapagare",()=>vai("dapagare"))}
          {tab("altro","Altro",null,alerts.length,inAltro,()=>setAltroAperto(v=>!v),dots)}
        </nav>}
      </>;
    })()}
  </div>;
}
