(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = value => String(value || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const visibilityLabel = v => ({public:'Público',reserved:'Reservado',secret:'Secreto'}[v] || 'Secreto');
  const gate = $('#auth-gate');
  let supabase, currentUser, data = {projects:[],universes:[]};

  let selectedCoverFile = null;
let coverPreviewObjectUrl = null;
  function feedback(el, message, error=false){ if(!el)return; el.textContent=message; el.classList.toggle('error',!!error); }
  function setConnection(message, state=''){ const el=$('#connection-status'); if(el){el.textContent=message;el.classList.remove('connected','disconnected');if(state)el.classList.add(state);} }
  function showGate(message=''){ document.body.classList.add('is-locked'); gate.hidden=false; if(message)feedback($('#login-feedback'),message,true); }
  function showStudio(){ document.body.classList.remove('is-locked'); gate.hidden=true; $('#admin-email').textContent=currentUser?.email||'Administradora'; setConnection('CONECTADO À NUVEM','connected'); }
  function toast(msg){const el=$('#toast');if(!el)return;el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800);}
  function projectMark(p){return (p.title||'AO').split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();}
  const projectById = id => data.projects.find(p=>p.id===id);
  const views = $$('.view');
  function showView(name){views.forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));window.scrollTo({top:0,behavior:'smooth'});if(name==='library')renderLibrary();}
  $$('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
  $$('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));

  async function requireAdmin(user){
    const {data:row,error}=await supabase.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
    if(error) throw error;
    if(!row) throw new Error('Esta conta não está autorizada como administradora do Allexya Studio.');
  }

  async function loadData(){
    const [projectsRes,universesRes,projectTropesRes,tropesRes,charactersRes,projectUniversesRes] = await Promise.all([
      supabase.from('projects').select('*').order('sort_order'),
      supabase.from('universes').select('*').order('sort_order'),
      supabase.from('project_tropes').select('project_id,trope_id,is_confirmed'),
      supabase.from('tropes').select('id,name,slug'),
      supabase.from('characters').select('id,project_id,name,visibility'),
      supabase.from('project_universes').select('project_id,universe_id,is_primary')
    ]);
    for(const r of [projectsRes,universesRes,projectTropesRes,tropesRes,charactersRes,projectUniversesRes]) if(r.error) throw r.error;
    const tropeNames=new Map(tropesRes.data.map(t=>[t.id,t.name]));
    const universeNames=new Map(universesRes.data.map(u=>[u.id,u.name]));
    data.universes=universesRes.data.map(u=>({id:u.id,name:u.name,note:u.description||u.short_label||'Categoria literária',color:u.color_primary||'#6D263D',public:u.is_public}));
    data.projects=projectsRes.data.map(p=>({
      id:p.id,slug:p.slug,title:p.display_title||p.public_title||p.working_title,workingTitle:p.working_title,
      titleState:p.title_state,universe:(projectUniversesRes.data.find(x=>x.project_id===p.id&&x.is_primary)||projectUniversesRes.data.find(x=>x.project_id===p.id))?.universe_id,
      universeName:'',status:p.editorial_status,visibility:p.visibility,presentation:p.presentation_mode,
      tagline:p.tagline||'',description:p.public_description||'',descriptionState:p.public_description_state,
      tropes:projectTropesRes.data.filter(x=>x.project_id===p.id&&x.is_confirmed).map(x=>tropeNames.get(x.trope_id)).filter(Boolean),
      characters:charactersRes.data.filter(x=>x.project_id===p.id).map(x=>x.name),featured:p.is_home_featured,
      cover:p.cover_path,playlist:null,officialSynopsis:p.official_synopsis,sortOrder:p.sort_order
    })).map(p=>({...p,universe:data.universes.find(u=>u.id===p.universe)?.name||'Romance Contemporâneo',universeId:p.universe}));
    data.projects.sort((a,b)=>(a.sortOrder??0)-(b.sortOrder??0));
    
    data.projects = await Promise.all(data.projects.map(async p => {
      if (!p.cover) return { ...p, coverUrl: '' };

      const [bucket, ...pathParts] = p.cover.split('/');
      const storagePath = pathParts.join('/');

      if (!storagePath || !['site-public-media', 'site-private-media'].includes(bucket)) {
        return { ...p, coverUrl: '' };
      }

      if (bucket === 'site-public-media') {
        const { data: publicData } = supabase.storage
          .from(bucket)
          .getPublicUrl(storagePath);

        return { ...p, coverUrl: publicData?.publicUrl || '' };
      }

      const { data: privateData, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(storagePath, 3600);

      if (error) {
        console.warn('Não foi possível carregar a capa privada:', p.title, error);
        return { ...p, coverUrl: '' };
      }

      return { ...p, coverUrl: privateData?.signedUrl || '' };
    }));

    renderAll();
  }

  function renderStats(){
    $('#stat-total').textContent=data.projects.length;
    $('#stat-public').textContent=data.projects.filter(p=>p.visibility==='public').length;
    $('#stat-secret').textContent=data.projects.filter(p=>p.visibility==='secret').length;
    $('#stat-progress').textContent=data.projects.filter(p=>p.status==='Em desenvolvimento').length;
  }
  
  function projectCoverHTML(p) {
    return p.coverUrl
      ? `<img src="${safe(p.coverUrl)}" alt="Capa de ${safe(p.title)}" loading="lazy">`
      : safe(projectMark(p));
  }

  function rowHTML(p) {
    return `<div class="project-row">
      <div class="project-symbol">${projectCoverHTML(p)}</div>
      <div>
        <strong>${safe(p.title)}</strong>
        <small>${safe(p.universe || 'Universo não definido')} · ${safe(p.status || 'Em desenvolvimento')}</small>
      </div>
      <div class="badges">
        <span class="badge ${p.visibility === 'public' ? 'public' : p.visibility === 'secret' ? 'secret' : ''}">${visibilityLabel(p.visibility)}</span>
      </div>
    </div>`;
  }

  function renderRecent(){const recent=[...data.projects].slice(0,4);$('#recent-list').innerHTML=recent.length?recent.map(rowHTML).join(''):'<p class="muted">Sua biblioteca está pronta para receber o primeiro projeto.</p>';}
  
  function renderLibrary() {
    const q = $('#project-search').value.trim().toLocaleLowerCase('pt-BR');
    const v = $('#visibility-filter').value;
    const s = $('#status-filter').value;

    const list = data.projects.filter(p =>
      (p.title || '').toLocaleLowerCase('pt-BR').includes(q) &&
      (v === 'all' || p.visibility === v) &&
      (s === 'all' || p.status === s)
    );

    $('#library-list').innerHTML = list.length
      ? list.map(p => `
        <article class="project-card">
          <div class="project-symbol">${projectCoverHTML(p)}</div>
          <div class="project-card-main">
            <h3>${safe(p.title)}</h3>
            <span class="badge ${p.visibility === 'public' ? 'public' : p.visibility === 'secret' ? 'secret' : ''}">${visibilityLabel(p.visibility)}</span>
            <p>${safe(p.universe || 'Universo não definido')} · ${safe(p.status || 'Em desenvolvimento')}<br>${safe(p.presentation === 'mysterious' ? 'Apresentação misteriosa' : 'Apresentação editorial')}</p>
            <div class="card-actions">
              <button class="secondary" data-edit="${safe(p.id)}">Editar projeto</button>
              <button class="secondary" data-toggle="${safe(p.id)}">${p.visibility === 'public' ? 'Tornar secreto' : 'Tornar público'}</button>
            </div>
          </div>
        </article>
      `).join('')
      : '<div class="panel"><p class="muted">Nenhum projeto encontrado. Experimente alterar os filtros ou cadastre uma nova história.</p></div>';

    $$('[data-edit]').forEach(b =>
      b.addEventListener('click', () => openEditor(b.dataset.edit))
    );

    $$('[data-toggle]').forEach(b =>
      b.addEventListener('click', async () => {
        const p = projectById(b.dataset.toggle);
        if (!p) return;

        const next = p.visibility === 'public' ? 'secret' : 'public';

        const { error } = await supabase.from('projects')
          .update({ visibility: next, is_home_featured: next === 'public' && p.featured })
          .eq('id', p.id);

        if (error) {
          toast('Não foi possível atualizar a visibilidade.');
          console.error(error);
          return;
        }

        await refresh();
        toast(`Visibilidade atualizada: ${visibilityLabel(next)}.`);
      })
    );
  }

  function renderUniverses(){$('#universe-list').innerHTML=data.universes.map(u=>`<article class="universe-item"><span class="universe-color" style="background:${safe(u.color)}"></span><div><strong>${safe(u.name)}</strong><small>${safe(u.note||'Categoria literária')}</small></div></article>`).join('');}
  function renderAll(){renderStats();renderRecent();renderLibrary();renderUniverses();}
  async function refresh(){await loadData();}

  const dialog=$('#editor');
 function openEditor(id){
  const p = id ? projectById(id) : null;

  $('#project-form').reset();

  selectedCoverFile = null;

  if (coverPreviewObjectUrl) {
    URL.revokeObjectURL(coverPreviewObjectUrl);
    coverPreviewObjectUrl = null;
  }

  const coverInput = $('#project-cover-file');
  const coverPreview = $('#cover-preview');
  const coverImage = $('#cover-preview-image');
  const coverFeedback = $('#cover-feedback');

  coverInput.value = '';
  coverPreview.hidden = true;
  coverImage.removeAttribute('src');
  coverFeedback.textContent = 'A imagem será enviada ao salvar o projeto.';

  coverInput.onchange = () => {
    const file = coverInput.files?.[0];

    selectedCoverFile = null;

    if (coverPreviewObjectUrl) {
      URL.revokeObjectURL(coverPreviewObjectUrl);
      coverPreviewObjectUrl = null;
    }

    if (!file) {
      coverPreview.hidden = true;
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif'
    ];

    if (!allowedTypes.includes(file.type)) {
      coverInput.value = '';
      coverFeedback.textContent = 'Formato não permitido. Use JPG, PNG, WebP ou AVIF.';
      coverPreview.hidden = true;
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      coverInput.value = '';
      coverFeedback.textContent = 'A imagem ultrapassa o limite de 20 MB.';
      coverPreview.hidden = true;
      return;
    }

    selectedCoverFile = file;
    coverPreviewObjectUrl = URL.createObjectURL(file);
    coverImage.src = coverPreviewObjectUrl;
    coverPreview.hidden = false;
    coverFeedback.textContent = 'Imagem selecionada! Ela será enviada ao salvar.';
  };

  $('#project-id').value = p?.id || '';
  $('#editor-title').textContent = p ? 'Editar projeto' : 'Novo projeto';

  $('#project-title').value = p?.workingTitle || p?.title || '';
  $('#project-universe').value = p?.universe || 'Romance Contemporâneo';
  $('#project-status').value = p?.status || 'Em desenvolvimento';
  $('#project-title-state').value = p?.titleState || 'not_defined';
  $('#project-description-state').value = p?.descriptionState || 'not_defined';
  $('#project-visibility').value = p?.visibility || 'secret';
  $('#project-presentation').value = p?.presentation || 'editorial';
  $('#project-tagline').value = p?.tagline || '';
  $('#project-description').value = p?.description || '';
  $('#project-tropes').value = (p?.tropes || []).join(', ');
  $('#project-characters').value = (p?.characters || []).join(', ');
  $('#project-featured').checked = !!p?.featured;

  $('#editor-feedback').textContent = 'As alterações serão salvas no banco em nuvem.';
  dialog.showModal();
}
  $('#new-project').addEventListener('click',()=>openEditor());$('#new-from-dashboard').addEventListener('click',()=>{showView('library');openEditor();});$('#close-editor').addEventListener('click',()=>dialog.close());$('#cancel-editor').addEventListener('click',()=>dialog.close());

  async function saveProject(event){
    event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;
    const oldId=$('#project-id').value;const workingTitle=$('#project-title').value.trim();const titleState=$('#project-title-state').value;const visibility=$('#project-visibility').value;
    const universe=data.universes.find(u=>u.name===$('#project-universe').value);
    if(!universe){feedback($('#editor-feedback'),'Universo não encontrado. Atualize a página e tente novamente.',true);return;}
    const projectPayload={
      slug:oldId?(projectById(oldId)?.slug||slugify(workingTitle)):slugify(workingTitle)+'-'+Math.random().toString(36).slice(2,7),
      working_title:workingTitle,title_state:titleState,
      public_title:titleState==='confirmed'?workingTitle:null,
      tagline:$('#project-tagline').value.trim()||null,
      public_description:$('#project-description').value.trim()||null,
      public_description_state:$('#project-description-state').value,
      editorial_status:$('#project-status').value,visibility,
      presentation_mode:$('#project-presentation').value,
      is_home_featured:visibility==='public'&&$('#project-featured').checked,
      updated_at:new Date().toISOString()
    };
    const submit=$('#project-form button[type="submit"]');submit.disabled=true;feedback($('#editor-feedback'),'Salvando na nuvem…');
    try{
      let projectId=oldId;
      if(oldId){const {error}=await supabase.from('projects').update(projectPayload).eq('id',oldId);if(error)throw error;}
      else {const {data:created,error}=await supabase.from('projects').insert(projectPayload).select('id').single();if(error)throw error;projectId=created.id;}
      if (selectedCoverFile) {
  const bucket = visibility === 'public'
    ? 'site-public-media'
    : 'site-private-media';

  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif'
  };

  const extension = extensions[selectedCoverFile.type];
  const storagePath = `projects/${projectId}/cover-${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, selectedCoverFile, {
      cacheControl: '3600',
      contentType: selectedCoverFile.type,
      upsert: false
    });

  if (uploadError) throw uploadError;

  const coverPath = `${bucket}/${storagePath}`;

  const { error: coverError } = await supabase
    .from('projects')
    .update({ cover_path: coverPath })
    .eq('id', projectId);

  if (coverError) {
    await supabase.storage.from(bucket).remove([storagePath]);
    throw coverError;
  }

  const { error: mediaError } = await supabase
    .from('media_assets')
    .insert({
      project_id: projectId,
      storage_bucket: bucket,
      storage_path: storagePath,
      alt_text: `Capa de ${workingTitle}`,
      visibility,
      media_category: 'cover'
    });

  if (mediaError) throw mediaError;
}
      await supabase.from('project_universes').delete().eq('project_id',projectId);
      const {error:universeError}=await supabase.from('project_universes').insert({project_id:projectId,universe_id:universe.id,is_primary:true});if(universeError)throw universeError;
      const tropeNames=$('#project-tropes').value.split(',').map(x=>x.trim()).filter(Boolean);
      const {error:deleteTropeError}=await supabase.from('project_tropes').delete().eq('project_id',projectId);if(deleteTropeError)throw deleteTropeError;
      for(const name of tropeNames){
        const slug=slugify(name);const {data:trope,error:tropeError}=await supabase.from('tropes').upsert({slug,name},{onConflict:'slug'}).select('id').single();if(tropeError)throw tropeError;
        const {error:linkError}=await supabase.from('project_tropes').insert({project_id:projectId,trope_id:trope.id,is_confirmed:true});if(linkError)throw linkError;
      }
      const characterNames=$('#project-characters').value.split(',').map(x=>x.trim()).filter(Boolean);
      const {data:existingCharacters,error:characterReadError}=await supabase.from('characters').select('name').eq('project_id',projectId);if(characterReadError)throw characterReadError;
      const existingSet=new Set(existingCharacters.map(c=>c.name.toLocaleLowerCase('pt-BR')));
      const newCharacters=characterNames.filter(n=>!existingSet.has(n.toLocaleLowerCase('pt-BR'))).map((name,i)=>({project_id:projectId,name,visibility:'secret',sort_order:i}));
      if(newCharacters.length){const {error:characterInsertError}=await supabase.from('characters').insert(newCharacters);if(characterInsertError)throw characterInsertError;}
      dialog.close();await refresh();toast('Projeto salvo no Supabase!');
    }catch(error){console.error(error);feedback($('#editor-feedback'),error.message||'Não foi possível salvar. Verifique sua conexão e tente novamente.',true);}
    finally{submit.disabled=false;}
  }
  $('#project-form').addEventListener('submit',saveProject);
  $('#project-search').addEventListener('input',renderLibrary);$('#visibility-filter').addEventListener('change',renderLibrary);$('#status-filter').addEventListener('change',renderLibrary);

  $('#export-data').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='allexya-studio-backup.json';a.click();URL.revokeObjectURL(url);$('#backup-feedback').textContent='Backup exportado com os dados carregados do Supabase.';});
  $('#import-data').addEventListener('change',e=>{e.target.value='';$('#backup-feedback').textContent='A restauração de backups será habilitada após a validação de importação em lote.';});

  $('#login-form').addEventListener('submit',async e=>{
    e.preventDefault();const button=$('#login-submit');button.disabled=true;feedback($('#login-feedback'),'Verificando acesso…');
    try{const {data:authData,error}=await supabase.auth.signInWithPassword({email:$('#login-email').value.trim(),password:$('#login-password').value});if(error)throw error;currentUser=authData.user;await requireAdmin(currentUser);showStudio();await loadData();}
    catch(error){console.error(error);await supabase.auth.signOut();currentUser=null;showGate(error.message||'Não foi possível entrar. Confira e-mail e senha.');}
    finally{button.disabled=false;}
  });
  $('#logout-button').addEventListener('click',async()=>{await supabase.auth.signOut();currentUser=null;data={projects:[],universes:[]};showGate();setConnection('DESCONECTADO','disconnected');});

  async function boot(){
    if(!window.supabase?.createClient||!window.SUPABASE_CONFIG?.url||!window.SUPABASE_CONFIG?.publishableKey){showGate('A configuração do Supabase não foi carregada. Confira os arquivos do projeto.');return;}
    supabase=window.supabase.createClient(window.SUPABASE_CONFIG.url,window.SUPABASE_CONFIG.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    setConnection('CONECTANDO…');
    const {data:{session},error}=await supabase.auth.getSession();if(error)console.warn(error);
    if(session?.user){
      try{currentUser=session.user;await requireAdmin(currentUser);showStudio();await loadData();}
      catch(err){console.error(err);await supabase.auth.signOut();currentUser=null;showGate(err.message||'Acesso não autorizado.');}
    }else{showGate();}
    supabase.auth.onAuthStateChange(async(event,sessionNow)=>{
      if(event==='SIGNED_OUT'){currentUser=null;showGate();setConnection('DESCONECTADO','disconnected');}
    });
  }
  boot().catch(err=>{console.error(err);showGate('Não foi possível conectar ao Supabase. Atualize a página e tente novamente.');});
})();
