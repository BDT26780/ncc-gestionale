import React,{useState,useMemo} from "react";
import {fmt,prezzoLordo,today} from "./shared.jsx";

// ── GRAFICI FISCALITÀ: solo lettura, non cambiano nessun calcolo ─────────────
const MESI=["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
const COL_MET={contanti:"#7FC99A",bonifico:"#D6B46A",carta:"#6FA8DC",mypos:"#B48CE0",paypal:"#E8826B"};
const NOME_MET={contanti:"Contanti",bonifico:"Bonifico",carta:"Carta",mypos:"myPOS",paypal:"PayPal"};
const box={background:"#16120e",border:"1px solid #2e271e",borderRadius:18,padding:"16px 18px",boxShadow:"0 10px 30px rgba(0,0,0,0.35)",minWidth:0};
const tit={fontSize:15,fontWeight:600,color:"#f2efe8",margin:0};
const sub={fontSize:12,color:"#a39a8a"};
const k=v=>v>=1000?(Math.round(v/100)/10).toString().replace(".",",")+"k":Math.round(v).toString();

export default function Grafici({servizi,tutti,clienti,anno}){
  const [hm,setHm]=useState(null);
  const [hd,setHd]=useState(null);
  const A=anno==="tutti"?String(new Date().getFullYear()):anno;
  const P=String(+A-1);
  const oggi=today();
  const d=useMemo(()=>{
    const delAnno=tutti.filter(s=>s.affido!=="commissione"&&s.data&&s.data.startsWith(A));
    const mesi=MESI.map((_,i)=>({inc:0,da:0}));
    delAnno.forEach(s=>{const m=+s.data.slice(5,7)-1;if(m<0||m>11)return;const v=prezzoLordo(s);if(s.dataPagamento)mesi[m].inc+=v;else if(s.data<=oggi)mesi[m].da+=v;});
    const cum=(y)=>{const r=Array(12).fill(0);tutti.filter(s=>s.affido!=="commissione"&&s.dataPagamento&&s.data&&s.data.startsWith(y)).forEach(s=>{r[+s.data.slice(5,7)-1]+=prezzoLordo(s);});let t=0;return r.map(v=>t+=v);};
    const met={};delAnno.filter(s=>s.dataPagamento).forEach(s=>{const m=(s.metodoPagamento||"altro").toLowerCase();met[m]=(met[m]||0)+prezzoLordo(s);});
    const metodi=Object.entries(met).sort((a,b)=>b[1]-a[1]);
    const deb={};servizi.filter(s=>!s.dataPagamento&&s.data&&s.data<=oggi).forEach(s=>{const c=clienti.find(x=>x.id===s.committenteId);const n=c?c.nome:"Senza committente";deb[n]=(deb[n]||0)+prezzoLordo(s);});
    const debitori=Object.entries(deb).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const pagati=delAnno.filter(s=>s.dataPagamento);
    const giorni=pagati.map(s=>(new Date(s.dataPagamento)-new Date(s.data))/864e5).filter(g=>g>=0&&g<400);
    const gMed=giorni.length?Math.round(giorni.reduce((a,b)=>a+b,0)/giorni.length):null;
    const totInc=pagati.reduce((a,s)=>a+prezzoLordo(s),0);
    return {mesi,cA:cum(A),cP:cum(P),metodi,debitori,gMed,totInc,media:pagati.length?totInc/pagati.length:0,n:delAnno.length};
  },[servizi,tutti,clienti,A,oggi]);

  // barre mensili
  const W=560,H=190,pad=26,maxM=Math.max(1,...d.mesi.map(m=>m.inc+m.da));
  const bw=(W-pad)/12;
  // torta metodi
  const totMet=d.metodi.reduce((a,x)=>a+x[1],0);
  let ang=-Math.PI/2;
  const fette=d.metodi.map(([m,v])=>{const a0=ang,a1=ang+(totMet?v/totMet*2*Math.PI:0);ang=a1;return {m,v,a0,a1};});
  const arco=(a0,a1,r,R)=>{if(a1-a0>=2*Math.PI-1e-6)a1=a0+2*Math.PI-1e-4;const L=a1-a0>Math.PI?1:0;const p=(a,rr)=>[90+rr*Math.cos(a),90+rr*Math.sin(a)];const[x0,y0]=p(a0,R),[x1,y1]=p(a1,R),[x2,y2]=p(a1,r),[x3,y3]=p(a0,r);return `M${x0} ${y0}A${R} ${R} 0 ${L} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${L} 0 ${x3} ${y3}Z`;};
  // linee anno vs anno
  const LW=560,LH=170,maxL=Math.max(1,...d.cA,...d.cP);
  const pt=(arr,fino)=>arr.slice(0,fino).map((v,i)=>(i*(LW-20)/11+10)+","+(LH-10-v/maxL*(LH-30))).join(" ");
  const meseOra=A===oggi.slice(0,4)?+oggi.slice(5,7):12;
  const maxD=Math.max(1,...d.debitori.map(x=>x[1]));

  return <div style={{marginBottom:18}}>
    <style>{"@keyframes gcr{from{transform:scaleY(0)}}.gbar{transform-box:fill-box;transform-origin:bottom;animation:gcr 600ms cubic-bezier(0.32,0.72,0,1) both}.g2{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}@media (min-width:900px){.g2{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (prefers-reduced-motion: reduce){.gbar{animation:none}}"}</style>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12,marginBottom:12}}>
      {[["Incassato "+A,fmt(d.totInc),"#7FC99A"],["Media a servizio",fmt(d.media),"#f2efe8"],["Giorni medi di pagamento",d.gMed===null?"—":d.gMed+" gg","#E9B949"],["Servizi "+A,String(d.n),"#d6b46a"]].map(([l,v,c])=><div key={l} style={{...box,padding:"12px 16px"}}>
        <div style={{fontSize:11,fontWeight:600,letterSpacing:1.2,textTransform:"uppercase",color:"#a39a8a"}}>{l}</div>
        <div style={{marginTop:6,fontSize:24,fontWeight:700,color:c,fontVariantNumeric:"tabular-nums"}}>{v}</div>
      </div>)}
    </div>
    <div className="g2">
      <div style={box}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8}}><h3 style={tit}>Incassato per mese</h3>
          <span style={sub}>{hm!==null?MESI[hm]+": "+fmt(d.mesi[hm].inc)+(d.mesi[hm].da?" · da incassare "+fmt(d.mesi[hm].da):""):"passa sulle barre"}</span></div>
        <svg viewBox={`0 0 ${W} ${H+20}`} style={{width:"100%",height:"auto",marginTop:8}} onMouseLeave={()=>setHm(null)}>
          {[0.5,1].map(f=><g key={f}><line x1={pad} x2={W} y1={H-f*(H-20)} y2={H-f*(H-20)} stroke="#2e271e"/><text x={0} y={H-f*(H-20)+4} fill="#8c877c" fontSize="10">{k(maxM*f)}</text></g>)}
          <line x1={pad} x2={W} y1={H} y2={H} stroke="#3a3020"/>
          {d.mesi.map((m,i)=>{const x=pad+i*bw+bw*0.18,w=bw*0.64,hI=m.inc/maxM*(H-20),hD=m.da/maxM*(H-20);return <g key={i} onMouseEnter={()=>setHm(i)} onPointerDown={()=>setHm(i)} style={{cursor:"pointer"}}>
            <rect x={pad+i*bw} y={0} width={bw} height={H} fill={hm===i?"rgba(214,180,106,0.07)":"transparent"}/>
            {hD>0&&<rect className="gbar" x={x} y={H-hI-hD} width={w} height={hD} rx="4" fill="#E8826B" opacity="0.55"/>}
            {hI>0&&<rect className="gbar" x={x} y={H-hI} width={w} height={hI} rx="4" fill="url(#gOro)"/>}
            <text x={x+w/2} y={H+15} textAnchor="middle" fill={hm===i?"#f2efe8":"#a39a8a"} fontSize="11">{MESI[i]}</text>
          </g>;})}
          <defs><linearGradient id="gOro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E7C98A"/><stop offset="1" stopColor="#B08A45"/></linearGradient></defs>
        </svg>
        <div style={{display:"flex",gap:14,fontSize:12,color:"#a39a8a",marginTop:4}}><span><span style={{display:"inline-block",width:10,height:10,borderRadius:3,background:"#D6B46A",marginRight:6}}/>Incassato</span><span><span style={{display:"inline-block",width:10,height:10,borderRadius:3,background:"#E8826B",opacity:0.6,marginRight:6}}/>Da incassare</span></div>
      </div>

      <div style={box}>
        <h3 style={tit}>Come ti pagano</h3>
        {totMet===0?<div style={{...sub,marginTop:10}}>Nessun pagamento registrato nel {A}</div>:
        <div style={{display:"flex",alignItems:"center",gap:16,marginTop:10,flexWrap:"wrap"}}>
          <svg viewBox="0 0 180 180" style={{width:170,height:170,flex:"none"}} onMouseLeave={()=>setHd(null)}>
            {fette.map((f,i)=><path key={f.m} d={arco(f.a0,f.a1,hd===i?52:56,hd===i?88:84)} fill={COL_MET[f.m]||"#a39a8a"} stroke="#16120e" strokeWidth="2" onMouseEnter={()=>setHd(i)} onPointerDown={()=>setHd(i)} style={{cursor:"pointer",transition:"d 200ms"}}/>)}
            <text x="90" y="86" textAnchor="middle" fill="#a39a8a" fontSize="11">{hd!==null?(NOME_MET[fette[hd].m]||fette[hd].m):"Totale"}</text>
            <text x="90" y="104" textAnchor="middle" fill="#f2efe8" fontSize="15" fontWeight="700">{k(hd!==null?fette[hd].v:totMet)} €</text>
          </svg>
          <div style={{flex:1,minWidth:140,display:"flex",flexDirection:"column",gap:6}}>
            {fette.map((f,i)=><div key={f.m} onMouseEnter={()=>setHd(i)} onMouseLeave={()=>setHd(null)} style={{display:"flex",alignItems:"center",gap:8,fontSize:13,opacity:hd===null||hd===i?1:0.5}}>
              <span style={{width:10,height:10,borderRadius:3,background:COL_MET[f.m]||"#a39a8a",flex:"none"}}/>
              <span style={{flex:1,color:"#e6e0d4"}}>{NOME_MET[f.m]||f.m}</span>
              <span style={{color:"#a39a8a",fontVariantNumeric:"tabular-nums"}}>{Math.round(f.v/totMet*100)}%</span>
            </div>)}
          </div>
        </div>}
      </div>

      <div style={box}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}><h3 style={tit}>{A} contro {P}</h3><span style={sub}>incassato progressivo</span></div>
        <svg viewBox={`0 0 ${LW} ${LH+18}`} style={{width:"100%",height:"auto",marginTop:8}}>
          <line x1="10" x2={LW-10} y1={LH-10} y2={LH-10} stroke="#3a3020"/>
          <polyline points={pt(d.cP,12)} fill="none" stroke="#8c877c" strokeWidth="2" strokeDasharray="5 5"/>
          <polyline points={pt(d.cA,meseOra)} fill="none" stroke="#D6B46A" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          {meseOra>0&&<circle cx={(meseOra-1)*(LW-20)/11+10} cy={LH-10-d.cA[meseOra-1]/maxL*(LH-30)} r="5" fill="#D6B46A"/>}
          {MESI.map((m,i)=>i%2===0&&<text key={m} x={i*(LW-20)/11+10} y={LH+8} textAnchor="middle" fill="#a39a8a" fontSize="11">{m}</text>)}
        </svg>
        <div style={{display:"flex",gap:14,fontSize:12,color:"#a39a8a"}}><span style={{color:"#D6B46A"}}>━ {A}: {fmt(d.cA[meseOra-1]||0)}</span><span>┅ {P}: {fmt(d.cP[meseOra-1]||0)} allo stesso mese</span></div>
      </div>

      <div style={box}>
        <h3 style={tit}>Chi ti deve soldi</h3>
        {d.debitori.length===0?<div style={{...sub,marginTop:10,color:"#7FC99A"}}>Nessuno: tutto incassato</div>:
        <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:12}}>
          {d.debitori.map(([n,v])=><div key={n}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:13}}><span style={{color:"#e6e0d4",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",marginRight:8}}>{n}</span><span style={{color:"#E8826B",fontWeight:700,fontVariantNumeric:"tabular-nums"}}>{fmt(v)}</span></div>
            <div style={{marginTop:4,height:6,borderRadius:3,background:"#2e271e"}}><div className="gbar" style={{height:6,borderRadius:3,width:Math.max(3,v/maxD*100)+"%",background:"linear-gradient(90deg,#d9634b,#E8826B)"}}/></div>
          </div>)}
        </div>}
      </div>
    </div>
  </div>;
}
