(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const storageKey = "enade-intelligence-action-plan-v1";
  let actions = [];
  try { actions = JSON.parse(localStorage.getItem(storageKey) || "[]"); if (!Array.isArray(actions)) actions = []; } catch (_) { actions = []; }
  const fields = ["actionTitle","actionInstitution","actionCourse","actionCategory","actionPriority","actionOwner","actionDue","actionStatus","actionEvidence","actionNotes"];
  const today = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
  const persist = () => { try { localStorage.setItem(storageKey,JSON.stringify(actions)); $("actionFormFeedback").textContent=""; } catch (_) { $("actionFormFeedback").textContent="Não foi possível salvar. Exporte os dados e libere espaço no navegador."; } };
  const value = id => $(id).value.trim();
  const setForm = item => { $("actionId").value=item?.id||""; fields.forEach(id=>$(id).value=item?.[id]||($(id).tagName==="SELECT"?$(id).options[0].value:"")); $("actionFormTitle").textContent=item?"Editar ação":"Cadastrar nova ação"; $("saveAction").textContent=item?"Atualizar ação":"Salvar ação"; $("cancelActionEdit").hidden=!item; $("actionFormFeedback").textContent=""; };
  const resetForm = () => { $("actionForm").reset(); $("actionId").value=""; $("actionFormTitle").textContent="Cadastrar nova ação"; $("saveAction").textContent="Salvar ação"; $("cancelActionEdit").hidden=true; };
  const overdue = a => a.actionDue && a.actionDue<today() && !["Concluída","Cancelada"].includes(a.actionStatus);
  const make = (tag,cls,txt) => { const e=document.createElement(tag); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e; };
  function render(){
    const total=actions.length,progress=actions.filter(a=>a.actionStatus==="Em andamento"||a.actionStatus==="Aguardando terceiro").length,done=actions.filter(a=>a.actionStatus==="Concluída").length,late=actions.filter(overdue).length;
    $("actionKpis").replaceChildren(...[[total,"Ações cadastradas"],[progress,"Em andamento / aguardando"],[done,"Concluídas"],[late,"Atrasadas"]].map(([n,l])=>{const d=make("div");d.append(make("b","",n.toLocaleString("pt-BR")),make("small","",l));return d;}));
    const term=value("actionSearch").toLocaleLowerCase("pt-BR"),status=value("actionStatusFilter"),priority=value("actionPriorityFilter");
    const filtered=actions.filter(a=>{const hay=[a.actionTitle,a.actionInstitution,a.actionCourse,a.actionOwner,a.actionCategory,a.actionNotes].join(" ").toLocaleLowerCase("pt-BR");return (!term||hay.includes(term))&&(!status||a.actionStatus===status)&&(!priority||a.actionPriority===priority);}).sort((a,b)=>(a.actionDue||"9999").localeCompare(b.actionDue||"9999"));
    const host=$("actionList");host.replaceChildren();
    if(!filtered.length){const empty=make("div","panel empty");empty.append(make("strong","","✓"),make("h3","",actions.length?"Nenhuma ação encontrada":"Nenhuma ação cadastrada"),make("p","",actions.length?"Altere os filtros para visualizar outras ações.":"Cadastre a primeira providência para iniciar o acompanhamento."));host.append(empty);return;}
    const cards=make("div","action-cards");
    filtered.forEach(a=>{
      const card=make("article","action-card"),head=make("div","action-card-head"),left=make("div"),pills=make("div");
      left.append(make("h3","",a.actionTitle));
      const meta=make("div","action-card-meta");[a.actionInstitution,a.actionCourse,a.actionCategory,a.actionOwner?"Responsável: "+a.actionOwner:"Responsável não definido",a.actionDue?"Prazo: "+a.actionDue:"Prazo não definido"].filter(Boolean).forEach(x=>meta.append(make("span","",x)));
      left.append(meta);pills.append(make("span","action-pill"+(a.actionPriority==="Alta"?" high":""), "Prioridade "+a.actionPriority),make("span","action-pill"+(a.actionStatus==="Concluída"?" done":""),a.actionStatus));if(overdue(a))pills.append(make("span","action-pill action-overdue","Prazo vencido"));
      head.append(left,pills);card.append(head);
      if(a.actionNotes)card.append(make("p","",a.actionNotes));
      const buttons=make("div","action-card-actions");const edit=make("button","","Editar");edit.type="button";edit.addEventListener("click",()=>{setForm(a);$("actionForm").scrollIntoView({behavior:"smooth",block:"start"});});
      const remove=make("button","delete","Excluir");remove.type="button";remove.addEventListener("click",()=>{if(confirm("Excluir esta ação do armazenamento local deste navegador?")){actions=actions.filter(x=>x.id!==a.id);persist();render();}});
      buttons.append(edit);
      if(a.actionEvidence){try{const u=new URL(a.actionEvidence);if(["http:","https:"].includes(u.protocol)){const link=make("a","","Abrir evidência");link.href=u.href;link.target="_blank";link.rel="noopener noreferrer";buttons.append(link);}}catch(_){}}
      buttons.append(remove);card.append(buttons);cards.append(card);
    });
    host.append(cards);
  }
  $("actionForm").addEventListener("submit",event=>{
    event.preventDefault();const title=value("actionTitle");if(!title)return;
    const id=value("actionId")||("act-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7));
    const item={id,createdAt:actions.find(a=>a.id===id)?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
    fields.forEach(f=>item[f]=value(f));
    if(item.actionEvidence){try{const u=new URL(item.actionEvidence);if(!["http:","https:"].includes(u.protocol))throw new Error();}catch(_){$("actionFormFeedback").textContent="Informe um link de evidência válido (http ou https).";return;}}
    const index=actions.findIndex(a=>a.id===id);if(index>=0)actions[index]=item;else actions.push(item);
    persist();resetForm();render();$("actionFormFeedback").textContent="Ação salva neste navegador.";
  });
  $("cancelActionEdit").addEventListener("click",resetForm);
  ["actionSearch","actionStatusFilter","actionPriorityFilter"].forEach(id=>$(id).addEventListener(id==="actionSearch"?"input":"change",render));
  $("exportActions").addEventListener("click",()=>{
    const cols=["id",...fields,"createdAt","updatedAt"],q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
    const csv="\uFEFF"+[cols.map(q).join(";"),...actions.map(a=>cols.map(c=>q(a[c])).join(";"))].join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=make("a");a.href=url;a.download="ENADE_Intelligence_Plano_de_Acao.csv";a.click();URL.revokeObjectURL(url);
  });
  render();
})();