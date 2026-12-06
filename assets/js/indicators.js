(()=>{
 const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
 const fmt=n=>new Intl.NumberFormat("pt-BR").format(n||0);
 async function load(){try{
  const [matrixRes,portfolioRes]=await Promise.all([fetch("data/course-enade-matrix-2026.json",{cache:"no-store"}),fetch("data/portfolio-crosswalk.json",{cache:"no-store"})]);
  if(!matrixRes.ok||!portfolioRes.ok)throw Error("Não foi possível carregar as bases de indicadores.");
  const matrix=await matrixRes.json(),portfolio=await portfolioRes.json(),snap=matrix.institutional_base_snapshot||{},brands=snap.brands||{},tracks=matrix.tracks||[];
  const areas=tracks.reduce((n,t)=>n+(t.areas||[]).length,0);
  const kpis=[["Registros ativos na base e-MEC",snap.active_records],["Registros sem CINE completo",snap.active_records_missing_cine_code_or_label],["Áreas na matriz 2026",areas],["Registros de Licenciatura ativos",snap.active_licenciatura_records]];
  $("indicatorKpis").innerHTML=kpis.map(([label,value])=>'<div class="course-kpi"><b>'+fmt(value)+'</b><small>'+esc(label)+'</small></div>').join("");
  $("indicatorsReference").textContent="Referência: "+(snap.reference_date||matrix.reference_year||"não informada");
  const degrees=["Bacharelado","Licenciatura","Tecnologico"];
  $("indicatorBrandBreakdown").innerHTML='<div class="indicator-brand-table"><div class="indicator-brand-head"><span>Marca</span>'+degrees.map(x=>'<span>'+esc(x==="Tecnologico"?"Tecnológico":x)+'</span>').join("")+'<span>Total</span></div>'+Object.entries(brands).map(([brand,data])=>'<div class="indicator-brand-row"><b>'+esc(brand)+'</b>'+degrees.map(d=>'<span>'+fmt(data[d]||0)+'</span>').join("")+'<strong>'+fmt(data.total||0)+'</strong></div>').join("")+'</div><p class="indicator-foot">Total de registros ativos por marca; não deduplicados por curso ou local de oferta.</p>';
  const lic=snap.active_licenciatura_records||0,licMatch=snap.active_licenciatura_records_matching_21_cine_rules||0,licNo=snap.active_licenciatura_records_not_matching_21_cine_rules||0;
  $("indicatorTrackCoverage").innerHTML=tracks.map(t=>{const n=(t.areas||[]).length;let desc=n+" áreas cadastradas";if(t.id==="licenciaturas")desc=n+" áreas · "+fmt(licMatch)+" de "+fmt(lic)+" registros ativos de Licenciatura coincidem com as 21 regras CINE";return '<div class="indicator-track"><div><b>'+esc(t.name)+'</b><strong>'+fmt(n)+'</strong></div><div class="indicator-track-bar"><span style="width:'+Math.min(100,n/Math.max(1,areas)*100)+'%"></span></div><small>'+esc(desc)+'</small></div>';}).join("");
  const items=[["Registros ativos sem código/rótulo CINE completo",snap.active_records_missing_cine_code_or_label,"Revisar cadastro oficial por código de curso e IES."],["Licenciaturas sem correspondência nas 21 regras",licNo,"Não significa dispensa; verificar grau, CINE e ciclo avaliativo."],["Cursos no catálogo público sem validação e-MEC/CINE",(portfolio.courses||[]).filter(x=>x.regulatory_validation==="pending_eMEC_and_CINE_crosscheck").length,"Catálogo público não comprova situação ativa nem enquadramento oficial."],["Resultados oficiais ENADE/CPC/IGC",null,"Base de resultados ainda não integrada; não calcular médias ou rankings."]];
  $("indicatorPendencies").innerHTML=items.map(([label,value,desc])=>'<div class="indicator-pendency"><div><b>'+esc(label)+'</b><p>'+esc(desc)+'</p></div><strong>'+(value===null?"Pendente":fmt(value))+'</strong></div>').join("");
 }catch(e){$("indicatorsReference").textContent="Falha ao carregar";$("indicatorKpis").innerHTML='<div class="panel empty"><h3>Não foi possível carregar os indicadores</h3><p>'+esc(e.message)+'</p></div>';}}
 load();
})();