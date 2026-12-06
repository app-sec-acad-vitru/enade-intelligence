(() => {
  const fileInput=document.getElementById("courseBaseFile");
  if(!fileInput) return;
  const $=id=>document.getElementById(id);
  let rules=[], allAreas=[], rows=[], page=1;
  const pageSize=50;
  const norm=v=>String(v??"").trim();
  const key=(degree,cine)=>degree+"|"+cine;
  const degreeAliases={"Bacharelado":"Bacharelado","Licenciatura":"Licenciatura","Tecnológico":"Tecnológico","Tecnologico":"Tecnológico"};
  function makeRules(matrix){
    const map=new Map(), cineDegrees=new Map(), areas=[];
    (matrix.tracks||[]).forEach(track=>(track.areas||[]).forEach(area=>{
      areas.push({track:track.name,area:area.assessment_area,degree:degreeAliases[area.degree_required]||area.degree_required,codes:area.cine_codes||[]});
      const degree=degreeAliases[area.degree_required]||area.degree_required;
      (area.cine_codes||[]).forEach(code=>{
        map.set(key(degree,norm(code)),{track:track.name,area:area.assessment_area,act:area.normative_source,url:area.source_url});
        if(!cineDegrees.has(norm(code))) cineDegrees.set(norm(code),new Set());
        cineDegrees.get(norm(code)).add(degree);
      });
    }));
    return {map,cineDegrees,areas};
  }
  function classify(record,ruleSet){
    const degree=degreeAliases[norm(record["GRAU"])]||norm(record["GRAU"]);
    const cine=norm(record["CÓDIGO CINE RÓTULO"]);
    const match=ruleSet.map.get(key(degree,cine));
    if(!cine||cine==="—") return {status:"divergencia_cadastral"};
    if(match) return {status:"enquadrado_candidato",...match};
    if(ruleSet.cineDegrees.has(cine)) return {status:"divergencia_cadastral",note:"Código CINE consta na matriz, mas o grau acadêmico não corresponde."};
    return {status:"nao_enquadrado_na_matriz"};
  }
  function cell(tr,text){const td=document.createElement("td");td.textContent=text;tr.append(td);}
  const labelStatus=s=>s==="enquadrado_candidato"?"Enquadrado candidato":s==="divergencia_cadastral"?"Divergência cadastral":"Sem correspondência";
  function addBarList(targetId,groups){
    const target=$(targetId);if(!target)return;target.replaceChildren();
    const max=Math.max(1,...groups.map(g=>g.total));
    groups.forEach(g=>{
      const row=document.createElement("div");row.className="course-bar-row";
      const head=document.createElement("div");head.className="course-bar-head";
      const name=document.createElement("b");name.textContent=g.name;
      const count=document.createElement("span");count.textContent=g.total.toLocaleString("pt-BR")+" cursos";
      head.append(name,count);
      const bar=document.createElement("div");bar.className="course-bar";
      [["enquadrado_candidato","matched"],["divergencia_cadastral","issues"],["nao_enquadrado_na_matriz","unmatched"]].forEach(([status,cls])=>{
        const n=g[status]||0;if(!n)return;const seg=document.createElement("i");seg.className=cls;seg.style.width=(n/max*100)+"%";seg.title=labelStatus(status)+": "+n;bar.append(seg);
      });
      row.append(head,bar);target.append(row);
    });
  }
  function renderImpactTables(){
    const build=(targetId,groupFn,labelFn)=>{const host=$(targetId);if(!host)return;const groups=new Map();rows.forEach(r=>{const k=groupFn(r);const x=groups.get(k)||{label:labelFn(r),total:0,enquadrado_candidato:0,divergencia_cadastral:0,nao_enquadrado_na_matriz:0};x.total++;x[r.status]=(x[r.status]||0)+1;groups.set(k,x);});const data=[...groups.values()].sort((a,b)=>b.total-a.total);if(!data.length){host.textContent="Sem registros para apresentar.";return;}const table=document.createElement("table");table.className="course-mini-table";const head=document.createElement("thead"),trh=document.createElement("tr");["Unidade / agrupamento","Ativos","Candidatos","Divergências","Sem correspondência"].forEach(v=>{const th=document.createElement("th");th.textContent=v;trh.append(th);});head.append(trh);table.append(head);const body=document.createElement("tbody");data.forEach(x=>{const tr=document.createElement("tr");[x.label,x.total,x.enquadrado_candidato,x.divergencia_cadastral,x.nao_enquadrado_na_matriz].forEach(v=>{const td=document.createElement("td");td.textContent=typeof v==="number"?v.toLocaleString("pt-BR"):v;tr.append(td);});body.append(tr);});table.append(body);host.replaceChildren(table);};
    build("impactByIes",r=>String(r["CÓDIGO DA IES"]||"Sem código")+"|"+String(r["NOME DA IES"]||"IES não identificada"),r=>String(r["CÓDIGO DA IES"]||"Sem código")+" · "+String(r["NOME DA IES"]||"IES não identificada"));
    build("impactByModality",r=>norm(r["MODALIDADE"])+"|"+norm(r["GRAU"]),r=>(norm(r["MODALIDADE"])||"Modalidade não informada")+" · "+(norm(r["GRAU"])||"Grau não informado"));
  }
  function populateImpactFilters(){
    const fill=(id,values)=>{const el=$(id);if(!el)return;const selected=el.value;el.innerHTML=el.options[0].outerHTML;[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR")).forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;el.append(o);});if([...el.options].some(o=>o.value===selected))el.value=selected;};
    fill("courseIes",rows.map(r=>String(r["CÓDIGO DA IES"]||"")+" · "+String(r["NOME DA IES"]||"IES não identificada")));
    fill("courseModality",rows.map(r=>norm(r["MODALIDADE"])));
  }
  const workflowKey="enade-intelligence-course-workflow-v1";
  let workflowState={};
  try{workflowState=JSON.parse(localStorage.getItem(workflowKey)||"{}")||{};}catch(e){workflowState={};}
  const workflowId=r=>[r["CÓDIGO DA IES"],r["CÓDIGO DO CURSO"],r["CÓDIGO CINE RÓTULO"],r.GRAU].map(v=>String(v??"").trim()).join("::");
  const workflowDefault=r=>r.status==="enquadrado_candidato"?"Pendente de análise":r.status==="divergencia_cadastral"?"Correção cadastral necessária":"Pendente de análise";
  function saveWorkflow(id,field,value){workflowState[id]={...(workflowState[id]||{}),[field]:value};try{localStorage.setItem(workflowKey,JSON.stringify(workflowState));}catch(e){$("workflowSummary").textContent="Não foi possível salvar neste navegador. Exporte o acompanhamento CSV.";}}
  function renderWorkflow(){
    const host=$("courseWorkflowTable");if(!host||!rows.length)return;
    const records=rows.map(r=>{const id=workflowId(r),saved=workflowState[id]||{};return {r,id,status:saved.status||workflowDefault(r),note:saved.note||""};});
    const term=($("workflowSearch")?.value||"").toLocaleLowerCase("pt-BR"),filter=$("workflowStatusFilter")?.value||"";
    const filtered=records.filter(x=>{const hay=[x.r.MARCA,x.r["NOME DA IES"],x.r["NOME DO CURSO"],x.r["CÓDIGO DO CURSO"],x.r["CÓDIGO CINE RÓTULO"]].join(" ").toLocaleLowerCase("pt-BR");return (!term||hay.includes(term))&&(!filter||x.status===filter);});
    const counts={};records.forEach(x=>counts[x.status]=(counts[x.status]||0)+1);
    $("workflowSummary").innerHTML=Object.entries(counts).map(([k,v])=>'<div><b>'+v.toLocaleString("pt-BR")+'</b><small>'+k+'</small></div>').join("");
    if(!filtered.length){host.textContent="Nenhum registro encontrado para os filtros selecionados.";return;}
    const table=document.createElement("table");table.className="course-table workflow-table";const head=document.createElement("thead"),hr=document.createElement("tr");["Marca / IES","Curso / código e-MEC","Grau / modalidade","CINE / área ENADE","Resultado do cruzamento","Acompanhamento","Observação","Plano de ação"].forEach(t=>{const th=document.createElement("th");th.textContent=t;hr.append(th);});head.append(hr);table.append(head);
    const body=document.createElement("tbody");filtered.forEach(x=>{const r=x.r,tr=document.createElement("tr");[String(r.MARCA||"")+" · "+String(r["NOME DA IES"]||""),String(r["NOME DO CURSO"]||"")+" · "+String(r["CÓDIGO DO CURSO"]||""),String(r.GRAU||"")+" · "+String(r.MODALIDADE||""),String(r["CÓDIGO CINE RÓTULO"]||"Ausente")+" · "+String(r.area||r["CINE RÓTULO"]||"—"),labelStatus(r.status)].forEach(v=>cell(tr,v));
      const tdStatus=document.createElement("td"),select=document.createElement("select");select.className="workflow-select";["Pendente de análise","Em validação técnica","Correção cadastral necessária","Validado","Sem ação nesta edição"].forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;select.append(o);});select.value=x.status;select.addEventListener("change",()=>{saveWorkflow(x.id,"status",select.value);renderWorkflow();});tdStatus.append(select);tr.append(tdStatus);
      const tdNote=document.createElement("td"),input=document.createElement("input");input.className="workflow-note";input.type="text";input.placeholder="Registrar evidência ou encaminhamento";input.value=x.note;input.addEventListener("change",()=>saveWorkflow(x.id,"note",input.value));tdNote.append(input);tr.append(tdNote);const tdAction=document.createElement("td"),actionButton=document.createElement("button");actionButton.type="button";actionButton.className="course-export workflow-create-action";actionButton.textContent="Criar ação";actionButton.addEventListener("click",()=>window.ENadeActionPlan?.createFromCourse({brand:r.MARCA,iesCode:r["CÓDIGO DA IES"],iesName:r["NOME DA IES"],courseCode:r["CÓDIGO DO CURSO"],courseName:r["NOME DO CURSO"],degree:r.GRAU,modality:r.MODALIDADE,cineCode:r["CÓDIGO CINE RÓTULO"],cineLabel:r["CINE RÓTULO"],track:r.track,area:r.area,status:r.status,note:r.note,workflowStatus:x.status,workflowNote:x.note}));tdAction.append(actionButton);tr.append(tdAction);body.append(tr);});table.append(body);host.replaceChildren(table);
  }
  function exportWorkflow(){const cols=["MARCA","CÓDIGO DA IES","NOME DA IES","CÓDIGO DO CURSO","NOME DO CURSO","GRAU","MODALIDADE","CÓDIGO CINE RÓTULO","CINE RÓTULO","track","area","status","workflow_status","workflow_note"];const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const data=rows.map(r=>{const s=workflowState[workflowId(r)]||{};return {...r,workflow_status:s.status||workflowDefault(r),workflow_note:s.note||""};});const csv="\\uFEFF"+[cols.map(q).join(";"),...data.map(r=>cols.map(k=>q(r[k])).join(";"))].join("\\r\\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="ENADE_2026_Acompanhamento_Cursos_IES.csv";a.click();URL.revokeObjectURL(url);}
  function renderDashboard(){
    const panel=$("courseExecutive");if(!panel)return;panel.hidden=false;
    const count=s=>rows.filter(r=>r.status===s).length;
    renderImpactTables();
    renderWorkflow();
    const matched=count("enquadrado_candidato"),issues=count("divergencia_cadastral"),unmatched=count("nao_enquadrado_na_matriz");
    const pct=rows.length?Math.round(matched/rows.length*100):0;
    const kpis=[["Cursos ativos",rows.length],["Enquadrados candidatos",matched],["Divergências cadastrais",issues],["Sem correspondência",unmatched],["Cobertura candidata",pct+"%"]];
    $("courseKpis").replaceChildren();
    kpis.forEach(([name,value])=>{const card=document.createElement("div");card.className="course-kpi";const strong=document.createElement("b");strong.textContent=typeof value==="number"?value.toLocaleString("pt-BR"):value;const small=document.createElement("small");small.textContent=name;card.append(strong,small);$("courseKpis").append(card);});
    const brands=[...new Set(rows.map(r=>norm(r["MARCA"])||"Sem marca"))].sort();
    addBarList("courseByBrand",brands.map(name=>{const subset=rows.filter(r=>(norm(r["MARCA"])||"Sem marca")===name);return {name,total:subset.length,enquadrado_candidato:subset.filter(r=>r.status==="enquadrado_candidato").length,divergencia_cadastral:subset.filter(r=>r.status==="divergencia_cadastral").length,nao_enquadrado_na_matriz:subset.filter(r=>r.status==="nao_enquadrado_na_matriz").length};}));
    const tracks=[...new Set(rows.filter(r=>r.track).map(r=>r.track))].sort();
    const groups=tracks.map(name=>{const subset=rows.filter(r=>r.track===name);return {name,total:subset.length,enquadrado_candidato:subset.length};});
    groups.push({name:"Sem correspondência / divergência",total:unmatched+issues,nao_enquadrado_na_matriz:unmatched,divergencia_cadastral:issues});
    addBarList("courseByTrack",groups);
    const missing=allAreas.filter(a=>!rows.some(r=>r.status==="enquadrado_candidato"&&r.track===a.track&&r.area===a.area));
    const missingHost=$("courseMissingAreas");missingHost.replaceChildren();
    if(!missing.length){missingHost.textContent="Todas as áreas da matriz possuem ao menos um registro correspondente na base.";}
    else{
      const byTrack={};missing.forEach(a=>(byTrack[a.track]??=[]).push(a));
      Object.entries(byTrack).forEach(([track,areas])=>{
        const section=document.createElement("div");section.className="course-missing-group";
        const heading=document.createElement("b");heading.textContent=track+" · "+areas.length+" área(s)";
        const list=document.createElement("ul");areas.forEach(a=>{const li=document.createElement("li");li.textContent=a.area+" ("+a.codes.join(", ")+")";list.append(li);});
        section.append(heading,list);missingHost.append(section);
      });
    }
    const unmapped=rows.filter(r=>r.status==="nao_enquadrado_na_matriz");
    const cineCounts=new Map();
    unmapped.forEach(r=>{const code=norm(r["CÓDIGO CINE RÓTULO"])||"Sem código";const label=norm(r["CINE RÓTULO"])||"Rótulo ausente";const k=code+"|"+label;const item=cineCounts.get(k)||{code,label,count:0,degrees:new Set()};item.count++;item.degrees.add(norm(r["GRAU"]));cineCounts.set(k,item);});
    const topCine=[...cineCounts.values()].sort((a,b)=>b.count-a.count).slice(0,12);
    const cineHost=$("courseUnmappedCine");cineHost.replaceChildren();
    if(!topCine.length){cineHost.textContent="Não há registros CINE fora das regras estruturadas.";}
    else{
      const table=document.createElement("table");table.className="course-mini-table";
      const thead=document.createElement("thead"),trh=document.createElement("tr");
      ["Código CINE","Rótulo","Grau","Registros"].forEach(t=>{const th=document.createElement("th");th.textContent=t;trh.append(th);});thead.append(trh);table.append(thead);
      const tbody=document.createElement("tbody");
      topCine.forEach(item=>{const tr=document.createElement("tr");[item.code,item.label,[...item.degrees].join(", "),item.count.toLocaleString("pt-BR")].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});tbody.append(tr);});
      table.append(tbody);cineHost.append(table);
    }
    const issueRows=rows.filter(r=>r.status==="divergencia_cadastral");
    $("courseIssueCount").textContent=issueRows.length.toLocaleString("pt-BR");
    const issueList=$("courseIssueList");issueList.replaceChildren();
    if(!issueRows.length){issueList.textContent="Nenhuma divergência cadastral identificada nesta importação.";return;}
    const table=document.createElement("table");table.className="course-table";const head=document.createElement("tr");
    ["Marca / IES","Curso","Grau","Código e-MEC","CINE","Motivo"].forEach(x=>{const th=document.createElement("th");th.textContent=x;head.append(th);});
    const thead=document.createElement("thead");thead.append(head);table.append(thead);const body=document.createElement("tbody");
    issueRows.forEach(r=>{const tr=document.createElement("tr");[norm(r["MARCA"])+" · "+norm(r["NOME DA IES"]),norm(r["NOME DO CURSO"]),norm(r["GRAU"]),norm(r["CÓDIGO DO CURSO"]),norm(r["CÓDIGO CINE RÓTULO"])||"Ausente",r.note||"Código CINE ausente ou não informado"].forEach(v=>cell(tr,v));body.append(tr);});
    table.append(body);issueList.append(table);
  }
  function exportFilteredCsv(){
    const term=$("courseSearch").value.trim().toLocaleLowerCase("pt-BR"),brand=$("courseBrand").value,track=$("courseTrack").value,status=$("courseStatus").value,ies=$("courseIes")?.value||"",modality=$("courseModality")?.value||"";
    const filtered=rows.filter(r=>{const hay=[r["MARCA"],r["NOME DA IES"],r["NOME DO CURSO"],r["CÓDIGO DO CURSO"],r["CÓDIGO CINE RÓTULO"],r["CINE RÓTULO"],r.area].join(" ").toLocaleLowerCase("pt-BR");return (!term||hay.includes(term))&&(!brand||r["MARCA"]===brand)&&(!track||r.track===track)&&(!status||r.status===status)&&(!ies||(String(r["CÓDIGO DA IES"]||"")+" · "+String(r["NOME DA IES"]||"IES não identificada"))===ies)&&(!modality||norm(r["MODALIDADE"])===modality);});
    const cols=["MARCA","CÓDIGO DA IES","NOME DA IES","CÓDIGO DO CURSO","NOME DO CURSO","GRAU","MODALIDADE","SITUACAO DO CURSO","CÓDIGO CINE RÓTULO","CINE RÓTULO","track","area","status","note"];
    const quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
    const csv="\\uFEFF"+[cols.map(quote).join(";"),...filtered.map(r=>cols.map(c=>quote(r[c])).join(";"))].join("\\r\\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="ENADE_2026_Enquadramento_Cursos.csv";a.click();URL.revokeObjectURL(url);
  }
  function render(){
    const term=$("courseSearch").value.trim().toLocaleLowerCase("pt-BR");
    const brand=$("courseBrand").value, track=$("courseTrack").value, status=$("courseStatus").value, ies=$("courseIes")?.value||"", modality=$("courseModality")?.value||"";
    const filtered=rows.filter(r=>{
      const hay=[r["MARCA"],r["NOME DA IES"],r["NOME DO CURSO"],r["CÓDIGO DO CURSO"],r["CÓDIGO CINE RÓTULO"],r["CINE RÓTULO"],r.area].join(" ").toLocaleLowerCase("pt-BR");
      return (!term||hay.includes(term))&&(!brand||r["MARCA"]===brand)&&(!track||r.track===track)&&(!status||r.status===status)&&(!ies||(String(r["CÓDIGO DA IES"]||"")+" · "+String(r["NOME DA IES"]||"IES não identificada"))===ies)&&(!modality||norm(r["MODALIDADE"])===modality);
    });
    const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize)); page=Math.min(page,totalPages);
    const visible=filtered.slice((page-1)*pageSize,page*pageSize);
    $("courseBaseCount").textContent=rows.length+" cursos ativos";
    renderDashboard();
    $("courseSummary").replaceChildren();
    const stats=[
      [rows.length,"Registros ativos"],
      [rows.filter(r=>r.status==="enquadrado_candidato").length,"Enquadrados candidatos"],
      [rows.filter(r=>r.status==="divergencia_cadastral").length,"Divergências CINE"]
    ];
    stats.forEach(([n,label])=>{const box=document.createElement("div"),b=document.createElement("b"),s=document.createElement("small");b.textContent=n.toLocaleString("pt-BR");s.textContent=label;box.append(b,s);$("courseSummary").append(box);});
    const list=$("courseResults");list.replaceChildren();
    if(!visible.length){const p=document.createElement("div");p.className="panel empty";p.textContent="Nenhum curso encontrado com os filtros selecionados.";list.append(p);return;}
    const wrap=document.createElement("div");wrap.className="panel course-table-wrap";
    const table=document.createElement("table");table.className="course-table";
    const thead=document.createElement("thead"),hr=document.createElement("tr");
    ["Marca / IES","Curso","Grau / Modalidade","Código e-MEC","CINE","Área ENADE","Resultado","Plano de ação"].forEach(t=>{const th=document.createElement("th");th.textContent=t;hr.append(th);});thead.append(hr);table.append(thead);
    const tbody=document.createElement("tbody");
    visible.forEach(r=>{
      const tr=document.createElement("tr");
      cell(tr,r["MARCA"]+" · "+r["NOME DA IES"]);
      cell(tr,r["NOME DO CURSO"]);
      cell(tr,norm(r["GRAU"])+" · "+norm(r["MODALIDADE"]));
      cell(tr,norm(r["CÓDIGO DO CURSO"]));
      cell(tr,norm(r["CÓDIGO CINE RÓTULO"])+" · "+norm(r["CINE RÓTULO"]));
      cell(tr,r.area||"—");
      const td=document.createElement("td"),badge=document.createElement("span");badge.className="course-badge "+r.status;badge.textContent=r.status==="enquadrado_candidato"?"Enquadrado candidato":r.status==="divergencia_cadastral"?"Divergência cadastral":"Sem correspondência";td.append(badge);tr.append(td);const actionTd=document.createElement("td"),actionButton=document.createElement("button");actionButton.type="button";actionButton.className="course-export";actionButton.textContent="Criar ação";actionButton.addEventListener("click",()=>window.ENadeActionPlan?.createFromCourse({brand:r.MARCA,iesCode:r["CÓDIGO DA IES"],iesName:r["NOME DA IES"],courseCode:r["CÓDIGO DO CURSO"],courseName:r["NOME DO CURSO"],degree:r.GRAU,modality:r.MODALIDADE,cineCode:r["CÓDIGO CINE RÓTULO"],cineLabel:r["CINE RÓTULO"],track:r.track,area:r.area,status:r.status,note:r.note}));actionTd.append(actionButton);tr.append(actionTd);
      tbody.append(tr);
    });
    table.append(tbody);wrap.append(table);list.append(wrap);
    const nav=document.createElement("div");nav.className="course-pagination";
    const info=document.createElement("span");info.textContent="Página "+page+" de "+totalPages+" · "+filtered.length+" registros";
    const prev=document.createElement("button"),next=document.createElement("button");prev.textContent="Anterior";next.textContent="Próxima";prev.disabled=page<=1;next.disabled=page>=totalPages;
    prev.addEventListener("click",()=>{page--;render();});next.addEventListener("click",()=>{page++;render();});
    nav.append(info,prev,next);list.append(nav);
  }
  async function init(){
    try{const res=await fetch("data/course-enade-matrix-2026.json",{cache:"no-store"});if(!res.ok)throw new Error("Matriz não encontrada");const matrix=await res.json();const built=makeRules(matrix);rules=built;allAreas=built.areas;}
    catch(e){$("courseResults").textContent="Não foi possível carregar a matriz oficial de enquadramento.";console.error(e);}
  }
  fileInput.addEventListener("change",async()=>{
    const file=fileInput.files?.[0];if(!file)return;
    if(!window.XLSX){$("courseResults").textContent="Biblioteca de leitura Excel indisponível. Atualize a página e tente novamente.";return;}
    $("courseResults").textContent="Processando a base localmente…";
    try{
      const buffer=await file.arrayBuffer(),workbook=XLSX.read(buffer,{type:"array",cellDates:false});
      const sheet=workbook.Sheets["Base.Análise.e-MEC"]||workbook.Sheets[workbook.SheetNames[0]];
      const data=XLSX.utils.sheet_to_json(sheet,{defval:"",raw:false});
      if(!data.length||!data[0]["SITUACAO DO CURSO"]||!data[0]["CÓDIGO CINE RÓTULO"])throw new Error("A planilha não contém os cabeçalhos esperados da base e-MEC.");
      rows=data.filter(r=>norm(r["SITUACAO DO CURSO"]).toLocaleLowerCase("pt-BR")==="em atividade").map(r=>({...r,...classify(r,rules)}));
      populateImpactFilters();page=1;render();
    }catch(e){$("courseResults").textContent="Não foi possível processar a planilha: "+e.message;}
  });
  document.querySelectorAll("[data-portfolio-tab]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.portfolioTab;document.querySelectorAll("[data-portfolio-tab]").forEach(b=>b.classList.toggle("active",b===button));document.querySelectorAll("[data-portfolio-panel]").forEach(p=>p.classList.toggle("active",p.dataset.portfolioPanel===key));}));
  $("exportCourseCsv")?.addEventListener("click",exportFilteredCsv);
  $("exportCourseWorkflow")?.addEventListener("click",exportWorkflow);
  ["workflowSearch","workflowStatusFilter"].forEach(id=>$(id)?.addEventListener(id==="workflowSearch"?"input":"change",renderWorkflow));
  ["courseSearch","courseBrand","courseTrack","courseIes","courseModality","courseStatus"].forEach(id=>$(id).addEventListener(id==="courseSearch"?"input":"change",()=>{page=1;render();}));
  init();
})();