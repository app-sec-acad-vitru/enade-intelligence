(() => {
  const pages = [...document.querySelectorAll(".page")];
  const links = [...document.querySelectorAll("[data-page]")];
  const names = {dashboard:"Visão geral",agenda:"Agenda e cronogramas",radar:"Radar regulatório",documentos:"Biblioteca normativa",comparativos:"Comparativo histórico",indicadores:"Indicadores e resultados",governanca:"Governança e processos",administracao:"Administração"};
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
  async function loadCatalog() {
    try {
      const response = await fetch("data/catalog.json", {cache:"no-store"});
      if (!response.ok) throw new Error("Falha ao carregar catálogo");
      const catalog = await response.json();
      document.getElementById("metricModalities").textContent = catalog.modalities.length;
      document.getElementById("metricSources").textContent = catalog.sources.length;
      document.getElementById("metricEvents").textContent = catalog.events.length;
      document.getElementById("metricReference").textContent = new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(catalog.reference_date+"T12:00:00"));
    } catch (error) {
      ["metricModalities","metricSources","metricEvents","metricReference"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = "Indisponível";
      });
      console.error("Não foi possível carregar o catálogo oficial.", error);
    }
  }
  navigate(location.hash.slice(1) || "dashboard");
  loadCatalog();
})();