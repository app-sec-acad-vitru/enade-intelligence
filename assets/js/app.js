(() => {
  const pages = [...document.querySelectorAll(".page")];
  const links = [...document.querySelectorAll("[data-page]")];
  const names = {dashboard:"Visão geral",agenda:"Agenda e cronogramas",radar:"Radar regulatório",documentos:"Biblioteca normativa",comparativos:"Comparativo histórico",indicadores:"Indicadores e resultados",governanca:"Governança e processos",administracao:"Administração"};
  const sidebar = document.getElementById("sidebar");
  function navigate(key) {
    const page = names[key] ? key : "dashboard";
    pages.forEach(el => el.classList.toggle("active", el.id === "page-" + page));
    links.forEach(el => el.classList.toggle("active", el.dataset.page === page));
    document.getElementById("crumbName").textContent = names[page];
    document.title = names[page] + " | ENADE Intelligence";
    sidebar.classList.remove("open");
  }
  links.forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const key = link.dataset.page;
    history.replaceState(null, "", "#" + key);
    navigate(key);
  }));
  document.getElementById("menuToggle").addEventListener("click", () => sidebar.classList.toggle("open"));
  window.addEventListener("hashchange", () => navigate(location.hash.slice(1)));
  const now = new Date();
  document.getElementById("today").textContent = new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"long",year:"numeric"}).format(now);
  document.getElementById("year").textContent = now.getFullYear();
  navigate(location.hash.slice(1) || "dashboard");
})();