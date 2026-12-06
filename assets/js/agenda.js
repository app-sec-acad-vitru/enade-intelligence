(()=>{
 const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
 const date=s=>s?new Intl.DateTimeFormat("pt-BR",{dateStyle:"long",timeZone:"UTC"}).format(new Date(s+"T12:00:00Z")):"Data não informada";
 const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate());};
 const day=s=>new Date(s+"T00:00:00");
 const types={exam_application:"Aplicação de avaliação",exam_reapplication:"Reaplicação",individual_result:"Resultado individual",data_release:"Divulgação de dados / resultados"};
 const modalityNames={"enade_bacharelado_cst":"ENADE — Bacharelados e CST","enade_licenciaturas_teorica_pnd":"ENADE das Licenciaturas — PND / Avaliação Teórica","enade_licenciaturas_pratica":"ENADE das Licenciaturas — Avaliação da Prática","enamed_medicina":"ENAMED — Medicina"};
 let events=[];
 function temporal(e){const t=today(),start=day(e.start_date),end=day(e.end_date||e.start_date);if(t<start)return "upcoming";if(t>end)return "past";return "today";}
 function temporalLabel(s){return s==="upcoming"?"Próximo":s==="past"?"Encerrado":"Hoje";}
 function renderKpis(){
  const counts={upcoming:0,past:0,today:0};events.forEach(e=>counts[temporal(e)]++);
  const official=events.filter(e=>e.date_status==="officially_published").length;
  $("agendaKpis").innerHTML=[["Eventos cadastrados",events.length],["Próximos eventos",counts.upcoming],["Encerrados",counts.past],["Datas publicadas no catálogo",official]].map(([l,v])=>'<div class="course-kpi"><b>'+v+'</b><small>'+l+'</small></div>').join("");
 }
 function render(){
  const q=$("agendaSearch").value.trim().toLocaleLowerCase("pt-BR"),mod=$("agendaModality").value,status=$("agendaStatus").value;
  const filtered=events.filter(e=>(!q||[e.title,e.event_type,modalityNames[e.modality_id],e.edition_id].join(" ").toLocaleLowerCase("pt-BR").includes(q))&&(!mod||e.modality_id===mod)&&(!status||temporal(e)===status)).sort((a,b)=>a.start_date.localeCompare(b.start_date));
  $("agendaList").innerHTML=filtered.length?filtered.map(e=>{const state=temporal(e),official=e.date_status==="officially_published",isForecast=e.event_type==="data_release"&&/previsão/i.test(e.title);return '<article class="agenda-event"><div class="agenda-date"><b>'+esc(new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short",timeZone:"UTC"}).format(day(e.start_date)).replace(".",""))+'</b><small>'+esc(new Intl.DateTimeFormat("pt-BR",{year:"numeric",timeZone:"UTC"}).format(day(e.start_date)))+'</small></div><div class="agenda-event-main"><div class="agenda-event-tags"><span class="agenda-state '+state+'">'+temporalLabel(state)+'</span><span class="agenda-kind">'+esc(types[e.event_type]||e.event_type||"Evento")+'</span>'+(isForecast?'<span class="agenda-forecast">Previsão</span>':"")+'</div><h3>'+esc(e.title)+'</h3><p>'+esc(modalityNames[e.modality_id]||e.modality_id||"Modalidade não informada")+'</p><div class="agenda-event-meta"><span><b>Data:</b> '+date(e.start_date)+(e.end_date&&e.end_date!==e.start_date?" a "+date(e.end_date):"")+'</span><span><b>Registro:</b> '+(official?"Data publicada oficialmente":"Status da data não confirmado")+'</span></div><a href="'+esc(e.source_url||"#")+'" target="_blank" rel="noopener">Consultar fonte de referência ↗</a></div></article>';}).join(""):'<div class="panel empty"><strong>⌕</strong><h3>Nenhum evento encontrado</h3><p>Altere os filtros para consultar outros eventos do catálogo.</p></div>';
  $("agendaUpdated").textContent=filtered.length+" de "+events.length+" eventos";
 }
 async function init(){try{const res=await fetch("data/catalog.json",{cache:"no-store"});if(!res.ok)throw Error("HTTP "+res.status);const data=await res.json();events=(data.events||[]).filter(e=>e.start_date);const modalities=[...new Set(events.map(e=>e.modality_id).filter(Boolean))];$("agendaModality").innerHTML='<option value="">Todas as modalidades</option>'+modalities.map(m=>'<option value="'+esc(m)+'">'+esc(modalityNames[m]||m)+'</option>').join("");renderKpis();render();["agendaSearch","agendaModality","agendaStatus"].forEach(id=>$(id).addEventListener(id==="agendaSearch"?"input":"change",render));}catch(e){$("agendaUpdated").textContent="Falha ao carregar";$("agendaList").innerHTML='<div class="panel empty"><strong>!</strong><h3>Não foi possível carregar a agenda</h3><p>'+esc(e.message)+'</p></div>';}}
 init();
})();