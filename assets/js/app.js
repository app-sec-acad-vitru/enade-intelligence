(() => {
  const pages = [...document.querySelectorAll(".page")];
  const links = [...document.querySelectorAll("[data-page]")];
  const names = {dashboard:"Visão geral",agenda:"Agenda e cronogramas",radar:"Radar regulatório",documentos:"Biblioteca normativa",portfolio:"Portfólio e matrizes","historico-edicoes":"Histórico por edição",comparativos:"Comparativo histórico",indicadores:"Indicadores e resultados",governanca:"Governança e processos","plano-acao":"Plano de ação",administracao:"Administração"};
  const sidebar = document.getElementById("sidebar");
  const toggle = document.getElementById("menuToggle");
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  function updateToggle() {
    const mobile = mobileQuery.matches;
    const expanded = mobile ? sidebar.classList.contains("open") : !document.body.classList.contains("sidebar-collapsed");
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", mobile ? (expanded ? "Fechar menu" : "Abrir menu") : (expanded ? "Recolher menu" : "Expandir menu"));
    toggle.title = mobile ? (expanded ? "Fechar navegação" : "Abrir navegação") : (expanded ? "Recolher menu lateral" : "Expandir menu lateral");
    toggle.querySelector("span").textContent = mobile && expanded ? "✕" : "☰";
  }
  function navigate(key) {
    const targetLink = links.find(el => el.dataset.page === key);
    targetLink?.closest(".nav-group")?.setAttribute("open", "");

    const page = names[key] ? key : "dashboard";
    pages.forEach(el => el.classList.toggle("active", el.id === "page-" + page));
    links.forEach(el => el.classList.toggle("active", el.dataset.page === page));
    document.getElementById("crumbName").textContent = names[page];
    document.title = names[page] + " | ENADE Intelligence";
    sidebar.classList.remove("open");
    updateToggle();
  }
  links.forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const key = link.dataset.page;
    history.replaceState(null, "", "#" + key);
    navigate(key);
  }));
  toggle.addEventListener("click", () => {
    if (mobileQuery.matches) sidebar.classList.toggle("open");
    else document.body.classList.toggle("sidebar-collapsed");
    updateToggle();
  });
  mobileQuery.addEventListener("change", () => {
    sidebar.classList.remove("open");
    updateToggle();
  });
  window.addEventListener("hashchange", () => navigate(location.hash.slice(1)));
  const now = new Date();
  document.getElementById("today").textContent = new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"long",year:"numeric"}).format(now);
  document.getElementById("year").textContent = now.getFullYear();
  let currentCatalog = null;
  const modalityLabels = {
    enade_bacharelado_cst:"Bacharelados e CST",
    enade_licenciaturas_teorica_pnd:"PND / Avaliação Teórica",
    enade_licenciaturas_pratica:"Avaliação da Prática",
    enamed_medicina:"ENAMED"
  };
  const statusLabels = {
    vigente:"Vigente (cadastro)",
    convertida_na_lei_15_527_2026:"Convertida na Lei nº 15.527/2026",
    listado_no_portal_inep_texto_integral_pendente:"Listada no INEP — texto integral pendente",
    texto_disponivel_no_mec_normas:"Texto disponível no MEC Normas",
    vigente_conforme_mec_normas:"Vigente conforme MEC Normas",
    retificado_em_2026_06_12:"Retificado em 12/06/2026",
    retificado_em_2026_08_28_e_2026_10_01:"Retificações identificadas",
    republicado:"Republicado",
    republicado_e_retificado:"Republicado e retificado",
    versao_republicada:"Versão republicada",
    versao_republicada_com_retificacoes_posteriores:"Republicado com retificações posteriores",
    retificacao_vinculada:"Retificação vinculada",
    listado_no_portal_inep:"Listado no portal do INEP",
    referencia_estrutural:"Referência estrutural",
    referencia_citada_requer_leitura_integral:"Referência citada — leitura integral pendente",
    vigencia_e_conversao_a_verificar:"Vigência/conversão a verificar"
  };
  function renderDocuments() {
    const list = document.getElementById("documentList");
    if (!list || !currentCatalog) return;
    const term = (document.getElementById("documentSearch")?.value || "").trim().toLocaleLowerCase("pt-BR");
    const modality = document.getElementById("documentModality")?.value || "";
    const docs = [...(currentCatalog.documents || [])].filter(doc => {
      const text = [doc.title,doc.subject,doc.issuer,doc.document_type,doc.provision_reference].join(" ").toLocaleLowerCase("pt-BR");
      return (!term || text.includes(term)) && (!modality || (doc.modality_ids || []).includes(modality));
    });
    document.getElementById("libraryCount").textContent = docs.length + " de " + currentCatalog.documents.length + " documentos";
    list.replaceChildren();
    if (!docs.length) {
      const empty = document.createElement("div");
      empty.className = "panel empty";
      const heading = document.createElement("h3"); heading.textContent = "Nenhum documento encontrado";
      const desc = document.createElement("p"); desc.textContent = "Revise os termos da busca ou o filtro selecionado.";
      empty.append(heading,desc); list.append(empty); return;
    }
    docs.forEach(doc => {
      const card = document.createElement("article"); card.className = "document-card";
      const top = document.createElement("div"); top.className = "document-card-top";
      const type = document.createElement("span"); type.className = "document-type"; type.textContent = doc.document_type || "Documento";
      const status = document.createElement("span"); status.className = "document-status"; status.textContent = statusLabels[doc.status] || doc.status || "Status não classificado";
      top.append(type,status);
      const title = document.createElement("h3"); title.textContent = doc.title;
      const subject = document.createElement("p"); subject.className = "document-subject"; subject.textContent = doc.subject || "Assunto não descrito no catálogo.";
      const meta = document.createElement("div"); meta.className = "document-meta";
      const issuer = document.createElement("span"); issuer.textContent = "Órgão: " + (doc.issuer || "Não identificado");
      const issued = document.createElement("span"); issued.textContent = "Ato: " + (doc.issue_date ? new Intl.DateTimeFormat("pt-BR").format(new Date(doc.issue_date+"T12:00:00")) : "Data não cadastrada");
      meta.append(issuer,issued);
      const tags = document.createElement("div"); tags.className = "document-tags";
      (doc.modality_ids || []).forEach(id => { const tag=document.createElement("span"); tag.textContent=modalityLabels[id] || id; tags.append(tag); });
      const actions = document.createElement("div"); actions.className = "document-actions";
      const link = document.createElement("a"); link.href = doc.official_url; link.target="_blank"; link.rel="noopener noreferrer"; link.textContent="Consultar fonte oficial ↗";
      actions.append(link);
      if (doc.related_document_ids?.length) {
        const relation = document.createElement("small"); relation.textContent = "Possui documento relacionado no histórico"; actions.append(relation);
      }
      card.append(top,title,subject,meta,tags,actions); list.append(card);
    });
  }
  async function loadCatalog() {
    try {
      const response = await fetch("data/catalog.json", {cache:"no-store"});
      if (!response.ok) throw new Error("Falha ao carregar catálogo");
      currentCatalog = await response.json();
      document.getElementById("metricModalities").textContent = currentCatalog.modalities.length;
      document.getElementById("metricSources").textContent = currentCatalog.sources.length;
      document.getElementById("metricEvents").textContent = currentCatalog.events.length;
      document.getElementById("metricDocuments").textContent = (currentCatalog.documents || []).length;
      renderDocuments();
    } catch (error) {
      ["metricModalities","metricSources","metricEvents","metricDocuments"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = "Indisponível";
      });
      const list=document.getElementById("documentList");
      if(list) list.textContent="Não foi possível carregar o acervo. Consulte o repositório de dados do projeto.";
      console.error("Não foi possível carregar o catálogo oficial.", error);
    }
  }
  document.getElementById("documentSearch")?.addEventListener("input",renderDocuments);
  document.getElementById("documentModality")?.addEventListener("change",renderDocuments);
  navigate(location.hash.slice(1) || "dashboard");
  loadCatalog();

  let currentPortfolio = null;
  function renderPortfolio() {
    const list=document.getElementById("portfolioList");
    if(!list || !currentPortfolio) return;
    const term=(document.getElementById("portfolioSearch")?.value||"").trim().toLocaleLowerCase("pt-BR");
    const institution=document.getElementById("portfolioInstitution")?.value||"";
    const match=document.getElementById("portfolioMatch")?.value||"";
    const courses=currentPortfolio.courses.filter(c=>(!term||c.course_name.toLocaleLowerCase("pt-BR").includes(term))&&(!institution||c.institution===institution)&&(!match||c.matrix_match_status===match));
    const exact=courses.filter(c=>c.matrix_match_status==="candidate_name_match_pending_cine").length;
    document.getElementById("portfolioCount").textContent=courses.length+" de "+currentPortfolio.courses.length+" ofertas";
    document.getElementById("portfolioSummary").innerHTML="<div><b>"+courses.length+"</b><small>ofertas na seleção</small></div><div><b>"+exact+"</b><small>correspondências nominais candidatas</small></div><div><b>"+(courses.length-exact)+"</b><small>sem correspondência identificada</small></div>";
    list.replaceChildren();
    if(!courses.length){const e=document.createElement("div");e.className="panel empty";e.textContent="Nenhuma oferta encontrada para os filtros selecionados.";list.append(e);return;}
    courses.forEach(c=>{
      const card=document.createElement("article");card.className="document-card";
      const top=document.createElement("div");top.className="document-card-top";
      const org=document.createElement("span");org.className="document-type";org.textContent=c.institution;
      const status=document.createElement("span");status.className="document-status";status.textContent=c.matrix_match_status==="candidate_name_match_pending_cine"?"Correspondência nominal — validar CINE/e-MEC":"Sem correspondência nominal na amostra";
      top.append(org,status);
      const title=document.createElement("h3");title.textContent=c.course_name;
      const desc=document.createElement("p");desc.className="document-subject";desc.textContent=c.degree_type+" · "+c.modality;
      const note=document.createElement("p");note.className="portfolio-note";
      if(c.matrix_match_status==="candidate_name_match_pending_cine"){const matrixTitles={"doc_portaria_inep_155_2026":"Portaria INEP nº 155/2026 — Bacharelado em Arquitetura e Urbanismo","doc_portaria_inep_156_2026":"Portaria INEP nº 156/2026 — Bacharelado em Ciências Biológicas","doc_portaria_inep_157_2026":"Portaria INEP nº 157/2026 — Bacharelado em Ciência da Computação","doc_portaria_inep_169_2026":"Portaria INEP nº 169/2026 — Tecnologia em Análise e Desenvolvimento de Sistemas"};note.textContent="Matriz candidata: "+(matrixTitles[c.matrix_document_id]||"Portaria específica cadastrada")+". Confirmar grau acadêmico, código e-MEC e rótulo CINE Brasil antes de concluir o enquadramento.";}
      else {note.textContent="Não foi identificada correspondência nominal direta entre esta oferta e as matrizes específicas cadastradas nesta amostra. Isso não significa ausência de avaliação ou dispensa do ENADE.";}
      const actions=document.createElement("div");actions.className="document-actions";
      const a=document.createElement("a");a.href=c.catalog_url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Consultar catálogo institucional ↗";actions.append(a);
      card.append(top,title,desc,note,actions);list.append(card);
    });
  }
  async function loadPortfolio() {
    try {
      const response=await fetch("data/portfolio-crosswalk.json",{cache:"no-store"});
      if(!response.ok) throw new Error("Falha ao carregar cruzamento institucional");
      currentPortfolio=await response.json();
      renderPortfolio();
    } catch(error) {
      const list=document.getElementById("portfolioList");
      if(list) list.textContent="Não foi possível carregar o cruzamento institucional.";
      console.error(error);
    }
  }
  document.getElementById("portfolioSearch")?.addEventListener("input",renderPortfolio);
  document.getElementById("portfolioInstitution")?.addEventListener("change",renderPortfolio);
  document.getElementById("portfolioMatch")?.addEventListener("change",renderPortfolio);
  loadPortfolio();
})();