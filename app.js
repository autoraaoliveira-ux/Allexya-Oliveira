(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const esc = value => String(value ?? '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
  let data = window.ALLEXYA_CONTENT; // O site público nunca lê o armazenamento privado do Studio.
  const menu = $('.menu-toggle'), nav = $('#main-nav');
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') === 'true'; menu.setAttribute('aria-expanded', String(!open)); nav.classList.toggle('is-open', !open); });
  $$('#main-nav a').forEach(a => a.addEventListener('click', () => { menu.setAttribute('aria-expanded','false'); nav.classList.remove('is-open'); }));
  $('#year').textContent = new Date().getFullYear();

  // Universos: categorias podem ser conhecidas sem revelar os projetos secretos associados.
  $('#public-tropes').innerHTML = data.tropes.map(t=>`<span>${esc(t)}</span>`).join('');
  $('#universe-grid').innerHTML = data.universes.map((u,i) => `<article class="universe-card ${u.public?'universe-open':''}" style="--universe:${u.color}"><span class="universe-index">0${i+1}</span><span class="universe-orb"></span><h3>${esc(u.name)}</h3><p>${esc(u.note)}</p><span class="universe-status">${u.public?'UM PROJETO EM DESTAQUE':'UNIVERSO EM CONSTRUÇÃO'}</span></article>`).join('');

  let publicProjects = data.projects.filter(p => p.visibility === 'public');
  const featuredProject = publicProjects.find(p => p.featured) || publicProjects.find(p => p.id === 'clara-matteo') || publicProjects[0];
  const featuredArticle = $('.featured-book');
  if (featuredArticle) {
    if (!featuredProject) featuredArticle.hidden = true;
    else {
      const title = featuredProject.title || 'Projeto literário';
      $('.featured-info h3', featuredArticle).textContent = title;
      $('.featured-info .lead', featuredArticle).textContent = featuredProject.tagline || 'Apresentação pública ainda não cadastrada.';
      const desc = $('.featured-info .lead', featuredArticle).nextElementSibling; if (desc) desc.textContent = featuredProject.description || 'Descrição pública ainda não cadastrada.';
      $('.art-title', featuredArticle).textContent = title;
      $('.featured-info .tag-list', featuredArticle).innerHTML = (featuredProject.tropes || []).map(t=>`<span>${esc(t)}</span>`).join('');
      const open = $('[data-open-book]', featuredArticle); if (open) open.dataset.openBook = featuredProject.id;
      featuredArticle.dataset.project = featuredProject.id;
    }
  }
  const universeSelect = $('#universe-filter');
  [...new Set(data.universes.map(u=>u.name))].forEach(name=>{ if (![...universeSelect.options].some(o=>o.value===name)) universeSelect.add(new Option(name,name)); });
  function renderCatalog() {
    const q = $('#book-search').value.trim().toLocaleLowerCase('pt-BR');
    const u = $('#universe-filter').value;
    const filtered = publicProjects.filter(p => p.title.toLocaleLowerCase('pt-BR').includes(q) && (u==='all'||p.universe===u));
    $('#public-catalog').innerHTML = filtered.length ? filtered.map(p=>`<button class="catalog-card" data-open-book="${esc(p.id)}"><span class="catalog-card-art">${p.coverUrl ? `<img src="${esc(p.coverUrl)}" alt="Capa de ${esc(p.title)}">` : esc((p.title||'AO').split(/\s+/).slice(0,2).map(x=>x[0]).join(''))}</span><span class="catalog-card-copy"><small>${esc(p.universe)} · ${esc(p.status)}</small><b>${esc(p.title)}</b><span>${esc(p.tagline||'Apresentação pública ainda não cadastrada.')}</span><em>Explorar história ↗</em></span></button>`).join('') : '<p class="catalog-empty">Nenhuma história pública corresponde à sua busca.</p>';
    $$('[data-open-book]').forEach(b=>b.addEventListener('click',openBook));
  }
  $('#book-search').addEventListener('input',renderCatalog); $('#universe-filter').addEventListener('change',renderCatalog); renderCatalog();

  const bookDialog = $('#book-dialog');
  
function openBook(e) {
  if (e) e.preventDefault();

  const id = e?.currentTarget?.dataset?.openBook || 'clara-matteo';
  const project = publicProjects.find(p => p.id === id || p.slug === id);

  if (!project) return;

  if (project.slug === 'clara-matteo' || project.id === 'clara-matteo') {
    if (bookDialog.open) bookDialog.close();

    const storyPage = $('#historia-clara-matteo');
    const storyArt = $('.story-art', storyPage);

    $('#story-title').textContent = project.title;
    $('.story-tagline', storyPage).textContent = project.tagline || '';

    $('.story-layout > div:last-child > p', storyPage).textContent =
      project.description || 'Descrição pública ainda não cadastrada.';

    $('.story-layout .tag-list', storyPage).innerHTML =
      (project.tropes || []).map(t => `<span>${esc(t)}</span>`).join('');

    if (storyArt && project.coverUrl) {
      storyArt.style.position = 'relative';
      storyArt.style.overflow = 'hidden';

      const coverImage = document.createElement('img');
      coverImage.src = project.coverUrl;
      coverImage.alt = `Capa de ${project.title}`;
      coverImage.style.cssText =
        'display:block;width:100%;height:100%;min-height:100%;object-fit:cover;object-position:center;';

      storyArt.replaceChildren(coverImage);
    }

    storyPage.hidden = false;

    history.replaceState(null, '', '#historia-clara-matteo');

    storyPage.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth'
    });

    return;
  }

  const title = $('#book-dialog h2');
  title.textContent = project.title;

  $('#book-dialog .eyebrow').textContent =
    project.status === 'Disponível'
      ? 'LIVRO DISPONÍVEL'
      : 'PROJETO EM DESENVOLVIMENTO';

  $('#book-dialog > p:not(.eyebrow):not(.dialog-note)').textContent =
    project.presentation === 'mysterious'
      ? (project.tagline || 'Uma história ainda em construção.')
      : (project.description || project.tagline || 'Apresentação pública ainda não cadastrada.');

  $('#book-dialog .tag-list').innerHTML =
    (project.tropes || []).map(t => `<span>${esc(t)}</span>`).join('');

  $('#book-dialog .dialog-note').textContent =
    'Informações exibidas conforme o conteúdo público cadastrado pela autora.';

  bookDialog.showModal();
}

  $$('.dialog-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  $('#back-to-catalog').addEventListener('click',e=>{e.preventDefault();$('#historia-clara-matteo').hidden=true;history.replaceState(null,'','#livros');$('#livros').scrollIntoView({behavior:'smooth'});});
  $('#story-spoiler').addEventListener('click',()=>{const p=$('#story-spoiler-content');p.hidden=!p.hidden;$('#story-spoiler').innerHTML=p.hidden?'Desbloquear nota reservada <span>＋</span>':'Ocultar nota reservada <span>−</span>';});
  [bookDialog,$('#easter-dialog')].forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
  $('#spoiler-toggle').addEventListener('click',()=>{const p=$('#spoiler-content');p.hidden=!p.hidden;$('#spoiler-toggle').innerHTML=p.hidden?'Desbloquear trecho reservado <span>＋</span>':'Ocultar conteúdo reservado <span>−</span>';});

  // Quiz curto, com resultado limitado ao único projeto público.
  const questions = [
    {q:'Que tipo de tensão faz você virar mais uma página?',a:['Provocações e química que ninguém admite','Um acordo que começa como fingimento','Sentimentos que voltam quando menos se espera']},
    {q:'Qual cenário combina com sua próxima leitura?',a:['Uma cidade vibrante e cheia de possibilidades','Um ambiente profissional de alto risco emocional','Um reencontro que muda tudo']},
    {q:'O que mais conquista você?',a:['Personagens que não levam desaforo para casa','A linha tênue entre fingir e sentir','Alguém que se apaixona primeiro']}
  ];
  let step=0, answers=[], quizFinished=false;
  function renderQuestion(){const q=questions[step];$('#quiz-step').textContent=`PERGUNTA 0${step+1} / 03`;$('#quiz-progress-bar').style.width=`${(step+1)/3*100}%`;$('#quiz-question').textContent=q.q;$('#quiz-options').innerHTML=q.a.map((a,i)=>`<button class="quiz-option" data-answer="${i}" aria-pressed="false">${a}<span>＋</span></button>`).join('');$('#quiz-feedback').textContent='Escolha uma resposta para continuar.';$('#quiz-next').disabled=true;$('#quiz-next').textContent=step===2?'Ver meu resultado →':'Continuar →';$$('.quiz-option').forEach(b=>b.addEventListener('click',()=>{$$('.quiz-option').forEach(x=>{x.classList.remove('selected');x.setAttribute('aria-pressed','false')});b.classList.add('selected');b.setAttribute('aria-pressed','true');answers[step]=Number(b.dataset.answer);$('#quiz-next').disabled=false;$('#quiz-feedback').textContent='Resposta selecionada.';}));}
  $('#quiz-next').addEventListener('click',()=>{if(quizFinished){step=0;answers=[];quizFinished=false;renderQuestion();return;}if(step<2){step++;renderQuestion();return;}$('#quiz-step').textContent='SEU RESULTADO';$('#quiz-progress-bar').style.width='100%';$('#quiz-question').textContent='Sua próxima descoberta pode ser Clara & Matteo.';$('#quiz-options').innerHTML=`<div class="quiz-result"><span>ROMANCE CONTEMPORÂNEO</span><h3>Uma história de provocações, acordos e sentimentos inesperados.</h3><p>Clara retorna a Las Vegas e acaba trabalhando para Matteo. Um namoro de mentira pode ser mais complicado do que parece.</p><button class="text-link" id="quiz-book-link">Conhecer o projeto ↗</button></div>`;$('#quiz-feedback').textContent='Este é o único projeto público disponível neste momento.';$('#quiz-next').textContent='Refazer quiz ↻';$('#quiz-next').disabled=false;quizFinished=true;$('#quiz-book-link').addEventListener('click',openBook);});
  renderQuestion();

  // Formulários com validação real no navegador; sem simular envio para serviços não conectados.
  $('#club-form').addEventListener('submit',e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;$('#club-message').textContent='Tudo certo com os campos! A inscrição só será efetivada quando a integração de newsletter for configurada.';});
  $('#contact-form').addEventListener('submit',e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;const body=`Nome: ${$('#contact-name').value}\nE-mail: ${$('#contact-email').value}\nAssunto: ${$('#contact-topic').value}\n\n${$('#contact-message').value}`;const subject=encodeURIComponent('Contato pelo site Allexya Oliveira — '+$('#contact-topic').value);const mail='[E-MAIL PROFISSIONAL A CONFIGURAR]';$('#contact-feedback').textContent='Mensagem validada. O endereço profissional ainda não foi configurado; nenhum e-mail foi enviado.';});
  $$('.placeholder-link').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();toast('Este link será ativado quando o canal oficial for cadastrado.');}));
  const toastEl=$('#toast');let toastTimer;function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),3000);}
  $('#cherry-trigger').addEventListener('click',()=>$('#easter-dialog').showModal());
  // Respeita preferência de movimento reduzido; observador discreto para entradas de seção.
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target);}}),{threshold:.12});$$('.section-pad, .featured-book, .universe-card').forEach(el=>{el.classList.add('reveal');io.observe(el);});}

  // Conteúdo público sincronizado: a consulta usa apenas colunas autorizadas a anon e RLS.
  async function syncPublicContent(){
    if(!window.supabase?.createClient||!window.SUPABASE_CONFIG?.url||!window.SUPABASE_CONFIG?.publishableKey)return;
    const client=window.supabase.createClient(window.SUPABASE_CONFIG.url,window.SUPABASE_CONFIG.publishableKey);
    const [projectsRes,universesRes]=await Promise.all([
      client.from('projects').select('id,slug,display_title,tagline,public_description,editorial_status,presentation_mode,is_home_featured,sort_order,cover_path').eq('visibility','public').order('sort_order'),
      client.from('universes').select('id,slug,name,description,short_label,color_primary,sort_order').order('sort_order')
    ]);
    if(projectsRes.error)throw projectsRes.error;if(universesRes.error)throw universesRes.error;
    const ids=projectsRes.data.map(p=>p.id);
    let links=[],projectTropeRows=[],tropeRows=[];
    if(ids.length){
      const [linksRes,projectTropesRes]=await Promise.all([
        client.from('project_universes').select('project_id,universe_id,is_primary').in('project_id',ids),
        client.from('project_tropes').select('project_id,trope_id,is_confirmed').in('project_id',ids)
      ]);
      if(linksRes.error)throw linksRes.error;if(projectTropesRes.error)throw projectTropesRes.error;
      links=linksRes.data;projectTropeRows=projectTropesRes.data;
      const tropeIds=[...new Set(projectTropeRows.filter(t=>t.is_confirmed).map(t=>t.trope_id))];
      if(tropeIds.length){const {data:ts,error}=await client.from('tropes').select('id,name').in('id',tropeIds);if(error)throw error;tropeRows=ts||[];}
    }
    const tropeMap=new Map(tropeRows.map(t=>[t.id,t.name]));
    const universeMap=new Map(universesRes.data.map(u=>[u.id,u]));
    const publicTropesByProject=new Map();
    for(const row of projectTropeRows){if(!row.is_confirmed)continue;const name=tropeMap.get(row.trope_id);if(!name)continue;const arr=publicTropesByProject.get(row.project_id)||[];arr.push(name);publicTropesByProject.set(row.project_id,arr);}
    publicProjects=projectsRes.data.map(p=>{
      const link=links.find(x=>x.project_id===p.id&&x.is_primary)||links.find(x=>x.project_id===p.id);
      const u=link?universeMap.get(link.universe_id):null;
      const fallback=window.ALLEXYA_CONTENT.projects.find(x=>x.id==='clara-matteo'&&p.slug==='clara-matteo');
      
      const coverUrl = p.cover_path?.startsWith('site-public-media/')
        ? client.storage.from('site-public-media').getPublicUrl(p.cover_path.slice('site-public-media/'.length)).data.publicUrl
        : '';
      return {id:p.id,slug:p.slug,title:p.display_title||fallback?.title||'Projeto literário',universe:u?.name||'Romance Contemporâneo',status:p.editorial_status,visibility:'public',presentation:p.presentation_mode,tagline:p.tagline||fallback?.tagline||'',description:p.public_description||fallback?.description||'',tropes:publicTropesByProject.get(p.id)||fallback?.tropes||[],featured:p.is_home_featured,coverUrl};

    });
    data.universes=universesRes.data.map(u=>({name:u.name,note:u.description||u.short_label||'Universo literário',color:u.color_primary||'#6D263D',public:true}));
    data.tropes=[...new Set(publicProjects.flatMap(p=>p.tropes))];
    $('#public-tropes').innerHTML=data.tropes.map(t=>`<span>${esc(t)}</span>`).join('');
    $('#universe-grid').innerHTML=data.universes.map((u,i)=>`<article class="universe-card universe-open" style="--universe:${u.color}"><span class="universe-index">${String(i+1).padStart(2,'0')}</span><span class="universe-orb"></span><h3>${esc(u.name)}</h3><p>${esc(u.note)}</p><span class="universe-status">UNIVERSO LITERÁRIO</span></article>`).join('');
    const featured=publicProjects.find(p=>p.featured)||publicProjects[0];
    if(featuredArticle){if(!featured)featuredArticle.hidden=true;else{featuredArticle.hidden=false;$('.featured-info h3',featuredArticle).textContent=featured.title;$('.featured-info .lead',featuredArticle).textContent=featured.tagline||'Apresentação pública ainda não cadastrada.';const desc=$('.featured-info .lead',featuredArticle).nextElementSibling;if(desc)desc.textContent=featured.description||'Descrição pública ainda não cadastrada.';$('.art-title',featuredArticle).textContent=featured.title;$('.featured-info .tag-list',featuredArticle).innerHTML=featured.tropes.map(t=>`<span>${esc(t)}</span>`).join('');const open=$('[data-open-book]',featuredArticle);if(open)open.dataset.openBook=featured.id;featuredArticle.dataset.project=featured.id;}}
        const featuredArt = $('.featured-art', featuredArticle);
    if(featuredArt){
      featuredArt.style.backgroundImage = featured?.coverUrl
        ? `linear-gradient(rgba(23,20,22,.38),rgba(23,20,22,.38)), url("${featured.coverUrl}")`
        : '';
      featuredArt.style.backgroundSize = 'cover';
      featuredArt.style.backgroundPosition = 'center';
    }
    [...new Set(data.universes.map(u=>u.name))].forEach(name=>{if(![...universeSelect.options].some(o=>o.value===name))universeSelect.add(new Option(name,name));});
    renderCatalog();
  }
  syncPublicContent().catch(error=>console.warn('Conteúdo público permanece na versão de segurança local até a próxima sincronização.',error));
})();
