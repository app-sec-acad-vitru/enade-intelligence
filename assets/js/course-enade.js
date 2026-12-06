(() => {
  const fileInput=document.getElementById("courseBaseFile");
  if(!fileInput) return;
  const $=id=>document.getElementById(id);
  let rules=[], rows=[], page=1;
  const pageSize=50;
  const norm=v=>String(v??"").trim();
  const key=(degree,cine)=>degree+"|"+cine;
  const degreeAliases={"Bacharelado":"Bacharelado","Licenciatura":"Licenciatura","Tecnológico":"Tecnológico","Tecnologico":"Tecnológico"};
  function makeRules(matrix){
    const map=new Map(), cineDegrees=new Map();
    (matrix.tracks||[]).forEach(track=>(track.areas||[]).forEach(area=>{
      const degree=degreeAliases[area.degree_required]||area.degree_required;
      (area.cine_codes||[]).forEach(code=>{
        map.set(key(degree,norm(code)),{track:track.name,area:area.assessment_area,act:area.normative_source,url:area.source_url});
        if(!cineDegrees.has(norm(code))) cineDegrees.set(norm(code),new Set());
        cineDegrees.get(norm(code)).add(degree);
      });
    }));
    return {map,cineDegrees};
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
  function render(){
    const term=$("courseSearch").value.trim().toLocaleLowerCase("pt-BR");
    const brand=$("courseBrand").value, track=$("courseTrack").value, status=$("courseStatus").value;
    const filtered=rows.filter(r=>{
      const hay=[r["MARCA"],r["NOME DA IES"],r["NOME DO CURSO"],r["CÓDIGO DO CURSO"],r["CÓDIGO CINE RÓTULO"],r["CINE RÓTULO"],r.area].join(" ").toLocaleLowerCase("pt-BR");
      return (!term||hay.includes(term))&&(!brand||r["MARCA"]===brand)&&(!track||r.track===track)&&(!status||r.status===status);
    });
    const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize)); page=Math.min(page,totalPages);
    const visible=filtered.slice((page-1)*pageSize,page*pageSize);
    $("courseBaseCount").textContent=rows.length+" cursos ativos";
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
    ["Marca / IES","Curso","Grau / Modalidade","Código e-MEC","CINE","Área ENADE","Resultado"].forEach(t=>{const th=document.createElement("th");th.textContent=t;hr.append(th);});thead.append(hr);table.append(thead);
    const tbody=document.createElement("tbody");
    visible.forEach(r=>{
      const tr=document.createElement("tr");
      cell(tr,r["MARCA"]+" · "+r["NOME DA IES"]);
      cell(tr,r["NOME DO CURSO"]);
      cell(tr,norm(r["GRAU"])+" · "+norm(r["MODALIDADE"]));
      cell(tr,norm(r["CÓDIGO DO CURSO"]));
      cell(tr,norm(r["CÓDIGO CINE RÓTULO"])+" · "+norm(r["CINE RÓTULO"]));
      cell(tr,r.area||"—");
      const td=document.createElement("td"),badge=document.createElement("span");badge.className="course-badge "+r.status;badge.textContent=r.status==="enquadrado_candidato"?"Enquadrado candidato":r.status==="divergencia_cadastral"?"Divergência cadastral":"Sem correspondência";td.append(badge);tr.append(td);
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
    try{const res=await fetch("data/course-enade-matrix-2026.json",{cache:"no-store"});if(!res.ok)throw new Error("Matriz não encontrada");const matrix=await res.json();rules=makeRules(matrix);}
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
      page=1;render();
    }catch(e){$("courseResults").textContent="Não foi possível processar a planilha: "+e.message;}
  });
  ["courseSearch","courseBrand","courseTrack","courseStatus"].forEach(id=>$(id).addEventListener(id==="courseSearch"?"input":"change",()=>{page=1;render();}));
  init();
})();