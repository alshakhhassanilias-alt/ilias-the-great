import React from "react";
import { START_YEAR, CONFEDS, CONFED_OF, KO_PHASES, bestXI, legacyScore, pairKey, scout, explain, whyTrend, createWorld,
  beginTournament, playNextRound, runFullTournament, expandYear } from "./engine.js";
import { saveWorld, storageProbeRetry, storageProbe, loadWorld, resetSave,
         exportWorldFile, importWorldFile } from "./persistence.js";

/* ============================================================ UI */
const bg="#12100d", card="#1c1813", card2="#282218", bord="#3d3426",
      gold="#e3bc4f", silver="#c0c0c0", bronze="#c98a52",
      ink="#f4ecd9", dim="#a99a82", accent="#e0604f", green="#6aa87a";

export default function App(){
  const worldRef = React.useRef(null);
  const [booted, setBooted] = React.useState(false);
  const [storageOk,setStorageOk] = React.useState(null);
  const [bootTry,setBootTry] = React.useState(0);
  const [loadError,setLoadError] = React.useState(null); // a save exists but could not be read
  const [armed,setArmed] = React.useState(false);        // reset needs a second tap
  const fileRef = React.useRef(null);
  const [toast,setToast] = React.useState(null);
  const [dlLink,setDlLink] = React.useState(null); // {href, filename} — visible tappable link fallback
  const flash = m => { setToast(m); setTimeout(()=>setToast(null), 4500); };

  /* Real file download via a data: URI anchor — this is a DIFFERENT browser code path
     from Blob object-URLs (which this sandbox blocks) and from the clipboard (unreliable
     at this size on mobile). iOS Safari honors a tapped data: anchor as a genuine
     "Download" / "Save to Files" action. No copy, no paste, no textarea. */
  const bytesToBase64 = (bytes)=>{
    let s=""; const chunk=0x8000;
    for(let i=0;i<bytes.length;i+=chunk) s+=String.fromCharCode.apply(null, bytes.subarray(i,i+chunk));
    return btoa(s);
  };
  // Native browser compression — no library, works everywhere CompressionStream exists
  // (all modern mobile Safari/Chrome). Falls back to uncompressed if the API is missing.
  const gzipText = async (text)=>{
    if (typeof CompressionStream === "undefined") return null;
    const enc = new TextEncoder().encode(text);
    const cs = new CompressionStream("gzip");
    const writer = cs.writable.getWriter();
    writer.write(enc); writer.close();
    const chunks=[]; const reader = cs.readable.getReader();
    while(true){ const {done,value} = await reader.read(); if(done) break; chunks.push(value); }
    const total = chunks.reduce((a,c)=>a+c.length,0);
    const out = new Uint8Array(total); let off=0;
    chunks.forEach(c=>{ out.set(c,off); off+=c.length; });
    return out;
  };
  const gunzipBytes = async (bytes)=>{
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    writer.write(bytes); writer.close();
    const chunks=[]; const reader = ds.readable.getReader();
    while(true){ const {done,value} = await reader.read(); if(done) break; chunks.push(value); }
    const total = chunks.reduce((a,c)=>a+c.length,0);
    const out = new Uint8Array(total); let off=0;
    chunks.forEach(c=>{ out.set(c,off); off+=c.length; });
    return new TextDecoder().decode(out);
  };
  const shipFile = async (filename, text, mime, {compress}={})=>{
    if (window.ledgerSaveFile) { flash(await window.ledgerSaveFile(filename, text)); return; } // the standalone page brings its own way to save files
    let href, actualName=filename;
    const gz = compress ? await gzipText(text) : null;
    if(gz){
      href = "data:application/gzip;base64,"+bytesToBase64(gz);
      actualName = filename+".gz";
    } else {
      href = "data:"+mime+";base64,"+btoa(unescape(encodeURIComponent(text)));
    }
    const a=document.createElement("a");
    a.href=href; a.download=actualName; a.rel="noopener";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    // some mobile browsers ignore the programmatic click silently — surface a real
    // tappable link too, so there's always a manual fallback that definitely works
    setDlLink({href, filename:actualName});
    flash(gz ? "If nothing opened, tap the download link below" : "Compression unavailable — saved uncompressed. If nothing opened, tap the link below");
  };

  const applyImport = (text)=>{
    try {
      const w2 = importWorldFile(text);
      worldRef.current = w2;
      setFeed([]); setArchiveYear(null); setCeremony(null); setTakeover(null);
      save(w2, true);
      setLoadError(null); setBooted(true);
      flash("Universe restored — welcome back to "+w2.year);
      rr();
    } catch(e){ flash("That file isn't a Ledger universe save."); }
  };
  const doExportSave = async ()=> { await shipFile("ledger-universe-"+world.year+".json", exportWorldFile(world), "application/json", {compress:true}); };
  const doImportSave = (ev)=>{
    const f = ev.target.files && ev.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    if(f.name.endsWith(".gz")){
      reader.onload = async ()=>{
        try{
          const text = await gunzipBytes(new Uint8Array(reader.result));
          applyImport(text);
        }catch(e){ flash("Couldn't read that compressed save — the file may be incomplete or from an incompatible browser."); }
      };
      reader.readAsArrayBuffer(f);
    } else {
      reader.onload = ()=> applyImport(reader.result);
      reader.readAsText(f);
    }
    ev.target.value = "";
  };
  React.useEffect(()=>{
    (async ()=>{
      const ok = await storageProbeRetry();
      setStorageOk(ok);
      try {
        worldRef.current = (ok ? await loadWorld() : null) || createWorld();
      } catch(e){
        console.error("load failed", e);
        setLoadError(String((e && e.message) || e));
        return;
      }
      setLoadError(null);
      setBooted(true);
    })();
  },[bootTry]);
  const world = worldRef.current;
  const save = async (w=worldRef.current, replace=false)=>{
    const r = await saveWorld(w, {replace});
    if (r===true) { setSavedAt(w.year); setStorageOk(true); } else setStorageOk(r==="occupied" ? "occupied" : false);
  };

  const [,force] = React.useState(0);
  const [busy,setBusy] = React.useState(null);           // {done,total} while years are being simulated
  const [rollMore,setRollMore] = React.useState(1);
  const stopRef = React.useRef(false);
  const rr = React.useCallback(()=>force(x=>x+1),[]);
  const [tab,setTab] = React.useState(0);
  const [feed,setFeed] = React.useState([]);
  const [feedFilter,setFeedFilter] = React.useState("all");
  const [animating,setAnimating] = React.useState(false);
  const [speed,setSpeed] = React.useState(1);
  const speedRef = React.useRef(1);
  const [viewGroup,setViewGroup] = React.useState(0);
  const [profile,setProfile] = React.useState(null);
  const [selPlayer,setSelPlayer] = React.useState(null);
  const [openMatch,setOpenMatch] = React.useState(null);
  const [favs,setFavs] = React.useState([]);
  const [query,setQuery] = React.useState("");
  const [h2hA,setH2hA] = React.useState(null);
  const [h2hB,setH2hB] = React.useState(null);
  const [archiveYear,setArchiveYear] = React.useState(null);
  const [takeover,setTakeover] = React.useState(null);         // flag while managing
  const [pickXi,setPickXi] = React.useState([]);               // selected player ids
  const [tactic,setTactic] = React.useState("balanced");
  const [ceremony,setCeremony] = React.useState(null);          // year to show ceremony for
  const [cmpA,setCmpA] = React.useState(null);
  const [cmpB,setCmpB] = React.useState(null);
  const [showTakePicker,setShowTakePicker] = React.useState(false);
  const [replayOpen,setReplayOpen] = React.useState(null);
  const [savedAt,setSavedAt] = React.useState(null);
  const [simUntilOpen,setSimUntilOpen] = React.useState(false);
  const [suType,setSuType] = React.useState("title");
  const [suFlag,setSuFlag] = React.useState(null);
  const [suResult,setSuResult] = React.useState(null);
  const [qualConf,setQualConf] = React.useState("UEFA");
  const [archQualOpen,setArchQualOpen] = React.useState(false);
  const animRef = React.useRef(null);
  const feedFilterRef = React.useRef("all");
  const favsRef = React.useRef([]);
  React.useEffect(()=>{ favsRef.current = favs; },[favs]);

  if(loadError) return (
    <div style={{minHeight:"100vh",background:bg,color:ink,display:"flex",flexDirection:"column",gap:10,alignItems:"center",justifyContent:"center",padding:"1.5rem",textAlign:"center",fontFamily:"Georgia,serif"}}>
      <div style={{color:gold,fontSize:"1.1rem"}}>Your saved universe is there, but it didn't load</div>
      <div style={{color:dim,fontSize:"0.76rem",maxWidth:380}}>Nothing has been overwritten. Try again first. If that keeps failing, load a downloaded save file. ({loadError})</div>
      <input ref={fileRef} type="file" accept=".json,application/json,.gz,application/gzip" onChange={doImportSave} style={{display:"none"}}/>
      {[["Try again", ()=>setBootTry(x=>x+1)],
        ["Load a save file", ()=>fileRef.current&&fileRef.current.click()],
        [armed?"Tap again: this replaces the saved universe":"Start a new universe", ()=>{ if(!armed){ setArmed(true); return; } setArmed(false); worldRef.current=createWorld(); save(worldRef.current, true); setLoadError(null); setBooted(true); }]].map(([label,go])=>(
        <button key={label} onClick={go} style={{padding:"0.6rem 1.1rem",background:card2,border:`1px solid ${bord}`,borderRadius:6,color:ink,fontFamily:"inherit",fontSize:"0.82rem"}}>{label}</button>
      ))}
      {toast && <div style={{color:accent,fontSize:"0.74rem"}}>{toast}</div>}
    </div>
  );
  if(!booted || !world) return <div style={{minHeight:"100vh",background:bg,color:dim,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Georgia,serif"}}>restoring the universe…</div>;
  const TACTIC_NAME = {attack:"went for it", defend:"sat deep", balanced:"played it straight"};

  const name = f => world.nations[f]?.name || f;
  const fl = f => f==="NI" ? "🏴" : f;
  const isFav = f => favs.includes(f);
  const toggleFav = f => setFavs(v => v.includes(f) ? v.filter(x=>x!==f) : [...v,f]);

  const P = world.pending;
  const nextRoundName = P ? KO_PHASES[P.phase] : null;

  const stopAnim = ()=>{ if(animRef.current){ clearTimeout(animRef.current); animRef.current=null; } setAnimating(false); };

  const passesFilter = (e, filter) => {
    if(filter==="all") return true;
    if(filter==="ko") return e.type!=="group";
    if(filter==="fav"){
      if(e.type==="group"||e.type==="ko") return favsRef.current.includes(e.a)||favsRef.current.includes(e.b);
      return true;
    }
    return true;
  };

  const animateEvents = (ev, onDone)=>{
    setAnimating(true);
    let i=0;
    const step = ()=>{
      if(i>=ev.length){ setAnimating(false); animRef.current=null; rr(); if(onDone) onDone(); return; }
      const filter = feedFilterRef.current;
      let batch=[], e=ev[i];
      while(i<ev.length){
        e=ev[i]; i++;
        if(passesFilter(e,filter)) batch.push(e);
        if(e.type!=="group") break;
        if(batch.length>=6) break;
        if(batch.length>0 && ev[i] && ev[i].type!=="group") break;
        if(batch.length===0) continue;
      }
      if(batch.length){
        setFeed(f=>{
          const nf=[...f,...batch];
          return nf.length>80 ? nf.slice(nf.length-80) : nf;
        });
      }
      const last=batch[batch.length-1]||e;
      const base = !batch.length ? 5 :
        last.type==="group" ? 130 : last.type==="matchday" ? 650 :
        last.type==="groupsDone" ? 1200 :
        last.type==="roundStart" ? 1100 : last.type==="champion" ? 500 :
        (last.round==="FINAL") ? 2000 : (last.round==="SF"||last.round==="3rd Place") ? 1600 :
        last.round==="QF" ? 1200 : 850;
      animRef.current = setTimeout(step, base/speedRef.current);
    };
    step();
  };

  const startTournament = ()=>{
    if(animating || P) return;
    const b = beginTournament(world);
    setFeed([{type:"open", year:b.year}]);
    setTab(0);
    animateEvents(b.events);
  };
  const myNextMatch = (P && takeover) ? (()=>{
    const rn = KO_PHASES[P.phase];
    const pairs = rn==="3rd Place"?[P.semiLosers]:rn==="Final"?[P.finalPair]:P.pairs;
    const pr = pairs.find(p=>p && (p[0]===takeover||p[1]===takeover));
    return pr ? {round:rn, opp: pr[0]===takeover?pr[1]:pr[0]} : null;
  })() : null;

  const playRoundLive = (choices)=>{
    if(animating || !P) return;
    const r = playNextRound(world, choices||null);
    if(r.done) save();
    setPickXi([]);
    setTab(0);
    animateEvents(r.events, ()=>{
      if(r.done){ setCeremony(world.year); setTakeover(null); }
    });
  };
  const confirmMyRound = ()=>{
    if(!myNextMatch) { playRoundLive(); return; }
    playRoundLive({flag:takeover, xiIds:pickXi.length>=8?pickXi:null, tactic});
  };
  const autoFinish = ()=>{
    if(animating || !P) return;
    let r; do { r = playNextRound(world); } while(r && !r.done);
    setFeed(f=>[...f,{type:"champion",flag:world.lastTournament.champion}]);
    setCeremony(world.year); setTakeover(null);
    save();
    rr();
  };
  const goatNo1 = ()=>{
    let best=null;
    nations.forEach(nn=>nn.squad.forEach(p=>{ const L=legacyScore(p); if(!best||L>best.legacy) best={name:p.name,legacy:L}; }));
    world.legends.forEach(l=>{ if(!best||l.legacy>best.legacy) best={name:l.name,legacy:l.legacy}; });
    return best?best.name:null;
  };
  const runSimUntil = async ()=>{
    if(animating||P||busy) return;
    const startYear = world.year;
    const goatBefore = suType==="goat" ? goatNo1() : null;
    const hit = await runYears(150, ()=>{
      let hit=null;
      const y=world.year;
      const res=world.results[world.results.length-1];
      if(suType==="title" && suFlag && res.first===suFlag) hit={y, text:name(suFlag)+" ARE CHAMPIONS"};
      else if(suType==="final" && suFlag && (res.first===suFlag||res.second===suFlag)) hit={y, text:name(suFlag)+" reach the final"};
      else if(suType==="qualify" && suFlag){ const a=world.archive[world.archive.length-1]; if(a.qualified&&a.qualified.includes(suFlag)) hit={y, text:name(suFlag)+" qualify for the finals"}; }
      else if(suType==="curse" && world.chronicle.some(c=>c.year===y&&c.icon==="⛓️")) hit={y, text:"a curse is broken"};
      else if(suType==="golden" && world.chronicle.some(c=>c.year===y&&c.icon==="✨")) hit={y, text:"a golden generation rises"};
      else if(suType==="goat"){ const nowG=goatNo1(); if(nowG!==goatBefore) hit={y, text:"a NEW GOAT: "+nowG}; }
      return hit;
    });
    setSimUntilOpen(false);
    setSuResult(hit ? {...hit, from:startYear} : {y:world.year, from:startYear, text: stopRef.current ? "stopped" : "nothing in 150 years — the universe resists"});
    setFeed([]);
    save();
    if(hit) setCeremony(hit.y);
    rr();
  };

  /* Long runs work in short bursts, so the page can draw, scroll and be stopped. */
  const runYears = async (total, after)=>{
    stopRef.current = false; setBusy({done:0,total});
    await new Promise(r=>setTimeout(r,30));
    let done=0, hit=null;
    while(done<total && !hit && !stopRef.current){
      const until = performance.now()+120;
      do { runFullTournament(world); done++; hit = after ? after() : null; } while(done<total && !hit && performance.now()<until);
      setBusy({done,total});
      await new Promise(r=>setTimeout(r,0));
    }
    setBusy(null);
    return hit;
  };
  const instantN = async (n)=>{
    if(animating||busy) return;
    await runYears(n);
    setFeed([]);
    save();
    rr();
  };

  const T = world.lastTournament;
  const nations = Object.values(world.nations);
  const allTime = [...nations].filter(n=>n.podiums>0).sort((a,b)=>b.titles-a.titles||b.podiums-a.podiums);
  const power = [...nations].sort((a,b)=>b.rating-a.rating);
  const reigning = world.results.length ? world.results[world.results.length-1].first : null;

  const q = query.trim().toLowerCase();
  const nationHits = q ? nations.filter(n=>n.name.toLowerCase().includes(q)).slice(0,6) : [];
  const playerHits = q ? [
      ...nations.flatMap(n=>n.squad.filter(p=>p.name.toLowerCase().includes(q)).map(p=>({p,flag:n.flag,active:true}))),
      ...world.legends.filter(l=>l.name.toLowerCase().includes(q)).map(l=>({p:l,flag:l.flag,active:false})),
    ].slice(0,6) : [];

  const activeScorers = nations.flatMap(n=>n.squad.map(p=>({name:p.name,flag:n.flag,goals:p.goals,caps:p.caps,titles:p.titles,active:true,p})));
  const legendScorers = world.legends.map(l=>({...l, active:false}));
  const allScorers = [...activeScorers,...legendScorers].sort((a,b)=>b.goals-a.goals).slice(0,50);

  const TabBtn=({i,label})=>(
    <button onClick={()=>{setTab(i); setSelPlayer(null); setOpenMatch(null); if(i!==8) setProfile(null);}} style={{
      padding:"0.38rem 0.7rem",flexShrink:0,background:tab===i?card2:"transparent",
      border:`1px solid ${tab===i?gold:bord}`,borderRadius:6,
      color:tab===i?gold:dim,fontSize:"0.7rem",cursor:"pointer",fontFamily:"Georgia,serif"}}>{label}</button>
  );

  const traj = p => p.age<=26 ? "📈" : p.age<=29 ? "•" : "📉";

  const QualTable = ({rows}) => (
    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
      <div style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.62rem",color:dim,padding:"0.3rem 0.7rem",borderBottom:`1px solid ${bord}`}}>
        <span>#</span><span>Nation</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span>
      </div>
      {rows.map((r,i)=>(
        <div key={r.flag} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.73rem",padding:"0.24rem 0.7rem",borderBottom:`1px solid ${bord}`,color:r.through?ink:dim,borderLeft:r.through?`2px solid ${gold}`:`2px solid transparent`}}>
          <span>{i+1}</span>
          <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={r.flag} dimmed={!r.through}/>{isFav(r.flag)?" ⭐":""}</span>
          <span>{r.w??"–"}</span><span>{r.d??"–"}</span><span>{r.l??"–"}</span>
          <span>{r.gd>0?"+":""}{r.gd}</span>
          <span style={{fontWeight:r.through?"bold":"normal"}}>{r.mp}</span>
        </div>
      ))}
      <div style={{padding:"0.35rem 0.7rem",fontSize:"0.58rem",color:dim,fontStyle:"italic"}}>points, then goal difference, then goals scored. Everyone plays the same number of matches against opponents from every seeding pot</div>
    </div>
  );

  const NationLink=({f,children,dimmed})=>(
    <span onClick={(e)=>{e.stopPropagation(); setProfile(f); setTab(8);}} style={{cursor:"pointer",color:dimmed?dim:undefined}}>
      {children || <>{fl(f)} {name(f)}</>}
    </span>
  );

  const StatBar=({label,a,b,pct})=>{
    const total=(a+b)||1;
    const wA = pct? a : Math.round(a/total*100);
    return (
      <div style={{marginBottom:"0.45rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:"0.72rem",color:ink,marginBottom:2}}>
          <span>{a}{pct?"%":""}</span><span style={{color:dim,fontSize:"0.62rem",letterSpacing:"0.08em"}}>{label}</span><span>{b}{pct?"%":""}</span>
        </div>
        <div style={{display:"flex",height:5,borderRadius:3,overflow:"hidden",background:card2}}>
          <div style={{width:wA+"%",background:gold}}/>
          <div style={{flex:1,background:"#5a4a33"}}/>
        </div>
      </div>
    );
  };

  const buildTimeline = (m)=>{
    const ev=[];
    (m.scorersA||[]).forEach(s=>ev.push({min:s.min, side:"A", text:"⚽ "+s.name+(s.og?"":""), goal:true}));
    (m.scorersB||[]).forEach(s=>ev.push({min:s.min, side:"B", text:"⚽ "+s.name+(s.og?"":""), goal:true}));
    if(m.redA) ev.push({min:m.redA.min, side:"A", text:"🟥 "+m.redA.name});
    if(m.redB) ev.push({min:m.redB.min, side:"B", text:"🟥 "+m.redB.name});
    ev.sort((a,b)=>a.min-b.min);
    return ev;
  };

  const ReplayTicker=({m,id})=>{
    const tl = buildTimeline(m);
    return (
      <div style={{padding:"0.5rem 0.8rem",borderTop:`1px dashed ${bord}`}}>
        <div style={{color:gold,fontSize:"0.64rem",letterSpacing:"0.15em",marginBottom:5,textAlign:"center"}}>MATCH REPLAY</div>
        {tl.length===0 && <div style={{color:dim,fontSize:"0.68rem",textAlign:"center"}}>a quiet ninety minutes</div>}
        {tl.map((e,i)=>(
          <div key={i} style={{display:"flex",fontSize:"0.7rem",color:ink,padding:"0.12rem 0"}}>
            <span style={{color:accent,minWidth:34}}>{e.min}′</span>
            <span style={{flex:1,textAlign:e.side==="A"?"left":"right"}}>{e.text}</span>
          </div>
        ))}
        {m.pensDetail && m.pensDetail.kicks && (
          <div style={{marginTop:6,borderTop:`1px dashed ${bord}`,paddingTop:5}}>
            <div style={{color:gold,fontSize:"0.62rem",letterSpacing:"0.12em",marginBottom:4,textAlign:"center"}}>SHOOTOUT · {m.pensDetail.sA}–{m.pensDetail.sB}</div>
            {m.pensDetail.kicks.map((k,i)=>(
              <div key={i} style={{display:"flex",fontSize:"0.68rem",color:k.miss?accent:dim,padding:"0.08rem 0"}}>
                <span style={{minWidth:30,color:dim}}>{k.round}</span>
                <span style={{flex:1,textAlign:k.side==="A"?"left":"right"}}>{k.miss?"✗":"✓"} {k.name}{m.pensDetail.decisive&&m.pensDetail.decisive.name===k.name&&k.miss?" 💔":""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const MatchDetail=({m})=>(
    <div style={{padding:"0.6rem 0.9rem",background:card2,borderBottom:`1px solid ${bord}`}}>
      <div style={{display:"flex",gap:16,marginBottom:"0.6rem"}}>
        <div style={{flex:1,textAlign:"right",fontSize:"0.7rem",color:ink}}>
          {(m.scorersA||[]).map((s,i)=><div key={i}>⚽ {s.name} {s.min}′</div>)}
          {(m.scorersA||[]).length===0 && <div style={{color:dim}}>—</div>}
        </div>
        <div style={{flex:1,fontSize:"0.7rem",color:ink}}>
          {(m.scorersB||[]).map((s,i)=><div key={i}>⚽ {s.name} {s.min}′</div>)}
          {(m.scorersB||[]).length===0 && <div style={{color:dim}}>—</div>}
        </div>
      </div>
      {m.stats && (
        <div style={{maxWidth:420,margin:"0 auto"}}>
          <StatBar label="POSSESSION" a={m.stats.possA} b={m.stats.possB} pct/>
          <StatBar label="SHOTS" a={m.stats.shA} b={m.stats.shB}/>
          <StatBar label="ON TARGET" a={m.stats.sotA} b={m.stats.sotB}/>
          <StatBar label="CORNERS" a={m.stats.corA} b={m.stats.corB}/>
          <StatBar label="FOULS" a={m.stats.foulA} b={m.stats.foulB}/>
          <StatBar label="YELLOW CARDS" a={m.stats.ycA} b={m.stats.ycB}/>
        </div>
      )}
      {m.pensDetail ? (
        <div style={{textAlign:"center",fontSize:"0.7rem",color:accent,marginTop:4}}>
          🥅 Shootout: {m.pensDetail.sA}–{m.pensDetail.sB}
          {m.pensDetail.decisive && <div style={{color:accent,marginTop:2}}>💔 {m.pensDetail.decisive.name} missed the decisive kick</div>}
        </div>
      ) : m.pens ? <div style={{textAlign:"center",fontSize:"0.68rem",color:accent,marginTop:4}}>decided on penalties</div> : m.aet ? <div style={{textAlign:"center",fontSize:"0.68rem",color:accent,marginTop:4}}>after extra time</div> : null}
      {m.tacticA && (m.tacticA!=="balanced"||m.tacticB!=="balanced") && <div style={{textAlign:"center",fontSize:"0.64rem",color:dim,marginTop:4}}>{fl(m.a)} {TACTIC_NAME[m.tacticA]} · {fl(m.b)} {TACTIC_NAME[m.tacticB]}</div>}
      <ReplayTicker m={m}/>
    </div>
  );

  const MatchRow=({m,knockout,id})=>(
    <div>
      <div onClick={()=>setOpenMatch(openMatch===id?null:id)} style={{display:"flex",alignItems:"center",gap:8,padding:"0.34rem 0.6rem",fontSize:"0.78rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",background:(isFav(m.a)||isFav(m.b))?"#241d13":"transparent"}}>
        <span style={{flex:1,textAlign:"right",color:knockout&&m.winner===m.a?gold:ink}}><NationLink f={m.a}/></span>
        <span style={{fontWeight:"bold",color:accent,minWidth:56,textAlign:"center",fontSize:"0.85rem"}}>{m.ga}–{m.gb}{m.pens?" (p)":m.aet?" aet":""}</span>
        <span style={{flex:1,color:knockout&&m.winner===m.b?gold:ink}}><NationLink f={m.b}/></span>
      </div>
      {openMatch===id && (m.packed ? <div style={{padding:"0.4rem",background:card2,color:dim,fontSize:"0.66rem",textAlign:"center"}}>only the score survives from this far back</div> : <MatchDetail m={m}/>)}
    </div>
  );

  const PlayerCard=({p, flag})=>(
    <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.9rem",marginBottom:"0.9rem"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
        <div style={{fontSize:"1rem",color:gold}}>{p.name} {p.gem?"💎":""}</div>
        <button onClick={()=>setSelPlayer(null)} style={{background:"none",border:"none",color:dim,cursor:"pointer"}}>✕</button>
      </div>
      <div style={{fontSize:"0.72rem",color:dim,marginBottom:"0.5rem"}}>
        <NationLink f={flag}/> · {p.pos||"?"} · {p.retired?`retired ${p.retired}`:`age ${p.age} · ${p.age<=20?"🌱 developing":p.age<=26?"📈 rising toward peak (~27)":p.age<=29?"⭐ at the peak":p.age<=32?"📉 declining":"🕰 final seasons"}`}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,fontSize:"0.78rem",color:ink}}>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>RATING</div>{p.retired?("peak "+p.talent):((p.current||"—")+" / "+p.talent)}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>GOALS</div>{p.goals}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>CAPS</div>{p.caps}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>TITLES</div>{p.titles}</div>
      </div>
      {p.gem && <div style={{marginTop:"0.5rem",fontSize:"0.66rem",color:green,fontStyle:"italic"}}>Hidden gem — a talent far beyond this nation's usual production line.</div>}
      {p.log && p.log.length>0 && (
        <div style={{marginTop:"0.7rem",borderTop:`1px solid ${bord}`,paddingTop:"0.5rem"}}>
          <div style={{color:dim,fontSize:"0.6rem",letterSpacing:"0.1em",marginBottom:4}}>CAREER · tournament by tournament</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(112px,1fr))",gap:3}}>
            {[...p.log].reverse().map((l,i)=>(
              <div key={i} style={{fontSize:"0.64rem",color:l.s==="CHAMPION"?gold:ink}}>
                <span style={{color:accent}}>{l.y}</span> {l.s}{l.g>0?<span style={{color:dim}}> · {l.g}⚽</span>:null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const Spark=({v,color})=>{
    if(v.length<2) return null;
    const lo=Math.min(...v), hi=Math.max(...v,lo+10), W=74, H=18;
    return <svg width={W} height={H} aria-hidden="true"><polyline points={v.map((y,i)=>`${(i/(v.length-1))*W},${H-1-((y-lo)/(hi-lo))*(H-2)}`).join(" ")} fill="none" stroke={color} strokeWidth="1.5"/></svg>;
  };
  const Head=({children,note})=>(<div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>{children}{note && <span style={{color:dim,fontSize:"0.6rem"}}> · {note}</span>}</div>);

  /* Why this team is what it is. The bars are the numbers the engine runs on. */
  const HINT = {economy:"what the country can afford", academy:"decides the players of 10 to 15 years from now", pipeline:"decides the teenagers arriving now", passion:"ticket money and pressure on the coach", heritage:"keeps fans around through bad years"};
  const WhyPanel=({n})=>{
    const w=explain(world,n), hist=n.history.filter(h=>h.e!=null).slice(-20), key={economy:"e",academy:"a",pipeline:"p",passion:"f",heritage:"h"}, c=n.manager;
    const net=w.money.income-w.money.academy-w.money.coach;
    const outlook = w.outlook>=4?["📈 The next generation should be clearly better than this one.",green]:w.outlook>=1.5?["↗ Better youngsters are on the way.",green]:w.outlook<=-4?["📉 The next generation will be clearly weaker.",accent]:w.outlook<=-1.5?["↘ The well is slowly drying up.",accent]:["→ The next generation should be about as good as this one.",dim];
    return (
      <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
        <Head note={hist.length>1?"last "+(world.year-hist[0].year)+" years":null}>Why they are where they are</Head>
        <div style={{padding:"0.5rem 0.7rem",fontSize:"0.72rem",color:ink}}>
          {w.factors.map(f=>(
            <div key={f.k} style={{marginBottom:7}}>
              <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 28px 36px 74px",gap:6,alignItems:"center"}}>
                <span>{f.label}</span><b style={{textAlign:"right"}}>{f.value}</b>
                <span style={{color:f.change>2?green:f.change<-2?accent:dim,fontSize:"0.64rem"}}>{f.change==null?"":f.change>0?"▲"+f.change:f.change<0?"▼"+(-f.change):"—"}</span>
                <Spark v={hist.map(h=>h[key[f.k]])} color={gold}/>
              </div>
              <div style={{height:3,background:card2,borderRadius:2,marginTop:2}}><div style={{height:"100%",width:f.value+"%",background:gold,borderRadius:2}}/></div>
              <div style={{color:dim,fontSize:"0.58rem",marginTop:1}}>{HINT[f.k]}</div>
            </div>
          ))}
          <div style={{color:outlook[1],marginTop:4}}>{outlook[0]}</div>
          {w.rising && <div style={{color:green,marginTop:3}}>Better than {world.year-w.rising.since} years ago because of {w.rising.text}.</div>}
          {w.falling && <div style={{color:accent,marginTop:3}}>Weaker than {world.year-w.falling.since} years ago because of {w.falling.text}.</div>}
          <div style={{borderTop:`1px solid ${bord}`,marginTop:7,paddingTop:6}}>
            💰 Earns {w.money.income} a year, spends {w.money.academy} on academies{c?` and ${w.money.coach} on the coach`:""}. {w.money.bank<0?<span style={{color:accent}}>In debt ({w.money.bank}), so academies are being cut.</span>:net<0?<span style={{color:dim}}>Living off {w.money.bank} in savings.</span>:<span style={{color:dim}}>{w.money.bank} in the bank.</span>}
          </div>
          {c && <div style={{marginTop:5}}>
            🧠 {c.name}, {c.age}{c.flag!==n.flag?<> from {fl(c.flag)} {name(c.flag)}</>:""}{c.legend?", a former great player":""}. Ability {w.coach.rating}, {w.coach.style} football. {w.coach.trust<35?<span style={{color:accent}}>The job is on the line.</span>:w.coach.trust>75?<span style={{color:green}}>Completely safe.</span>:"Fairly safe."}{c.edge<0.7?<span style={{color:dim}}> Opponents have worked them out.</span>:null}
          </div>}
          {n.lastCoach && <div style={{color:dim,fontSize:"0.64rem",marginTop:3}}>Before that: {n.lastCoach.name}, {n.lastCoach.how} in {n.lastCoach.year}.</div>}
        </div>
        {w.story.length>0 && <div style={{borderTop:`1px solid ${bord}`,padding:"0.4rem 0.7rem"}}>
          {[...w.story].reverse().map((s,i)=>(<div key={i} style={{display:"flex",gap:10,fontSize:"0.68rem",padding:"0.12rem 0",color:i<3?ink:dim}}><span style={{color:accent,minWidth:34}}>{s.year}</span><span>{s.text}</span></div>))}
        </div>}
      </div>
    );
  };

  const FeedLine=({e})=>{
    if(e.type==="open") return <div style={{color:gold,fontSize:"0.95rem",padding:"0.5rem 0",letterSpacing:"0.15em",textAlign:"center"}}>— TOURNAMENT {e.year} —</div>;
    if(e.type==="matchday") return <div style={{color:dim,fontSize:"0.68rem",padding:"0.35rem 0 0.1rem",letterSpacing:"0.1em"}}>Matchday {e.n} of 3</div>;
    if(e.type==="groupsDone"){
      const gts = world.pending ? world.pending.groupTables : (world.lastTournament?world.lastTournament.groupTables:null);
      const fates = [];
      if(gts && favs.length){
        gts.forEach(g=>g.standings.forEach((s,i)=>{
          if(favs.includes(s.flag)) fates.push({flag:s.flag, group:g.group, pos:i+1, through:i<2});
        }));
      }
      return <div style={{color:gold,fontSize:"0.85rem",padding:"0.6rem 0",textAlign:"center",letterSpacing:"0.1em"}}>— GROUPS COMPLETE · THE BRACKET IS SET —
        {fates.map(ft=>(<div key={ft.flag} style={{fontSize:"0.68rem",marginTop:3,color:ft.through?green:accent,letterSpacing:0}}>⭐ {fl(ft.flag)} {name(ft.flag)} {ft.through?`qualify as ${ft.group}${ft.pos}`:`ELIMINATED (${ft.group}${ft.pos})`}</div>))}
        <div style={{color:dim,fontSize:"0.62rem",marginTop:3,fontStyle:"italic"}}>advance the knockout rounds yourself with the ▶ button above</div></div>;
    }
    if(e.type==="roundStart") return <div style={{color:gold,fontSize:"0.88rem",padding:"0.55rem 0 0.2rem",letterSpacing:"0.15em",textAlign:"center"}}>◆ {e.name} ◆</div>;
    if(e.type==="continental") return <div style={{color:green,fontSize:"0.74rem",padding:"0.18rem 0"}}>🌍 {e.cup}: {fl(e.winner)} {name(e.winner)} beat {fl(e.runnerUp)} {name(e.runnerUp)}</div>;
    if(e.type==="qualDone"){
      const qlist = world.pending ? world.pending.qualified : (world.archive.length?world.archive[world.archive.length-1].qualified:null);
      const byConf = {};
      (qlist||[]).forEach(f=>{ const c=CONFED_OF[f]||"?"; (byConf[c]=byConf[c]||[]).push(f); });
      return (
        <div style={{textAlign:"center",padding:"0.4rem 0"}}>
          <div style={{color:gold,fontSize:"0.78rem",letterSpacing:"0.1em"}}>— QUALIFICATION COMPLETE · {e.count} NATIONS AT THE FINALS —</div>
          {Object.keys(byConf).map(c=>(
            <div key={c} style={{fontSize:"0.72rem",marginTop:2}}>
              <span style={{color:dim,fontSize:"0.6rem"}}>{CONFEDS[c]?CONFEDS[c].name:c} ({byConf[c].length}) </span>
              <span>{byConf[c].map(f=>fl(f)).join(" ")}</span>
            </div>
          ))}
          {e.misses.filter(m=>m.rank<=10).map(m=>(
            <div key={m.flag} style={{color:accent,fontSize:"0.72rem",marginTop:2}}>🚫 {fl(m.flag)} {name(m.flag)} (#{m.rank}) FAIL TO QUALIFY</div>
          ))}
          {takeover && world.pending && world.pending.qualified && !world.pending.qualified.includes(takeover) && (
            <div style={{color:accent,fontSize:"0.74rem",marginTop:3}}>🎮 your {name(takeover)} DID NOT QUALIFY — a season to forget</div>
          )}
        </div>
      );
    }
    if(e.type==="host") return <div style={{color:dim,fontSize:"0.72rem",padding:"0.2rem 0",textAlign:"center"}}>🏟 Hosted by {fl(e.flag)} {name(e.flag)}</div>;
    if(e.type==="injury") return <div style={{color:accent,fontSize:"0.7rem",padding:"0.14rem 0"}}>🚑 {name(e.flag)} lose {e.name} to injury — ruled out of the tournament</div>;
    if(e.type==="note") return <div style={{color:dim,fontSize:"0.68rem",padding:"0.1rem 0 0.1rem 1rem"}}>{e.text}</div>;
    if(e.type==="champion") return <div style={{color:gold,fontSize:"1.08rem",padding:"0.7rem 0",textAlign:"center"}}>🏆 {fl(e.flag)} {name(e.flag)} ARE CHAMPIONS 🏆</div>;
    const favHit = favs.includes(e.a)||favs.includes(e.b);
    if(e.type==="group") return (
      <div style={{fontSize:"0.71rem",color:e.upset?green:favHit?ink:dim,padding:"0.09rem 0",background:favHit?"#241d13":"transparent"}}>
        <span style={{color:dim,marginRight:6}}>[{e.group}]</span>
        {fl(e.a)} <span style={{color:ink}}>{e.ga}–{e.gb}</span> {fl(e.b)} {e.upset?" 🚨":""}{favHit?" ⭐":""}
      </div>
    );
    if(e.type==="ko") return (
      <div style={{fontSize:"0.8rem",color:ink,padding:"0.2rem 0",background:favHit?"#241d13":"transparent"}}>
        {fl(e.a)} {name(e.a)} <b style={{color:accent}}>{e.ga}–{e.gb}{e.pens?" (p)":e.aet?" aet":""}</b> {name(e.b)} {fl(e.b)}
        {e.upset?<span style={{color:green}}> 🚨</span>:null}{favHit?" ⭐":""}
      </div>
    );
    return null;
  };

  const profileData = profile ? (()=>{
    const n = world.nations[profile];
    const titles = world.results.filter(r=>r.first===profile).map(r=>r.year);
    const finals = world.finalsHistory.filter(f=>f.winner===profile||f.loser===profile);
    const bronzes = world.results.filter(r=>r.third===profile).map(r=>r.year);
    const legends = world.legends.filter(l=>l.flag===profile).sort((a,b)=>b.goals-a.goals).slice(0,5);
    const drought = n.lastTitle ? world.year - n.lastTitle : null;
    return {n, titles, finals, bronzes, legends, drought};
  })() : null;

  const h2h = (h2hA && h2hB) ? (()=>{
    const meetings = world.finalsHistory.filter(f=>
      (f.winner===h2hA&&f.loser===h2hB)||(f.winner===h2hB&&f.loser===h2hA));
    const aWins = meetings.filter(m=>m.winner===h2hA).length;
    const key = h2hA < h2hB ? h2hA+"|"+h2hB : h2hB+"|"+h2hA;
    const raw = world.h2h[key];
    let ledger = null;
    if(raw){
      const flip = !(h2hA < h2hB);
      ledger = { thin:raw.thin, m:raw.m, ko:raw.ko, d:raw.d,
        aW: flip?raw.w2:raw.w1, bW: flip?raw.w1:raw.w2,
        aG: flip?raw.g2:raw.g1, bG: flip?raw.g1:raw.g2 };
    }
    return {meetings, aWins, bWins: meetings.length-aWins, ledger};
  })() : null;
  const topRivalries = Object.entries(world.h2h).filter(([k,v])=>v.ko>=3)
    .sort((a,b)=>b[1].ko-a[1].ko).slice(0,10);

  const arch = archiveYear!=null ? expandYear(world.archive.find(a=>a.year===archiveYear)) : null;

  const archCentury = Math.floor((archiveYear ?? world.year)/100);

  const bracketSource = P ? {rounds:P.rounds, upcoming:{name:nextRoundName, pairs: nextRoundName==="3rd Place"?[P.semiLosers]:nextRoundName==="Final"?[P.finalPair]:P.pairs}, groupTables:P.groupTables} :
                        T ? {rounds:T.rounds, upcoming:null, groupTables:T.groupTables} : null;

  return (
    <div style={{minHeight:"100vh",background:bg,color:ink,fontFamily:"Georgia,'Times New Roman',serif",padding:"1rem"}}>
      {ceremony!=null && (()=>{
        const a = expandYear(world.archive.find(x=>x.year===ceremony));
        if(!a) return null;
        return (
          <div onClick={()=>setCeremony(null)} style={{position:"fixed",inset:0,background:"rgba(10,8,6,0.92)",zIndex:50,display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}}>
            <div onClick={e=>e.stopPropagation()} style={{background:card,border:`2px solid ${gold}`,borderRadius:12,padding:"1.2rem",maxWidth:560,width:"100%",maxHeight:"85vh",overflowY:"auto"}}>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:"0.66rem",color:dim,letterSpacing:"0.25em"}}>TOURNAMENT {a.year}</div>
                <div style={{fontSize:"1.5rem",color:gold,margin:"0.4rem 0"}}>🏆 {fl(a.champion)} {name(a.champion)}</div>
                <div style={{fontSize:"0.8rem",color:silver}}>🥈 {name(a.runnerUp)} · <span style={{color:bronze}}>🥉 {name(a.third)}</span></div>
                {a.host && <div style={{fontSize:"0.66rem",color:dim,marginTop:4}}>🏟 hosted by {name(a.host)}</div>}
              </div>
              <div style={{borderTop:`1px solid ${bord}`,margin:"0.8rem 0",paddingTop:"0.8rem",fontSize:"0.76rem",color:ink}}>
                {a.boot && <div>👟 Golden Boot: {fl(a.boot.flag)} {a.boot.name} — {a.boot.goals} goals</div>}
                {a.playerOfTournament && <div style={{marginTop:4}}>⭐ Player of the Tournament: {fl(a.playerOfTournament.flag)} {a.playerOfTournament.name}</div>}
                {a.goldenGlove && <div style={{marginTop:4}}>🧤 Golden Glove: {fl(a.goldenGlove.flag)} {a.goldenGlove.name}</div>}
                {a.bestYoung && <div style={{marginTop:4}}>🌱 Best Young Player: {fl(a.bestYoung.flag)} {a.bestYoung.name} ({a.bestYoung.age})</div>}
              </div>
              {a.teamOfTournament && (
                <div style={{borderTop:`1px solid ${bord}`,paddingTop:"0.7rem"}}>
                  <div style={{color:gold,fontSize:"0.7rem",letterSpacing:"0.1em",marginBottom:5}}>TEAM OF THE TOURNAMENT</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:3,fontSize:"0.68rem",color:ink}}>
                    {a.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}</div>))}
                  </div>
                </div>
              )}
              <div style={{textAlign:"center",marginTop:"0.9rem"}}>
                <button onClick={()=>setCeremony(null)} style={{padding:"0.45rem 1.4rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.78rem"}}>continue</button>
              </div>
            </div>
          </div>
        );
      })()}
      <input ref={fileRef} type="file" accept=".json,application/json,.gz,application/gzip" onChange={doImportSave} style={{display:"none"}}/>
      {busy && (
        <div style={{position:"fixed",inset:0,background:"rgba(10,8,6,0.8)",zIndex:60,display:"flex",flexDirection:"column",gap:12,alignItems:"center",justifyContent:"center"}}>
          <div style={{color:gold,fontSize:"1.4rem",letterSpacing:"0.1em"}}>{world.year}</div>
          <div style={{width:220,height:6,background:card2,borderRadius:3,overflow:"hidden"}}><div style={{width:(100*busy.done/busy.total)+"%",height:"100%",background:gold}}/></div>
          <button onClick={()=>{stopRef.current=true;}} style={{padding:"0.5rem 1.2rem",background:card2,border:`1px solid ${bord}`,borderRadius:6,color:ink,fontFamily:"inherit",fontSize:"0.78rem"}}>stop here</button>
        </div>
      )}
      {toast && <div style={{position:"fixed",bottom:dlLink?70:16,left:"50%",transform:"translateX(-50%)",background:card2,border:`1px solid ${gold}`,borderRadius:8,padding:"0.5rem 0.9rem",fontSize:"0.72rem",color:ink,zIndex:80,maxWidth:"90%",textAlign:"center"}}>{toast}</div>}
      {dlLink && (
        <div style={{position:"fixed",bottom:16,left:"50%",transform:"translateX(-50%)",background:card,border:`2px solid ${gold}`,borderRadius:8,padding:"0.5rem 0.7rem",zIndex:80,display:"flex",gap:8,alignItems:"center",maxWidth:"92%"}}>
          <a href={dlLink.href} download={dlLink.filename} style={{color:gold,fontSize:"0.74rem",textDecoration:"underline"}}>⬇ tap here to save {dlLink.filename}</a>
          <button onClick={()=>setDlLink(null)} style={{background:"none",border:"none",color:dim,cursor:"pointer",fontSize:"0.9rem",padding:0}}>✕</button>
        </div>
      )}


      <div style={{maxWidth:920,margin:"0 auto"}}>
        {storageOk==="occupied" && (
          <div style={{background:"#3a2318",border:`1px solid ${accent}`,borderRadius:8,padding:"0.6rem 0.8rem",marginBottom:"0.7rem",fontSize:"0.72rem",color:ink,textAlign:"center"}}>
            <b>You already have a saved universe, and this isn't it.</b> Storage answered late, so a new one was opened. Nothing has been overwritten.
            <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:6,flexWrap:"wrap"}}>
              <button onClick={()=>{ setStorageOk(null); setFeed([]); setBooted(false); setBootTry(x=>x+1); }} style={{padding:"0.4rem 0.8rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,fontFamily:"inherit",fontSize:"0.72rem"}}>open my saved universe</button>
              <button onClick={()=>{ if(!armed){ setArmed(true); setTimeout(()=>setArmed(false),4000); } else { setArmed(false); save(world,true); } }} style={{padding:"0.4rem 0.8rem",background:"none",border:`1px solid ${bord}`,borderRadius:6,color:dim,fontFamily:"inherit",fontSize:"0.72rem"}}>{armed?"tap again: the saved one is gone for good":"keep this one instead"}</button>
            </div>
          </div>
        )}
        {storageOk===false && (
          <div style={{background:"#3a2318",border:`1px solid ${accent}`,borderRadius:8,padding:"0.55rem 0.8rem",marginBottom:"0.7rem",fontSize:"0.7rem",color:ink,textAlign:"center"}}>
            ⚠ <b>Auto-save is unavailable in this session</b> (platform limitation). Your universe is NOT lost between sessions if you use save files: <b>⬇ download your universe before leaving, ⬆ load it when you return.</b>
            <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:6}}>
              <button onClick={doExportSave} style={{padding:"0.35rem 0.7rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>⬇ download universe</button>
              <button onClick={()=>fileRef.current&&fileRef.current.click()} style={{padding:"0.35rem 0.7rem",background:card2,border:`1px solid ${bord}`,borderRadius:6,color:ink,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>⬆ load file</button>

              <button onClick={async()=>{ const ok=await storageProbe(); setStorageOk(ok); }} style={{padding:"0.35rem 0.7rem",background:"none",border:`1px solid ${bord}`,borderRadius:6,color:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>↻ retry auto-save</button>
            </div>
          </div>
        )}
        {world.migrated===world.year && (
          <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.6rem 0.8rem",marginBottom:"0.7rem",fontSize:"0.72rem",color:ink}}>
            <b style={{color:gold}}>This universe came from the old engine.</b> Every title, record, player and headline is still here. Ratings and talent were rescaled, because the old maths had pushed them all towards the ceiling, and every nation now has an economy, academies, fans and a real coach. Keep your old save file if you want to go back: this version can't write the old format.
          </div>
        )}
        <div style={{textAlign:"center",marginBottom:"0.6rem"}}>
          <div style={{fontSize:"1.6rem",letterSpacing:"0.12em",color:gold}}>THE LEDGER
            <button onClick={()=>save()} style={{marginLeft:10,verticalAlign:"middle",background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.55rem",padding:"0.2rem 0.45rem",cursor:"pointer",fontFamily:"inherit"}}>save</button>
            <button onClick={async()=>{ if(!armed){ setArmed(true); setTimeout(()=>setArmed(false), 4000); } else { setArmed(false); await resetSave(); worldRef.current=createWorld(); setFeed([]); setArchiveYear(null); setTakeover(null); setCeremony(null); setCmpA(null); setCmpB(null); setSavedAt(null); rr(); } }} style={{marginLeft:10,verticalAlign:"middle",background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.55rem",padding:"0.2rem 0.45rem",cursor:"pointer",fontFamily:"inherit"}}>{armed?"tap again to erase everything":"reset"}</button>
          </div>
          <div style={{fontSize:"0.64rem",color:dim,letterSpacing:"0.25em"}}>WORLD TOURNAMENT · 192 NATIONS · EST. 1900</div>
          <div style={{marginTop:"0.35rem",fontSize:"0.8rem",color:dim}}>
            {savedAt && <span style={{color:green,fontSize:"0.6rem",marginRight:8}}>💾 saved · {savedAt}</span>}
            {world.year<START_YEAR && !P ? "The first tournament awaits." :
             P ? <>Tournament {P.year} in progress — <span style={{color:gold}}>{nextRoundName} up next</span></> :
             <>{world.results.length} tournaments · reigning: <span style={{color:gold}}><NationLink f={reigning}/></span></>}
          </div>
        </div>

        <div style={{position:"relative",maxWidth:420,margin:"0 auto 0.6rem"}}>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="search nations & players…"
            style={{width:"100%",boxSizing:"border-box",padding:"0.45rem 0.7rem",background:card,border:`1px solid ${bord}`,borderRadius:6,color:ink,fontFamily:"inherit",fontSize:"0.8rem",outline:"none"}}/>
          {(nationHits.length>0||playerHits.length>0) && (
            <div style={{position:"absolute",top:"110%",left:0,right:0,background:card2,border:`1px solid ${bord}`,borderRadius:6,zIndex:5,maxHeight:260,overflowY:"auto"}}>
              {nationHits.map(n=>(
                <div key={n.flag} onClick={()=>{setProfile(n.flag);setTab(8);setQuery("");}} style={{padding:"0.4rem 0.7rem",fontSize:"0.77rem",cursor:"pointer",borderBottom:`1px solid ${bord}`,color:ink}}>
                  {fl(n.flag)} {n.name} <span style={{color:dim,fontSize:"0.65rem"}}>· nation</span>
                </div>
              ))}
              {playerHits.map((h,i)=>(
                <div key={i} onClick={()=>{setSelPlayer({p:h.p,flag:h.flag});setTab(4);setQuery("");}} style={{padding:"0.4rem 0.7rem",fontSize:"0.77rem",cursor:"pointer",borderBottom:`1px solid ${bord}`,color:ink}}>
                  {h.p.name} <span style={{color:dim,fontSize:"0.65rem"}}>· {fl(h.flag)} {h.active?"player":"legend"}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:"0.5rem",flexWrap:"wrap"}}>
          {!P && <button onClick={startTournament} disabled={animating} style={{padding:"0.5rem 1.1rem",background:animating?card:card2,color:animating?dim:gold,border:`1px solid ${gold}`,borderRadius:6,cursor:animating?"default":"pointer",fontFamily:"inherit",fontSize:"0.84rem"}}>
            {animating ? "⏳ groups playing…" : "▶ Start Tournament — play groups"}
          </button>}
          {P && !animating && <button onClick={()=>playRoundLive()} style={{padding:"0.5rem 1.1rem",background:card2,color:gold,border:`1px solid ${gold}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.84rem"}}>
            ▶ Play {nextRoundName}
          </button>}
          {P && !animating && <button onClick={autoFinish} style={{padding:"0.5rem 0.8rem",background:"transparent",color:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>⏩ auto-finish</button>}
          {animating && <button onClick={()=>{stopAnim(); rr();}} style={{padding:"0.5rem 0.8rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>⏭ skip animation</button>}
          {!P && <button onClick={()=>setShowTakePicker(v=>!v)} style={{padding:"0.5rem 0.8rem",background:takeover?card2:"transparent",color:takeover?gold:dim,border:`1px solid ${takeover?gold:bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>🎮 {takeover?name(takeover):"take over a nation"}</button>}
          {!P && <button onClick={()=>setSimUntilOpen(v=>!v)} style={{padding:"0.5rem 0.8rem",background:"transparent",color:dim,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⏳ sim until…</button>}
          {!P && [1,5,25,100].map(n=>(
            <button key={n} onClick={()=>instantN(n)} disabled={animating} style={{padding:"0.5rem 0.7rem",background:"transparent",color:animating?dim:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:animating?"default":"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>+{n}</button>
          ))}
          {animating && (
            <button onClick={()=>{const s=speedRef.current>=8?1:speedRef.current*2; speedRef.current=s; setSpeed(s);}} style={{padding:"0.5rem 0.7rem",background:card2,color:gold,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>×{speed}</button>
          )}
        </div>

        {simUntilOpen && !P && (
          <div style={{maxWidth:440,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem"}}>
            <div style={{fontSize:"0.7rem",color:dim,marginBottom:6}}>Fast-forward history until a moment happens (max 150 years), then stop right on it.</div>
            <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:6}}>
              {[["title","🏆 nation wins title"],["final","🥈 nation reaches final"],["qualify","✅ nation qualifies"],["curse","⛓️ any curse breaks"],["golden","✨ golden generation"],["goat","🐐 new GOAT #1"]].map(([k,l])=>(
                <button key={k} onClick={()=>setSuType(k)} style={{padding:"0.3rem 0.55rem",background:suType===k?card2:"transparent",border:`1px solid ${suType===k?gold:bord}`,borderRadius:6,color:suType===k?gold:dim,fontSize:"0.66rem",cursor:"pointer",fontFamily:"inherit"}}>{l}</button>
              ))}
            </div>
            {["title","final","qualify"].includes(suType) && (
              <select value={suFlag||""} onChange={e=>setSuFlag(e.target.value||null)} style={{width:"100%",padding:"0.4rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.74rem",marginBottom:6}}>
                <option value="">— which nation —</option>
                {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(nn=>(<option key={nn.flag} value={nn.flag}>{nn.name}</option>))}
              </select>
            )}
            <button onClick={runSimUntil} disabled={["title","final","qualify"].includes(suType)&&!suFlag} style={{width:"100%",padding:"0.45rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.76rem"}}>▶ run history</button>
          </div>
        )}
        {suResult && (
          <div onClick={()=>setSuResult(null)} style={{maxWidth:440,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.6rem",textAlign:"center",cursor:"pointer"}}>
            <span style={{color:gold,fontSize:"0.78rem"}}>⏳ {suResult.from+1}→{suResult.y}: {suResult.text}</span>
            <span style={{color:dim,fontSize:"0.6rem"}}> (tap to dismiss)</span>
          </div>
        )}
        {showTakePicker && !P && (
          <div style={{maxWidth:420,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.6rem"}}>
            <div style={{fontSize:"0.7rem",color:dim,marginBottom:6}}>Manage ONE nation for the next tournament only — you'll pick the XI and tactics for their knockout matches. Groups play automatically. No effect if you skip your calls.</div>
            <select value={takeover||""} onChange={e=>{setTakeover(e.target.value||null); setShowTakePicker(false);}} style={{width:"100%",padding:"0.45rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.78rem"}}>
              <option value="">— choose your nation —</option>
              {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(nn=>(<option key={nn.flag} value={nn.flag}>{nn.name}</option>))}
            </select>
            {takeover && <button onClick={()=>{setTakeover(null);setShowTakePicker(false);}} style={{marginTop:6,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.66rem",padding:"0.25rem 0.5rem",cursor:"pointer",fontFamily:"inherit"}}>release control</button>}
          </div>
        )}

        {P && takeover && !myNextMatch && !animating && (
          <div style={{textAlign:"center",marginBottom:"0.6rem",fontSize:"0.68rem",color:dim}}>
            🎮 {fl(takeover)} {name(takeover)} — {(()=>{
              const alive = [...(P.pairs||[]).flat(), ...(P.finalPair||[]), ...(P.semiLosers||[])].includes(takeover);
              return alive ? "awaiting your next round" : "your tournament is over — the world plays on";
            })()}
            <button onClick={()=>setTakeover(null)} style={{marginLeft:8,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.6rem",padding:"0.15rem 0.4rem",cursor:"pointer",fontFamily:"inherit"}}>release</button>
          </div>
        )}
        {P && takeover && myNextMatch && !animating && (
          <div style={{maxWidth:560,margin:"0 auto 0.8rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem"}}>
            <div style={{color:gold,fontSize:"0.82rem",textAlign:"center"}}>🎮 YOUR {myNextMatch.round} — {fl(takeover)} {name(takeover)} vs {fl(myNextMatch.opp)} {name(myNextMatch.opp)}</div>
            <div style={{fontSize:"0.64rem",color:dim,textAlign:"center",margin:"4px 0 8px"}}>your best eleven is picked already. Swap anyone, choose a tactic, watch the odds move</div>
            {(()=>{
              const sq = [...world.nations[takeover].squad].sort((a,b)=>b.current-a.current);
              if(pickXi.length===0){ setTimeout(()=>setPickXi(bestXI(world.nations[takeover].squad, world.nations[takeover].suspendedIds).map(p=>p.id)),0); }
              return (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4}}>
                  {sq.map(p=>{
                    const on = pickXi.includes(p.id), banned = world.nations[takeover].suspendedIds.includes(p.id), out = !!p.injured||banned;
                    return (
                      <div key={p.id} onClick={()=>!out&&setPickXi(v=>on?v.filter(x=>x!==p.id):(v.length<11?[...v,p.id]:v))}
                        style={{padding:"0.3rem 0.4rem",background:on?card2:"transparent",border:`1px solid ${on?gold:bord}`,borderRadius:5,fontSize:"0.66rem",cursor:"pointer",color:out?accent:ink,opacity:out?0.5:1}}>
                        <span style={{color:dim}}>{p.pos}</span> {p.name.split(" ").slice(1).join(" ")} <span style={{color:dim}}>{p.current}</span>{p.injured?" 🚑":banned?" 🟥":""}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            {pickXi.length===11 && (()=>{
              const s = scout(world, takeover, myNextMatch.opp, {xiIds:pickXi, tactic, final:myNextMatch.round==="Final", home:P.host}), c = s.theirCoach;
              return (
                <div style={{marginTop:8,padding:"0.5rem 0.6rem",background:card2,borderRadius:6,fontSize:"0.68rem",color:ink,lineHeight:1.5}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}><span style={{color:gold}}>Chance of {myNextMatch.round==="Final"?"the title":myNextMatch.round==="3rd Place"?"bronze":"going through"}</span><b style={{color:gold,fontSize:"1rem"}}>{Math.round(s.chance*100)}%</b></div>
                  <div style={{height:4,background:bord,borderRadius:2,margin:"3px 0 6px"}}><div style={{height:"100%",width:(s.chance*100)+"%",background:gold,borderRadius:2}}/></div>
                  <div>{c.name} will probably have them <b>{s.theirs==="attack"?"going for it":s.theirs==="defend"?"sitting deep":"playing it straight"}</b>. Danger man: {s.theirBest.name} ({s.theirBest.pos} {s.theirBest.current}).</div>
                  <div style={{color:dim}}>Expected goals {s.xa.toFixed(1)}–{s.xb.toFixed(1)}. Attacking means more goals at both ends, which suits the better side. Defending means fewer, plus a counter-attack bonus if they come at you.</div>
                  {s.heat>=0.3 && <div style={{color:accent}}>🔥 A grudge match: form counts for less and the cards come out.</div>}
                  {s.nerve>0 && <div style={{color:accent}}>🃏 Lost finals weigh on your side.</div>}
                  {s.theirNerve>0 && <div style={{color:green}}>🃏 Lost finals weigh on them.</div>}
                </div>
              );
            })()}
            <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:8,flexWrap:"wrap"}}>
              {[["defend","🛡 defend"],["balanced","⚖ balanced"],["attack","⚔ attack"]].map(([k,l])=>(
                <button key={k} onClick={()=>setTactic(k)} style={{padding:"0.35rem 0.7rem",background:tactic===k?card2:"transparent",border:`1px solid ${tactic===k?gold:bord}`,borderRadius:6,color:tactic===k?gold:dim,fontSize:"0.7rem",cursor:"pointer",fontFamily:"inherit"}}>{l}</button>
              ))}
              <button onClick={confirmMyRound} disabled={pickXi.length!==11} style={{padding:"0.35rem 0.9rem",background:pickXi.length===11?card2:card,border:`1px solid ${pickXi.length===11?gold:bord}`,borderRadius:6,color:pickXi.length===11?gold:dim,fontSize:"0.72rem",cursor:pickXi.length===11?"pointer":"default",fontFamily:"inherit"}}>✓ play with my XI ({pickXi.length}/11)</button>
            </div>
          </div>
        )}

        <div style={{display:"flex",gap:4,marginBottom:"0.9rem",overflowX:"auto",whiteSpace:"nowrap",paddingBottom:4,WebkitOverflowScrolling:"touch"}}>
          <TabBtn i={0} label="📡 Feed"/>
          <TabBtn i={1} label="🏆 Bracket"/>
          <TabBtn i={2} label="📋 Groups"/>
          <TabBtn i={3} label="⚽ Squads"/>
          <TabBtn i={4} label="👟 Scorers"/>
          <TabBtn i={17} label="🌍 World"/>
          <TabBtn i={5} label="📖 Chronicle"/>
          <TabBtn i={6} label="🏅 Records"/>
          <TabBtn i={7} label="⚔️ H2H"/>
          <TabBtn i={12} label="🗄 Archive"/>
          <TabBtn i={13} label="🐐 GOAT"/>
          <TabBtn i={14} label="🏆 Ranking"/>
          <TabBtn i={15} label="🕰 Gens"/>
          <TabBtn i={16} label="✈ Quals"/>
          <TabBtn i={9} label="🥇 Champions"/>
          <TabBtn i={10} label="📜 All-Time"/>
          <TabBtn i={11} label="⚡ Power"/>
        </div>

        {favs.length>0 && (
          <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginBottom:"0.8rem"}}>
            {favs.map(f=>{
              const last = [...world.results].reverse().find(r=>r.first===f||r.second===f||r.third===f);
              return (
                <div key={f} onClick={()=>{setProfile(f);setTab(8);}} style={{padding:"0.3rem 0.6rem",background:card,border:`1px solid ${gold}`,borderRadius:6,fontSize:"0.7rem",cursor:"pointer",color:ink}}>
                  ⭐ {fl(f)} {name(f)} <span style={{color:dim}}>· {world.nations[f].titles}🏆{last?` · ${last.year}`:""}</span>
                </div>
              );
            })}
          </div>
        )}

        {tab===0 && (
          <div>
            <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:"0.5rem"}}>
              {[["all","everything"],["ko","knockouts only"],["fav","⭐ my nations"]].map(([k,label])=>(
                <button key={k} onClick={()=>{setFeedFilter(k); feedFilterRef.current=k;}} style={{padding:"0.3rem 0.7rem",background:feedFilter===k?card2:"transparent",border:`1px solid ${feedFilter===k?gold:bord}`,borderRadius:6,color:feedFilter===k?gold:dim,fontSize:"0.68rem",cursor:"pointer",fontFamily:"inherit"}}>{label}</button>
              ))}
            </div>
            {!P && world.frontPages.length>0 && (()=>{
              const fp=world.frontPages[world.frontPages.length-1];
              return (
                <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem 0.9rem",marginBottom:"0.6rem"}}>
                  <div style={{color:dim,fontSize:"0.58rem",letterSpacing:"0.25em",textAlign:"center"}}>THE LEDGER GAZETTE · {fp.year}</div>
                  {fp.lines.map((l,i)=>(<div key={i} style={{fontSize:i===0?"0.82rem":"0.72rem",color:i===0?ink:dim,marginTop:i===0?6:3}}>{l}</div>))}
                </div>
              );
            })()}
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,padding:"0.7rem 1rem",minHeight:feed.length?300:0,maxHeight:500,overflowY:"auto",display:"flex",flexDirection:"column-reverse"}}>
              <div>
                {feed.length===0 && <div style={{color:dim,fontSize:"0.8rem",textAlign:"center",padding:"2rem 0"}}>▶ Start Tournament plays the group stage live, then hands YOU the bracket — advance each knockout round yourself.</div>}
                {feed.map((e,i)=><FeedLine key={i} e={e}/>)}
              </div>
            </div>
          </div>
        )}

        {tab===1 && (!bracketSource ? <div style={{color:dim,textAlign:"center",padding:"2rem"}}>No tournament yet.</div> : (
          <div>
            {!P && T && (
              <div style={{textAlign:"center",marginBottom:"0.8rem"}}>
                <div style={{fontSize:"1.05rem",color:gold}}>🏆 <NationLink f={T.champion}/> — {T.year}</div>
                <div style={{fontSize:"0.78rem",color:silver}}>🥈 <NationLink f={T.runnerUp}/> · <span style={{color:bronze}}>🥉 <NationLink f={T.third}/></span></div>
                {T.boot && <div style={{fontSize:"0.72rem",color:dim,marginTop:3}}>👟 {T.boot.name} ({fl(T.boot.flag)}) — {T.boot.goals} goals</div>}
                {(()=>{ const a=world.archive[world.archive.length-1]; return a&&a.playerOfTournament ? <div style={{fontSize:"0.72rem",color:gold,marginTop:2}}>⭐ Player of the Tournament: {a.playerOfTournament.name} ({fl(a.playerOfTournament.flag)})</div> : null; })()}
              </div>
            )}
            {!P && T && (()=>{ const a=world.archive[world.archive.length-1]; return a&&a.teamOfTournament ? (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                <div style={{padding:"0.38rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem"}}>Team of the Tournament</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.68rem",color:ink}}>
                  {a.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}{x.goals>0?<span style={{color:accent}}> {x.goals}⚽</span>:null}</div>))}
                </div>
              </div>
            ) : null; })()}
            {P && bracketSource.upcoming && (
              <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,marginBottom:"0.7rem"}}>
                <div style={{padding:"0.42rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem",letterSpacing:"0.1em"}}>UP NEXT — {bracketSource.upcoming.name}</div>
                {bracketSource.upcoming.pairs.map((pr,i)=>pr&&(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"0.34rem 0.6rem",fontSize:"0.78rem",borderBottom:`1px solid ${bord}`}}>
                    <span style={{flex:1,textAlign:"right",color:ink}}><NationLink f={pr[0]}/></span>
                    <span style={{color:dim,minWidth:56,textAlign:"center",fontSize:"0.68rem"}}>vs</span>
                    <span style={{flex:1,color:ink}}><NationLink f={pr[1]}/></span>
                  </div>
                ))}
              </div>
            )}
            <div style={{fontSize:"0.62rem",color:dim,textAlign:"center",marginBottom:6,fontStyle:"italic"}}>click a match for full stats & scorers</div>
            {[...bracketSource.rounds].reverse().map(rd=>(
              <div key={rd.name} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.65rem"}}>
                <div style={{padding:"0.38rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem",letterSpacing:"0.1em"}}>{rd.name}</div>
                {rd.matches.map((m,i)=><MatchRow key={i} m={m} knockout id={rd.name+i}/>)}
              </div>
            ))}
          </div>
        ))}

        {tab===2 && (()=>{
          const src = P ? P.groupTables : T ? T.groupTables : null;
          if(!src) return <div style={{color:dim,textAlign:"center",padding:"2rem"}}>No tournament yet.</div>;
          return (
            <div>
              <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"center",marginBottom:"0.6rem"}}>
                {src.map((g,i)=>(
                  <button key={g.group} onClick={()=>setViewGroup(i)} style={{width:30,height:27,background:viewGroup===i?card2:"transparent",border:`1px solid ${viewGroup===i?gold:bord}`,borderRadius:4,color:viewGroup===i?gold:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>{g.group}</button>
                ))}
              </div>
              {(()=>{
                const g=src[viewGroup];
                return (
                  <div>
                    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                      <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Group {g.group}</div>
                      <div style={{padding:"0.3rem 0.55rem"}}>
                        <div style={{display:"grid",gridTemplateColumns:"20px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.63rem",color:dim,padding:"0.18rem 0"}}>
                          <span>#</span><span>Nation</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span>
                        </div>
                        {g.standings.map((s,i)=>(
                          <div key={s.flag} style={{display:"grid",gridTemplateColumns:"20px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.74rem",padding:"0.24rem 0",color:i<2?ink:dim,borderLeft:i<2?`2px solid ${gold}`:"2px solid transparent",paddingLeft:4}}>
                            <span>{i+1}</span><span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={s.flag} dimmed={i>=2}/></span>
                            <span>{s.W}</span><span>{s.D}</span><span>{s.L}</span>
                            <span>{s.GF-s.GA>0?"+":""}{s.GF-s.GA}</span>
                            <span style={{fontWeight:"bold",color:i<2?gold:dim}}>{s.Pts}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                      <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Matches — click for full detail</div>
                      <div style={{maxHeight:320,overflowY:"auto"}}>
                        {g.matches.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.7rem",fontStyle:"italic"}}>match-level detail for this stage wasn't carried over the restore — knockouts have it all</div>}
                        {g.matches.map((m,i)=><MatchRow key={i} m={m} id={"g"+g.group+i}/>)}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {tab===3 && (
          <div>
            {selPlayer && <PlayerCard p={selPlayer.p} flag={selPlayer.flag}/>}
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))",gap:5}}>
              {[...nations].sort((a,b)=>b.rating-a.rating).map(n=>(
                <div key={n.flag} onClick={()=>{setProfile(n.flag);setTab(8);}} style={{padding:"0.42rem 0.55rem",background:card,border:`1px solid ${bord}`,borderRadius:6,fontSize:"0.72rem",cursor:"pointer",color:ink}}>
                  {fl(n.flag)} {n.name}{isFav(n.flag)?" ⭐":""}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab===4 && (
          <div>
            {selPlayer && <PlayerCard p={selPlayer.p||selPlayer} flag={selPlayer.flag}/>}
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>All-Time Top Scorers</div>
              {allScorers.map((s,i)=>(
                <div key={i} onClick={()=>s.p&&setSelPlayer({p:s.p,flag:s.flag})} style={{display:"grid",gridTemplateColumns:"26px 1fr 56px 60px 64px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,cursor:s.p?"pointer":"default",color:s.active?ink:dim}}>
                  <span style={{color:dim}}>{i+1}</span>
                  <span>{fl(s.flag)} {s.name}{s.active?"":" (ret.)"}</span>
                  <span style={{color:accent}}>{s.goals} ⚽</span>
                  <span style={{color:dim}}>{s.caps} caps</span>
                  <span style={{color:gold}}>{s.titles>0?s.titles+" 🏆":""}</span>
                </div>
              ))}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>⭐ Player of the Tournament history</div>
              {[...world.potyHistory].reverse().slice(0,25).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                  <span style={{color:dim}}>{b.goals}⚽</span>
                </div>
              ))}
              {world.potyHistory.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.74rem"}}>No awards yet.</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🧤 Golden Glove history</div>
              {[...world.gloveHistory].reverse().slice(0,15).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.24rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                </div>
              ))}
              {world.gloveHistory.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>—</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🌱 Best Young Player history</div>
              {[...world.bypHistory].reverse().slice(0,15).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.24rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name} <span style={{color:dim}}>({b.age})</span></span>
                  <span style={{color:dim}}>{b.goals}⚽</span>
                </div>
              ))}
              {world.bypHistory.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>—</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Golden Boot history</div>
              {[...world.goldenBoots].reverse().slice(0,25).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                  <span style={{color:dim}}>{b.goals} goals</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab===5 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>📖 The Chronicle</div>
            {world.chronicle.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>History hasn't started yet.</div>}
            {[...world.chronicle].reverse().map((c,i)=>(
              <div key={i} style={{display:"flex",gap:10,padding:"0.29rem 0.7rem",fontSize:c.weight>=3?"0.8rem":"0.73rem",borderBottom:`1px solid ${bord}`,color:c.weight>=2?ink:dim}}>
                <span style={{color:accent,minWidth:38}}>{c.year}</span>
                <span>{c.icon} {c.text}</span>
              </div>
            ))}
          </div>
        )}

        {tab===17 && (()=>{
          const past = nations.map(n=>{ const h=n.history.find(x=>x.e!=null&&x.year>=world.year-26); return h&&h.year<=world.year-10&&Math.max(h.r,n.rating)>1325?{n,d:n.rating-h.r}:null; }).filter(Boolean).sort((a,b)=>b.d-a.d);
          const next = nations.filter(n=>n.rating>1300).map(n=>({n,d:explain(world,n).outlook})).sort((a,b)=>b.d-a.d);
          const heat = Object.entries(world.rivalry).sort((a,b)=>b[1]-a[1]).slice(0,8);
          const coaches = nations.filter(n=>n.manager&&world.year-n.manager.since>=2).sort((a,b)=>b.manager.skill-a.manager.skill).slice(0,8);
          const Row=({f,right,sub,color})=>(<div style={{padding:"0.3rem 0.7rem",borderBottom:`1px solid ${bord}`,fontSize:"0.73rem",color:ink}}><div style={{display:"flex",gap:8}}><span style={{flex:1}}><NationLink f={f}/></span><span style={{color:color||gold}}>{right}</span></div>{sub&&<div style={{color:dim,fontSize:"0.64rem"}}>{sub}</div>}</div>);
          const box={background:card,border:`1px solid ${bord}`,borderRadius:8};
          return world.year<START_YEAR ? <div style={{color:dim,textAlign:"center",padding:"2rem",fontSize:"0.78rem"}}>Play a few tournaments and the world starts to move.</div> : (
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(270px,1fr))",gap:10}}>
              <div style={box}><Head note="last 25 years">🚀 Climbing fastest</Head>
                {past.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>Needs about 15 years of history.</div>}
                {past.slice(0,6).map(({n,d})=>{ const w=whyTrend(n,world.year,1); return <Row key={n.flag} f={n.flag} right={"+"+Math.round(d)} color={green} sub={w?"because of "+w.text:"the squad isn't much better: results are running their way"}/>; })}</div>
              <div style={box}><Head note="last 25 years">🥀 Falling fastest</Head>
                {past.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>Needs about 15 years of history.</div>}
                {past.slice(-6).reverse().map(({n,d})=>{ const w=whyTrend(n,world.year,-1); return <Row key={n.flag} f={n.flag} right={"−"+Math.abs(Math.round(d))} color={accent} sub={w?"because of "+w.text:"the squad isn't much worse: results are running against them"}/>; })}</div>
              <div style={box}><Head note="academies already better than the team">🌱 Coming in the next 15 years</Head>
                {next.slice(0,6).map(({n})=><Row key={n.flag} f={n.flag} right={"academies "+Math.round(n.academy)} sub={"youth coming through now: "+Math.round(n.pipeline)+" · ranked "+(power.indexOf(n)+1)}/>)}</div>
              <div style={box}><Head note="living on yesterday's youth">⌛ Borrowed time</Head>
                {next.slice(-6).reverse().map(({n})=><Row key={n.flag} f={n.flag} right={"academies "+Math.round(n.academy)} color={accent} sub={"youth coming through now: "+Math.round(n.pipeline)+" · ranked "+(power.indexOf(n)+1)}/>)}</div>
              <div style={box}><Head>🔥 Hottest rivalries</Head>
                {heat.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>Nobody hates anybody yet.</div>}
                {heat.map(([k,h])=>{ const [a,b]=k.split("|"); return <div key={k} onClick={()=>{setH2hA(a);setH2hB(b);setTab(7);}} style={{padding:"0.3rem 0.7rem",borderBottom:`1px solid ${bord}`,fontSize:"0.73rem",color:ink,cursor:"pointer"}}>{fl(a)} {name(a)} <span style={{color:dim}}>against</span> {fl(b)} {name(b)}<div style={{height:3,background:card2,borderRadius:2,marginTop:3}}><div style={{height:"100%",width:(h*100)+"%",background:accent,borderRadius:2}}/></div></div>; })}</div>
              <div style={box}><Head note="ability, and what they've won there">🧠 Best coaches at work</Head>
                {coaches.map(n=><Row key={n.flag} f={n.flag} right={n.manager.skill} sub={n.manager.name+", since "+n.manager.since+(n.manager.titles?" · "+n.manager.titles+"🏆":"")+(n.manager.edge<0.7?" · worked out by opponents":"")}/>)}</div>
            </div>
          );
        })()}

        {tab===6 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🏅 All-Time Records</div>
            {(()=>{
              const R = world.records;
              const rows = [];
              if(R.biggestUpset) rows.push(["🚨 Biggest shock", `${name(R.biggestUpset.winner)} beat ${name(R.biggestUpset.loser)} (${R.biggestUpset.round}, ${R.biggestUpset.year}) — ${R.biggestUpset.gap} pts apart`]);
              if(R.highestScoring) rows.push(["🎪 Highest-scoring match", `${name(R.highestScoring.a)} ${R.highestScoring.ga}–${R.highestScoring.gb} ${name(R.highestScoring.b)} (${R.highestScoring.year})`]);
              if(R.biggestFinalMargin) rows.push(["💥 Biggest final margin", `${name(R.biggestFinalMargin.a)} ${R.biggestFinalMargin.ga}–${R.biggestFinalMargin.gb} ${name(R.biggestFinalMargin.b)} (${R.biggestFinalMargin.year})`]);
              if(R.bootRecord) rows.push(["👟 Most goals, one tournament", `${R.bootRecord.name} (${fl(R.bootRecord.flag)}) — ${R.bootRecord.goals} in ${R.bootRecord.year}`]);
              if(R.longestDroughtEnded) rows.push(["⏳ Longest drought broken", `${name(R.longestDroughtEnded.flag)} — ${R.longestDroughtEnded.gap} years, ended ${R.longestDroughtEnded.year}`]);
              const droughts = nations.filter(n=>n.lastTitle).map(n=>({n, d:world.year-n.lastTitle})).sort((a,b)=>b.d-a.d).slice(0,3);
              droughts.forEach((x,i)=>rows.push([i===0?"🏜 Longest ACTIVE droughts":"", `${name(x.n.flag)} — ${x.d} years without a title`]));
              const topScorer = allScorers[0];
              if(topScorer) rows.push(["⚽ Most career goals", `${topScorer.name} (${fl(topScorer.flag)}) — ${topScorer.goals}`]);
              if(R.longestUnbeaten) rows.push(["🛡 Longest unbeaten run", `${name(R.longestUnbeaten.flag)} — ${R.longestUnbeaten.len} matches (${R.longestUnbeaten.year})`]);
              if(R.maxTitleStreak && R.maxTitleStreak.len>1) rows.push(["🔁 Most consecutive titles", `${name(R.maxTitleStreak.flag)} — ${R.maxTitleStreak.len} in a row (${R.maxTitleStreak.year})`]);
              if(R.maxKoStreak) rows.push(["📈 Most consecutive QF runs", `${name(R.maxKoStreak.flag)} — ${R.maxKoStreak.len} straight (${R.maxKoStreak.year})`]);
              if(R.mostYearsNo1) rows.push(["👑 Most years ranked #1", `${name(R.mostYearsNo1.flag)} — ${R.mostYearsNo1.years} years`]);
              if(R.mostGoalsOneMatch) rows.push(["🎯 Most goals in one match", `${R.mostGoalsOneMatch.name} (${fl(R.mostGoalsOneMatch.flag)}) — ${R.mostGoalsOneMatch.n} vs ${name(R.mostGoalsOneMatch.vs)} (${R.mostGoalsOneMatch.year})`]);
              if(R.youngestScorer) rows.push(["🌱 Youngest ever scorer", `${R.youngestScorer.name} (${fl(R.youngestScorer.flag)}) — age ${R.youngestScorer.age} (${R.youngestScorer.year})`]);
              if(R.fastestHat) rows.push(["⚡ Fastest hat-trick", `${R.fastestHat.name} (${fl(R.fastestHat.flag)}) — completed by ${R.fastestHat.min}′ (${R.fastestHat.year})`]);
              return rows.map(([k,v],i)=>(
                <div key={i} style={{display:"flex",gap:10,padding:"0.33rem 0.7rem",fontSize:"0.75rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:gold,minWidth:190,fontSize:"0.69rem"}}>{k}</span>
                  <span>{v}</span>
                </div>
              ));
            })()}
            {world.results.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>No records yet.</div>}
          </div>
        )}

        {tab===6 && world.greatFinals.length>0 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginTop:"0.8rem"}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🎭 Greatest finals ever — by drama</div>
            {world.greatFinals.slice(0,10).map((f,i)=>(
              <div key={f.year} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:dim,minWidth:20}}>{i+1}</span>
                <span onClick={()=>{setArchiveYear(f.year);setTab(12);}} style={{color:accent,minWidth:38,cursor:"pointer"}}>{f.year}</span>
                <span style={{flex:1}}>{fl(f.a)} {f.ga}–{f.gb}{f.pens?" (p)":""} {fl(f.b)} — {name(f.winner)} win</span>
                <span style={{color:gold}}>{f.drama}</span>
              </div>
            ))}
          </div>
        )}

        {tab===7 && (
          <div>
            <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:"0.7rem",flexWrap:"wrap"}}>
              {[["A",h2hA,setH2hA],["B",h2hB,setH2hB]].map(([label,val,set])=>(
                <select key={label} value={val||""} onChange={e=>set(e.target.value||null)} style={{padding:"0.4rem",background:card,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.77rem",maxWidth:180}}>
                  <option value="">— nation {label} —</option>
                  {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(n=>(
                    <option key={n.flag} value={n.flag}>{n.name}</option>
                  ))}
                </select>
              ))}
            </div>
            {h2h ? (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                <div style={{padding:"0.6rem",textAlign:"center",borderBottom:`1px solid ${bord}`}}>
                  <span style={{color:gold,fontSize:"0.92rem"}}>{fl(h2hA)} {name(h2hA)} {h2h.aWins} — {h2h.bWins} {name(h2hB)} {fl(h2hB)}</span>
                  <div style={{color:dim,fontSize:"0.66rem",marginTop:2}}>finals meetings: {h2h.meetings.length}</div>
                  {h2h.ledger && <div style={{color:ink,fontSize:"0.74rem",marginTop:5}}>
                    ALL matches ever: {h2h.ledger.m} played · <span style={{color:gold}}>{h2h.ledger.aW}W</span> {h2h.ledger.d}D <span style={{color:gold}}>{h2h.ledger.bW}W</span> · goals {h2h.ledger.aG}–{h2h.ledger.bG} · {h2h.ledger.ko} in knockouts{h2h.ledger.thin && <div style={{color:dim,fontSize:"0.62rem"}}>an old save file dropped part of this record, so wins and goals only cover matches since then</div>}
                  </div>}
                  {(world.rivalry[pairKey(h2hA,h2hB)]||0)>=0.2 && <div style={{color:accent,fontSize:"0.7rem",marginTop:4}}>🔥 {world.rivalry[pairKey(h2hA,h2hB)]>=0.6?"full-blown rivalry":world.rivalry[pairKey(h2hA,h2hB)]>=0.35?"real bad blood":"some history"} right now</div>}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",fontSize:"0.75rem"}}>
                  {[world.nations[h2hA],world.nations[h2hB]].map((n,i)=>(
                    <div key={i} style={{padding:"0.5rem 0.8rem",borderRight:i===0?`1px solid ${bord}`:"none",color:ink}}>
                      <div><span style={{color:gold}}>🥇 {n.titles}</span> <span style={{color:silver}}>🥈 {n.finals-n.titles}</span> <span style={{color:bronze}}>🥉 {n.podiums-n.finals}</span></div>
                      <div style={{color:dim,marginTop:3}}>{n.podiums} total podiums</div>
                      <div style={{color:dim,marginTop:4}}>power {Math.round(n.rating)}</div>
                    </div>
                  ))}
                </div>
                {h2h.meetings.length>0 && (
                  <div style={{borderTop:`1px solid ${bord}`}}>
                    {h2h.meetings.map(m=>(
                      <div key={m.year} style={{display:"flex",gap:10,padding:"0.27rem 0.8rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                        <span style={{color:accent,minWidth:38}}>{m.year}</span>
                        <span>{name(m.winner)} beat {name(m.loser)} {Math.max(m.ga,m.gb)}–{Math.min(m.ga,m.gb)}{m.pens?" (p)":""} in the final</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : <div style={{color:dim,fontSize:"0.77rem",textAlign:"center"}}>Pick two nations to compare their entire history.</div>}
            {topRivalries.length>0 && (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginTop:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🔥 Fiercest rivalries — most knockout meetings ever</div>
                {topRivalries.map(([k,v])=>{
                  const [fa,fb]=k.split("|");
                  return (
                    <div key={k} onClick={()=>{setH2hA(fa);setH2hB(fb);}} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",color:ink}}>
                      <span style={{flex:1}}>{fl(fa)} {name(fa)} vs {fl(fb)} {name(fb)}</span>
                      <span style={{color:accent}}>{v.ko} KO clashes</span>
                      <span style={{color:dim}}>{v.m} total</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab===12 && (
          <div>
            <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"center",marginBottom:"0.7rem",maxHeight:110,overflowY:"auto"}}>
              {[...new Set(world.archive.map(a=>Math.floor(a.year/100)))].length>1 && (
                <select value={archCentury} onChange={e=>setArchiveYear(world.archive.filter(a=>Math.floor(a.year/100)===+e.target.value).at(-1).year)} style={{background:card2,color:gold,border:`1px solid ${gold}`,borderRadius:4,fontFamily:"inherit",fontSize:"0.68rem"}}>
                  {[...new Set(world.archive.map(a=>Math.floor(a.year/100)))].reverse().map(c=><option key={c} value={c}>{c}00s</option>)}
                </select>
              )}
              {world.archive.filter(a=>Math.floor(a.year/100)===archCentury).reverse().map(a=>(
                <button key={a.year} onClick={()=>{setArchiveYear(a.year); setOpenMatch(null);}} style={{padding:"0.28rem 0.5rem",background:archiveYear===a.year?card2:"transparent",border:`1px solid ${archiveYear===a.year?gold:bord}`,borderRadius:4,color:archiveYear===a.year?gold:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.68rem"}}>{a.year}</button>
              ))}
            </div>
            <div style={{textAlign:"center",marginBottom:"0.6rem"}}>
              <button onClick={()=>{
                const L=[];
                L.push("THE LEDGER — COMPLETE ALMANAC ("+START_YEAR+"–"+world.year+")");
                L.push("=".repeat(50));
                L.push(""); L.push("ROLL OF CHAMPIONS");
                world.results.forEach(r=>L.push(r.year+"  1. "+name(r.first)+"   2. "+name(r.second)+"   3. "+name(r.third)+(r.boot?"   Boot: "+r.boot.name+" ("+r.boot.goals+")":"")));
                L.push(""); L.push("ALL-TIME TABLE (gold/silver/bronze/total)");
                allTime.forEach((nn,i)=>L.push((i+1)+". "+nn.name+"  "+nn.titles+"/"+(nn.finals-nn.titles)+"/"+(nn.podiums-nn.finals)+"/"+nn.podiums));
                L.push(""); L.push("GOAT TOP 50 (legacy)");
                const act=nations.flatMap(x=>x.squad.map(p=>({name:p.name,flag:x.flag,legacy:legacyScore(p)})));
                [...act,...world.legends.map(l=>({name:l.name,flag:l.flag,legacy:l.legacy}))].sort((a,b)=>b.legacy-a.legacy).slice(0,50).forEach((p,i)=>L.push((i+1)+". "+p.name+" ("+name(p.flag)+") — "+p.legacy));
                L.push(""); L.push("HALL OF FAME");
                world.hof.forEach(h=>L.push(h.inducted+"  "+h.name+" ("+name(h.flag)+") legacy "+h.legacy));
                L.push(""); L.push("THE CHRONICLE");
                world.chronicle.forEach(c=>L.push(c.year+"  "+c.icon+" "+c.text));
                shipFile("the-ledger-almanac-"+world.year+".txt", L.join("\n"), "text/plain", {compress:false});
              }} style={{padding:"0.4rem 0.9rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>📖 download the complete almanac (.txt)</button>
              <button onClick={doExportSave} style={{marginLeft:6,padding:"0.4rem 0.9rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⬇ universe save file (.json)</button>
              <button onClick={()=>fileRef.current&&fileRef.current.click()} style={{marginLeft:6,padding:"0.4rem 0.9rem",background:"transparent",border:`1px solid ${bord}`,borderRadius:6,color:ink,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⬆ load save file</button>

            </div>
            {!arch && <div style={{color:dim,fontSize:"0.77rem",textAlign:"center"}}>Every tournament ever played is preserved here — pick a year. The last 25 are kept match by match. Older ones keep every knockout score, the awards and the front page.</div>}
            {arch && (
              <div>
                <div style={{textAlign:"center",marginBottom:"0.7rem"}}>
                  <div style={{fontSize:"1rem",color:gold}}>🏆 <NationLink f={arch.champion}/> — {arch.year}</div>
                  <div style={{fontSize:"0.76rem",color:silver}}>🥈 <NationLink f={arch.runnerUp}/> · <span style={{color:bronze}}>🥉 <NationLink f={arch.third}/></span></div>
                  {arch.boot && <div style={{fontSize:"0.7rem",color:dim,marginTop:2}}>👟 {arch.boot.name} — {arch.boot.goals} goals</div>}
                  {arch.playerOfTournament && <div style={{fontSize:"0.7rem",color:gold,marginTop:2}}>⭐ PotT: {arch.playerOfTournament.name} ({fl(arch.playerOfTournament.flag)})</div>}
                  {arch.host && <div style={{fontSize:"0.66rem",color:dim,marginTop:2}}>🏟 hosted by {fl(arch.host)} {name(arch.host)}</div>}
                  {arch.qualified && (()=>{
                    const byConf={};
                    arch.qualified.forEach(f=>{const c=CONFED_OF[f]||"?";(byConf[c]=byConf[c]||[]).push(f);});
                    return (
                      <div style={{margin:"0.4rem auto 0",maxWidth:460,fontSize:"0.66rem",color:dim}}>
                        <div style={{color:dim,fontSize:"0.58rem",letterSpacing:"0.15em"}}>THE 64</div>
                        {Object.keys(byConf).map(c=>(<div key={c} style={{marginTop:1}}>{byConf[c].map(f=>fl(f)).join(" ")}</div>))}
                        {arch.qualMisses && arch.qualMisses.length>0 && (
                          <div style={{color:accent,marginTop:3}}>🚫 missed: {arch.qualMisses.map(m=>fl(m.flag)+" (#"+m.rank+")").join("  ")}</div>
                        )}
                        {arch.qualTables && (
                          <button onClick={()=>setArchQualOpen(v=>!v)} style={{marginTop:4,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.6rem",padding:"0.2rem 0.5rem",cursor:"pointer",fontFamily:"inherit"}}>{archQualOpen?"hide":"view"} full qualification tables</button>
                        )}
                      </div>
                    );
                  })()}
                  {archQualOpen && arch.qualTables && (
                    <div style={{margin:"0.5rem auto 0",maxWidth:460,textAlign:"left"}}>
                      <div style={{display:"flex",gap:4,justifyContent:"center",flexWrap:"wrap",marginBottom:5}}>
                        {Object.keys(arch.qualTables).map(c=>(
                          <button key={c} onClick={()=>setQualConf(c)} style={{padding:"0.25rem 0.5rem",background:qualConf===c?card2:"transparent",border:`1px solid ${qualConf===c?gold:bord}`,borderRadius:5,color:qualConf===c?gold:dim,fontSize:"0.62rem",cursor:"pointer",fontFamily:"inherit"}}>{CONFEDS[c]?CONFEDS[c].name:c}</button>
                        ))}
                      </div>
                      <QualTable rows={arch.qualTables[qualConf]||[]}/>
                    </div>
                  )}
                  {(()=>{ const fp=arch.lines?arch:world.frontPages.find(f=>f.year===arch.year); return fp?(
                    <div style={{margin:"0.5rem auto 0",maxWidth:420,textAlign:"left",background:card2,border:`1px solid ${bord}`,borderRadius:6,padding:"0.5rem 0.7rem"}}>
                      {fp.lines.map((l,i)=>(<div key={i} style={{fontSize:"0.66rem",color:i===0?ink:dim,marginTop:i===0?0:2}}>{l}</div>))}
                    </div>):null; })()}
                </div>
                {arch.teamOfTournament && (
                  <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                    <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.74rem"}}>Team of the Tournament</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.66rem",color:ink}}>
                      {arch.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}{x.goals>0?<span style={{color:accent}}> {x.goals}⚽</span>:null}</div>))}
                    </div>
                  </div>
                )}
                {[...(arch.rounds||[])].reverse().map(rd=>(
                  <div key={rd.name} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                    <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem",letterSpacing:"0.1em"}}>{rd.name}</div>
                    {rd.matches.map((m,i)=><MatchRow key={i} m={m} knockout id={"arch"+arch.year+rd.name+i}/>)}
                  </div>
                ))}
                {arch.groupStandings && <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                  <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem"}}>Group standings</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:8,padding:"0.6rem"}}>
                    {arch.groupStandings.map(g=>(
                      <div key={g.group} style={{fontSize:"0.68rem"}}>
                        <div style={{color:gold,marginBottom:2}}>Group {g.group}</div>
                        {g.standings.slice(0,4).map((s,i)=>(
                          <div key={s.flag} style={{color:ink}}>{i+1}. {fl(s.flag)} {name(s.flag)} — {s.Pts}pts</div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>}
                {!arch.groupMatches && <div style={{color:dim,fontSize:"0.66rem",textAlign:"center",fontStyle:"italic"}}>{arch.summarized ? "this year came back from a save file, which keeps results and awards only" : arch.packed ? "from this far back only scores, awards and headlines survive" : "group matches are kept for the last 8 tournaments"}</div>}
              </div>
            )}
          </div>
        )}

        {tab===8 && profileData && (()=>{
          const {n, titles, finals, bronzes, legends, drought} = profileData;
          return (
            <div>
              <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.9rem",marginBottom:"0.7rem"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontSize:"1.15rem",color:gold}}>{fl(n.flag)} {n.name}</div>
                  <button onClick={()=>toggleFav(n.flag)} style={{background:"none",border:`1px solid ${isFav(n.flag)?gold:bord}`,borderRadius:6,color:isFav(n.flag)?gold:dim,cursor:"pointer",padding:"0.3rem 0.6rem",fontFamily:"inherit",fontSize:"0.72rem"}}>{isFav(n.flag)?"⭐ following":"☆ follow"}</button>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,fontSize:"0.8rem",marginTop:"0.7rem",color:ink}}>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥇 GOLD</div><span style={{color:gold}}>{n.titles}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥈 SILVER</div><span style={{color:silver}}>{n.finals-n.titles}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥉 BRONZE</div><span style={{color:bronze}}>{n.podiums-n.finals}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>TOTAL PODIUMS</div>{n.podiums}</div>
                </div>
                <div style={{display:"flex",gap:14,marginTop:"0.55rem",fontSize:"0.74rem",color:ink,alignItems:"center"}}>
                  <span><span style={{color:dim,fontSize:"0.6rem"}}>POWER </span>{Math.round(n.rating)} {n.form>0.35?"🔥":n.form<-0.35?"📉":""}</span>
                  {n.history.length>1 && (()=>{
                    const hs=n.history.slice(-40), min=Math.min(...hs.map(h=>h.r)), max=Math.max(...hs.map(h=>h.r));
                    const W=120,H=26;
                    const pts=hs.map((h,i)=>`${(i/(hs.length-1))*W},${H-((h.r-min)/Math.max(1,max-min))*H}`).join(" ");
                    return <svg width={W} height={H} style={{overflow:"visible"}}><polyline points={pts} fill="none" stroke={gold} strokeWidth="1.5"/></svg>;
                  })()}
                  {n.history.length>1 && <span style={{color:dim,fontSize:"0.58rem"}}>rating trend</span>}
                </div>
                <div style={{marginTop:"0.55rem",fontSize:"0.7rem",color:dim}}>
                  {CONFED_OF[n.flag]?<span>{CONFEDS[CONFED_OF[n.flag]].name} · <span style={{color:green}}>{n.contTitles||0}× {CONFEDS[CONFED_OF[n.flag]].cup}</span></span>:null}
                  {n.manager && <span> · 🧠 {n.manager.name} (since {n.manager.since}{n.manager.titles?`, ${n.manager.titles}🏆`:""})</span>}
                </div>
                {(n.bigWin||n.badLoss) && <div style={{marginTop:"0.35rem",fontSize:"0.66rem",color:dim}}>
                  {n.bigWin && <span>Biggest win: {n.bigWin.forG}–{n.bigWin.agG} vs {name(n.bigWin.opp)} ({n.bigWin.year})</span>}
                  {n.bigWin&&n.badLoss?" · ":""}
                  {n.badLoss && <span>Worst defeat: {n.badLoss.forG}–{n.badLoss.agG} vs {name(n.badLoss.opp)} ({n.badLoss.year})</span>}
                </div>}
                {world.curses[n.flag] && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:accent}}>🃏 CURSED — {world.curses[n.flag].count} consecutive final defeats and counting</div>}
                {(n.unbeatenRun||0)>=10 && <div style={{marginTop:"0.4rem",fontSize:"0.68rem",color:green}}>🛡 currently {n.unbeatenRun} matches unbeaten</div>}
                {drought!==null && drought>15 && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:accent}}>🏜 {drought} years since their last title</div>}
                {n.lastTitle===null && n.podiums>0 && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:dim}}>Still waiting for a first title.</div>}
              </div>
              <WhyPanel n={n}/>
              {titles.length>0 && <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem",padding:"0.5rem 0.8rem",fontSize:"0.74rem",color:ink}}><span style={{color:gold}}>🏆 Titles:</span> {titles.join(", ")}</div>}
              {bronzes.length>0 && <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem",padding:"0.5rem 0.8rem",fontSize:"0.74rem",color:ink}}><span style={{color:bronze}}>🥉 Third places:</span> {bronzes.join(", ")}</div>}
              {finals.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>Finals history</div>
                  {finals.map(f=>(
                    <div key={f.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:f.winner===n.flag?ink:dim}}>
                      <span style={{color:accent,minWidth:38}}>{f.year}</span>
                      <span>{f.winner===n.flag?"WON":"lost"} vs {name(f.winner===n.flag?f.loser:f.winner)} {Math.max(f.ga,f.gb)}–{Math.min(f.ga,f.gb)}{f.pens?" (p)":""}</span>
                    </div>
                  ))}
                </div>
              )}
              {legends.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>National legends</div>
                  {legends.map((l,i)=>(
                    <div key={i} style={{display:"flex",gap:10,padding:"0.27rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                      <span style={{flex:1}}>{l.name} {l.gem?"💎":""}</span>
                      <span style={{color:accent}}>{l.goals}⚽</span>
                      <span style={{color:gold}}>{l.titles>0?l.titles+"🏆":""}</span>
                      <span style={{color:dim}}>{l.debut}–{l.retired}</span>
                    </div>
                  ))}
                </div>
              )}
              {(()=>{
                const poolP = [
                  ...n.squad.map(p=>({name:p.name,pos:p.pos,legacy:legacyScore(p),active:true})),
                  ...world.legends.filter(l=>l.flag===n.flag).map(l=>({name:l.name,pos:l.pos||"MF",legacy:l.legacy,active:false})),
                ];
                const pick=(pos,k)=>poolP.filter(x=>x.pos===pos).sort((a,b)=>b.legacy-a.legacy).slice(0,k);
                const xi=[...pick("GK",1),...pick("DF",4),...pick("MF",4),...pick("FW",2)];
                return xi.length>=6 ? (
                  <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                    <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>All-time national XI</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.68rem",color:ink}}>
                      {xi.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {x.name}{x.active?" ·":""} <span style={{color:dim}}>{x.legacy}</span></div>))}
                    </div>
                  </div>
                ) : null;
              })()}
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>Current squad</div>
                {[...n.squad].sort((a,b)=>b.current-a.current).map(p=>(
                  <div key={p.id} onClick={()=>{setSelPlayer({p,flag:n.flag});setTab(4);}} style={{display:"grid",gridTemplateColumns:"34px 1fr 38px 58px 44px 38px",padding:"0.27rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",color:ink}}>
                    <span style={{color:dim}}>{p.pos}</span>
                    <span>{p.name} {p.gem?"💎":""}</span>
                    <span>{p.current}</span>
                    <span style={{color:dim}}>{p.age} {traj(p)}</span>
                    <span style={{color:dim}}>{p.goals}⚽</span>
                    <span style={{color:gold}}>{p.titles>0?p.titles+"🏆":""}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}


        {tab===13 && (()=>{
          const act = nations.flatMap(n=>n.squad.map(p=>({p, name:p.name, flag:n.flag, pos:p.pos, legacy:legacyScore(p), goals:p.goals, titles:p.titles, poty:p.poty||0, active:true})));
          const rets = world.legends.map(l=>({name:l.name, flag:l.flag, pos:l.pos||"?", legacy:l.legacy, goals:l.goals, titles:l.titles, poty:l.poty||0, active:false}));
          const rankAll = [...act, ...rets].sort((a,b)=>b.legacy-a.legacy).slice(0,40);
          return (
            <div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🐐 All-Time Legacy Ranking <span style={{color:dim,fontSize:"0.6rem"}}>· goals×3 + titles×30 + PotT×20 + ToT×6 + continental×8 + caps×0.15 · active players in white can still climb</span></div>
                {rankAll.map((s,i)=>(
                  <div key={i} onClick={()=>s.p&&setSelPlayer({p:s.p,flag:s.flag})} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 52px 44px 40px 40px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,cursor:s.p?"pointer":"default",color:s.active?ink:dim}}>
                    <span style={{color:i===0?gold:dim}}>{i===0?"👑":i+1}</span>
                    <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{fl(s.flag)} {s.name}{s.active?"":" (ret.)"}</span>
                    <span style={{color:gold,fontWeight:"bold"}}>{s.legacy}</span>
                    <span style={{color:accent}}>{s.goals}⚽</span>
                    <span style={{color:gold}}>{s.titles}🏆</span>
                    <span style={{color:dim}}>{s.poty}⭐</span>
                  </div>
                ))}
              </div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🎖 Hall of Fame</div>
                {world.hof.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.74rem"}}>No inductees yet — immortality is earned.</div>}
                {[...world.hof].reverse().slice(0,30).map((h,i)=>(
                  <div key={i} style={{display:"flex",gap:10,padding:"0.26rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                    <span style={{color:accent,minWidth:38}}>{h.inducted}</span>
                    <span style={{flex:1}}>{fl(h.flag)} {h.name} {h.gem?"💎":""}</span>
                    <span style={{color:gold}}>{h.legacy}</span>
                  </div>
                ))}
              </div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>⚖ Compare any two players</div>
                <div style={{display:"flex",gap:8,justifyContent:"center",padding:"0.6rem",flexWrap:"wrap"}}>
                  {[[cmpA,setCmpA,"A"],[cmpB,setCmpB,"B"]].map(([val,set,lab])=>(
                    <select key={lab} value={val!=null?val:""} onChange={e=>set(e.target.value===""?null:Number(e.target.value))} style={{padding:"0.4rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.72rem",maxWidth:200}}>
                      <option value="">— player {lab} —</option>
                      {rankAll.slice(0,100).map((s,i)=>(<option key={i} value={i}>{s.name} ({s.legacy})</option>))}
                    </select>
                  ))}
                </div>
                {cmpA!=null && cmpB!=null && (()=>{
                  const pa=rankAll[cmpA], pb=rankAll[cmpB];
                  if(!pa||!pb) return null;
                  const row=(label,va,vb)=>(
                    <div style={{display:"grid",gridTemplateColumns:"1fr 90px 1fr",fontSize:"0.72rem",padding:"0.2rem 0.8rem",color:ink}}>
                      <span style={{textAlign:"right",color:va>=vb?gold:dim}}>{va}</span>
                      <span style={{textAlign:"center",color:dim,fontSize:"0.62rem"}}>{label}</span>
                      <span style={{color:vb>=va?gold:dim}}>{vb}</span>
                    </div>
                  );
                  return (
                    <div style={{paddingBottom:"0.6rem"}}>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 90px 1fr",fontSize:"0.76rem",padding:"0.3rem 0.8rem",color:gold}}>
                        <span style={{textAlign:"right"}}>{fl(pa.flag)} {pa.name}</span><span/><span>{fl(pb.flag)} {pb.name}</span>
                      </div>
                      {row("LEGACY",pa.legacy,pb.legacy)}
                      {row("GOALS",pa.goals,pb.goals)}
                      {row("TITLES",pa.titles,pb.titles)}
                      {row("PotT",pa.poty,pb.poty)}
                    </div>
                  );
                })()}
              </div>
              {world.managerLegends.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🧠 Legendary managers</div>
                  {[...world.managerLegends].sort((a,b)=>(b.titles*2+b.contTitles)-(a.titles*2+a.contTitles)).slice(0,15).map((m,i)=>(
                    <div key={i} style={{display:"flex",gap:10,padding:"0.26rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                      <span style={{flex:1}}>{m.name} ({fl(m.flag)})</span>
                      <span style={{color:gold}}>{m.titles}🏆</span>
                      <span style={{color:green}}>{m.contTitles}🌍</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        {tab===9 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Roll of Champions</div>
            {world.results.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>Nothing yet.</div>}
            {[...world.results].reverse().slice(0,rollMore*150).map(r=>(
              <div key={r.year} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`}}>
                <span onClick={()=>{setArchiveYear(r.year);setTab(12);}} style={{color:accent,minWidth:38,cursor:"pointer",textDecoration:"underline",textDecorationColor:"#5a4a33"}}>{r.year}</span>
                <span style={{color:gold,flex:1}}><NationLink f={r.first}/></span>
                <span style={{color:silver,flex:1}}><NationLink f={r.second}/></span>
                <span style={{color:bronze,flex:1}}><NationLink f={r.third}/></span>
              </div>
            ))}
            {world.results.length>rollMore*150 && <button onClick={()=>setRollMore(x=>x+1)} style={{width:"100%",padding:"0.5rem",background:"none",border:"none",color:gold,fontFamily:"inherit",fontSize:"0.72rem"}}>show older</button>}
          </div>
        )}

        {tab===10 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>All-Time Table</div>
            <div style={{display:"grid",gridTemplateColumns:"24px minmax(0,1fr) 38px 38px 38px 44px",padding:"0.22rem 0.7rem",fontSize:"0.62rem",color:dim}}>
              <span>#</span><span>Nation</span><span>🥇</span><span>🥈</span><span>🥉</span><span>TOT</span>
            </div>
            {allTime.slice(0,50).map((n,i)=>(
              <div key={n.flag} style={{display:"grid",gridTemplateColumns:"24px minmax(0,1fr) 38px 38px 38px 44px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:dim}}>{i+1}</span>
                <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={n.flag}/>{isFav(n.flag)?" ⭐":""}</span>
                <span style={{color:gold}}>{n.titles}</span>
                <span style={{color:silver}}>{n.finals-n.titles}</span>
                <span style={{color:bronze}}>{n.podiums-n.finals}</span>
                <span style={{color:dim}}>{n.podiums}</span>
              </div>
            ))}
            {allTime.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>No podiums yet.</div>}
          </div>
        )}

        {tab===14 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🏆 Official World Ranking <span style={{color:dim,fontSize:"0.6rem"}}>· results of the last 8 tournaments, recency-weighted · this is reputation — Live Power is reality</span></div>
            {world.officialRank.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.76rem"}}>No ranking until a tournament is played.</div>}
            {world.officialRank.slice(0,40).map(r=>(
              <div key={r.flag} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 56px 40px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:r.pos===1?gold:dim}}>{r.pos}</span>
                <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={r.flag}/>{isFav(r.flag)?" ⭐":""}</span>
                <span style={{color:dim}}>{r.pts}</span>
                <span style={{color:r.move>0?green:r.move<0?accent:dim,fontSize:"0.68rem"}}>{r.move>0?"▲"+r.move:r.move<0?"▼"+(-r.move):"—"}</span>
              </div>
            ))}
          </div>
        )}

        {tab===15 && (
          <div>
            {world.genReviews.length===0 && <div style={{color:dim,fontSize:"0.77rem",textAlign:"center",padding:"2rem"}}>The first generation closes in 1924. History needs time.</div>}
            {[...world.genReviews].reverse().map(g=>(
              <div key={g.genNo} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.45rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.82rem"}}>Generation {g.genNo} · {g.start}–{g.end}</div>
                <div style={{padding:"0.55rem 0.8rem",fontSize:"0.74rem",color:ink}}>
                  <div>👑 Nation of the generation: <NationLink f={g.topNation}/></div>
                  {g.bestPlayer && <div style={{marginTop:4}}>⭐ Player of the generation: {fl(g.bestPlayer.flag)} {g.bestPlayer.name} ({g.bestPlayer.awards}× PotT)</div>}
                  {g.definingFinal && <div style={{marginTop:4}}>🎭 Defining final: <span onClick={()=>{setArchiveYear(g.definingFinal.year);setTab(12);}} style={{color:accent,cursor:"pointer"}}>{g.definingFinal.year}</span> — {fl(g.definingFinal.a)} {g.definingFinal.ga}–{g.definingFinal.gb}{g.definingFinal.pens?" (p)":""} {fl(g.definingFinal.b)}</div>}
                  <div style={{marginTop:6,color:dim,fontSize:"0.68rem"}}>THE BIG 10 OF THE ERA</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:3}}>
                    {g.big10.map((f,i)=>(<span key={f} style={{fontSize:"0.72rem",color:i===0?gold:ink}}>{i+1}.{fl(f)}</span>))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab===16 && (()=>{
          const src = P ? {tables:P.qualTables, host:P.host, year:P.year}
                        : world.archive.length ? {tables:world.archive[world.archive.length-1].qualTables, host:world.archive[world.archive.length-1].host, year:world.archive[world.archive.length-1].year}
                        : null;
          if(!src || !src.tables) return <div style={{color:dim,textAlign:"center",padding:"2rem",fontSize:"0.78rem"}}>Qualification tables appear once the reformed era begins — play a tournament.</div>;
          return (
            <div>
              <div style={{textAlign:"center",fontSize:"0.72rem",color:dim,marginBottom:"0.5rem"}}>Qualification campaign · {src.year} · 🏟 {fl(src.host)} {name(src.host)} qualified automatically as hosts</div>
              <div style={{display:"flex",gap:5,justifyContent:"center",flexWrap:"wrap",marginBottom:"0.6rem"}}>
                {Object.keys(src.tables).map(c=>(
                  <button key={c} onClick={()=>setQualConf(c)} style={{padding:"0.32rem 0.6rem",background:qualConf===c?card2:"transparent",border:`1px solid ${qualConf===c?gold:bord}`,borderRadius:6,color:qualConf===c?gold:dim,fontSize:"0.68rem",cursor:"pointer",fontFamily:"inherit"}}>{CONFEDS[c]?CONFEDS[c].name:c}</button>
                ))}
              </div>
              <QualTable rows={src.tables[qualConf]||[]}/>
            </div>
          );
        })()}

        {tab===11 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Live Power <span style={{color:dim,fontSize:"0.6rem"}}>· moves after every match: what the winner gains, the loser gives up</span></div>
            {power.slice(0,30).map((n,i)=>{
              const mom = n.form>0.6?"🔥":n.form>0.25?"📈":n.form<-0.25?"📉":"·";
              return (
                <div key={n.flag} style={{display:"grid",gridTemplateColumns:"24px 1fr 58px 32px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:dim}}>{i+1}</span>
                  <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={n.flag}/>{isFav(n.flag)?" ⭐":""}</span>
                  <span style={{color:dim}}>{Math.round(n.rating)}</span>
                  <span>{mom}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
