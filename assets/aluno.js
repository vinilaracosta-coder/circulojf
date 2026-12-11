/* Área de alunos — Círculo de Estudos Psicanalíticos de Juiz de Fora */
(function () {
  'use strict';
  var CFG = window.CIRCULO_CONFIG || {};
  var DEMO = !(CFG.supabaseUrl && CFG.supabaseAnonKey);

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function uid() { return 'id' + Math.random().toString(36).slice(2, 10); }
  var MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  function dataBR(iso) { var p = iso.split('-'); return { d: p[2], m: MESES[+p[1] - 1], a: p[0], full: p[2] + '/' + p[1] + '/' + p[0] }; }
  function hojeISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function videoId(v) { if (!v) return ''; v = String(v).trim(); var m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(v) ? v : ''); }
  function ehOnline(e) { return !!e && e.modalidade === 'online'; }
  var SELO_ONLINE = '<span class="selo-online">Exclusivamente online</span>';
  function playlistId(v) { if (!v) return ''; var m = String(v).match(/[?&]list=([A-Za-z0-9_-]+)/); return m ? m[1] : String(v).trim(); }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('on'); }); setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 400); }, 3800); }
  function confirma(b, fn) { if (b.dataset.conf) { fn(); return; } b.dataset.conf = '1'; var t = b.textContent; b.textContent = 'Confirmar?'; b.classList.add('alerta'); setTimeout(function () { if (b.isConnected) { delete b.dataset.conf; b.textContent = t; b.classList.remove('alerta'); } }, 3000); }
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  var TITULOS = ['O surgimento da psicanálise e a metapsicologia freudiana', 'Psicopatologia psicanalítica', 'Teoria da técnica', 'Psicanálise e cultura', 'Metapsicologias pós-freudianas', 'Tópicos de aprofundamento em psicanálise'];

  /* ---------- modo demonstração (dados de exemplo no navegador) ---------- */
  var KEY = 'circulo-area-demo-v5';
  var PROFS = ['Cícero Villela', 'Otávio Pacheco', 'Vinícius Lara'];
  function quartas(inicio, n) { var d = new Date(inicio + 'T12:00:00'), out = []; while (d.getDay() !== 3) d.setDate(d.getDate() + 1); for (var i = 0; i < n; i++) { out.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 7); } return out; }
  var TEMAS = {
    1: [['Apresentação do curso e do módulo', 'Freud, S. (1925). Um estudo autobiográfico.'], ['Os estudos sobre a histeria', 'Freud, S. & Breuer, J. (1895). Estudos sobre a histeria.'], ['O Projeto de 1895', 'Freud, S. (1895). Projeto para uma psicologia científica.'], ['A interpretação dos sonhos I', 'Freud, S. (1900). A interpretação dos sonhos, cap. II.'], ['A interpretação dos sonhos II', 'Freud, S. (1900). A interpretação dos sonhos, cap. VII.']],
    3: [['Recomendações aos médicos', 'Freud, S. (1912). Recomendações ao médico que pratica a psicanálise.'], ['A dinâmica da transferência', 'Freud, S. (1912). A dinâmica da transferência.'], ['O início do tratamento', 'Freud, S. (1913). O início do tratamento.'], ['Recordar, repetir e elaborar', 'Freud, S. (1914). Recordar, repetir e elaborar.']],
    5: [['Melanie Klein: posições', 'Klein, M. (1946). Notas sobre alguns mecanismos esquizoides.'], ['Winnicott: objetos transicionais', 'Winnicott, D. W. (1953). Objetos transicionais e fenômenos transicionais.'], ['Lacan: o estádio do espelho', 'Lacan, J. (1949). O estádio do espelho como formador da função do eu.']]
  };
  function seed() {
    var turmas = [{ id: 't24', nome: 'Turma 2024', codigo: 'FREUD24' }, { id: 't25', nome: 'Turma 2025', codigo: 'FREUD25' }, { id: 't26', nome: 'Turma 2026', codigo: 'FREUD26' }];
    // módulo em andamento de cada turma (2026-2027): 2024 → 5, 2025 → 3, 2026 → 1
    var atual = { t24: 5, t25: 3, t26: 1 }, modulos = [], encontros = [], textos = [];
    turmas.forEach(function (t) {
      for (var n = 1; n <= 6; n++) {
        var mid = t.id + 'm' + n;
        modulos.push({ id: mid, turma_id: t.id, numero: n, titulo: TITULOS[n - 1], descricao: '20 encontros · 60 horas · quartas-feiras, 19h às 22h', playlist: n <= atual[t.id] ? 'PLxxxxDEMO' + n : '' });
        if (n === atual[t.id]) {
          var temas = TEMAS[n] || TEMAS[1], ini = new Date('2026-12-16T12:00:00'); ini.setDate(ini.getDate() - 7 * (temas.length - 2)); var datas = quartas(ini.toISOString().slice(0, 10), temas.length + 1);
          datas.forEach(function (d, i) { var tm = temas[i] || ['Encerramento do módulo e discussão de casos', 'Retomada das leituras do módulo.'], eid = uid(); encontros.push({ id: eid, modulo_id: mid, data: d, tema: tm[0], professor: PROFS[i % 3], modalidade: (i % 4 === 2 ? 'online' : 'misto'), leitura: tm[1], video: d < '2026-12-10' ? 'https://youtu.be/DEMOvideo' + String(i).padStart(2, '0') : '' }); if (temas[i]) textos.push({ id: uid(), modulo_id: mid, encontro_id: eid, titulo: tm[1], url: '#', ordem: i }); });
        } else if (n < atual[t.id]) {
          textos.push({ id: uid(), modulo_id: mid, encontro_id: null, titulo: 'Bibliografia do módulo ' + n + ' (PDF)', url: '#', ordem: 0 });
        }
      }
    });
    var perfis = [
      { id: 'u1', nome: 'Ana Beatriz Souza', email: 'ana@exemplo.com', turma_id: 't26', papel: 'aluno', ativo: true },
      { id: 'u2', nome: 'Bruno Carvalho', email: 'bruno@exemplo.com', turma_id: 't26', papel: 'aluno', ativo: true },
      { id: 'u3', nome: 'Carla Mendes', email: 'carla@exemplo.com', turma_id: 't25', papel: 'aluno', ativo: true },
      { id: 'u4', nome: 'Daniel Rocha', email: 'daniel@exemplo.com', turma_id: 't25', papel: 'aluno', ativo: false },
      { id: 'u5', nome: 'Elisa Prado', email: 'elisa@exemplo.com', turma_id: 't24', papel: 'aluno', ativo: true },
      { id: 'c1', nome: 'Coordenação (demonstração)', email: 'coordenacao@exemplo.com', turma_id: 't26', papel: 'coordenacao', ativo: true }
    ];
    return { turmas: turmas, modulos: modulos, encontros: encontros, textos: textos, perfis: perfis, sessao: null };
  }
  // guarda no localStorage; se o navegador bloquear (ex.: prévia), usa window.name, que sobrevive à troca de página
  function lerBruto() { try { var v = localStorage.getItem(KEY); if (v) return v; } catch (e) {} try { var n = JSON.parse(window.name || '{}'); return n[KEY] || null; } catch (e) { return null; } }
  function load() { try { var d = JSON.parse(lerBruto()); if (d && d.turmas) return d; } catch (e) {} var s = seed(); save(s); return s; }
  function save(d) { var j = JSON.stringify(d); try { localStorage.setItem(KEY, j); } catch (e) {} try { var n = {}; try { n = JSON.parse(window.name || '{}') || {}; } catch (e) {} n[KEY] = j; window.name = JSON.stringify(n); } catch (e) {} }

  var Demo = {
    demo: true,
    sessao: function () { var d = load(); return Promise.resolve(d.sessao ? d.perfis.filter(function (p) { return p.id === d.sessao; })[0] || null : null); },
    entrar: function (email) { var d = load(); var p = d.perfis.filter(function (x) { return x.email.toLowerCase() === String(email).toLowerCase().trim(); })[0] || d.perfis[0]; if (!p.ativo) return Promise.reject(new Error('Seu acesso está suspenso. Fale com a coordenação.')); d.sessao = p.id; save(d); return Promise.resolve(p); },
    entrarComo: function (id) { var d = load(); d.sessao = id; save(d); },
    cadastrar: function (nome, email, senha, codigo) {
      var d = load(); var t = d.turmas.filter(function (x) { return x.codigo.toUpperCase() === String(codigo).toUpperCase().trim(); })[0];
      if (!t) return Promise.reject(new Error('Código da turma inválido. Confira com a coordenação.'));
      if (d.perfis.some(function (p) { return p.email.toLowerCase() === email.toLowerCase(); })) return Promise.reject(new Error('Já existe uma conta com este e-mail.'));
      var p = { id: uid(), nome: nome, email: email, turma_id: t.id, papel: 'aluno', ativo: true }; d.perfis.push(p); d.sessao = p.id; save(d); return Promise.resolve({ perfil: p });
    },
    recuperar: function () { return Promise.resolve(); },
    sair: function () { var d = load(); d.sessao = null; save(d); return Promise.resolve(); },
    turmas: function () { return Promise.resolve(load().turmas); },
    modulos: function (turmaId) {
      var d = load();
      return Promise.resolve(d.modulos.filter(function (m) { return m.turma_id === turmaId; }).sort(function (a, b) { return a.numero - b.numero; }).map(function (m) {
        return Object.assign({}, m, {
          encontros: d.encontros.filter(function (e) { return e.modulo_id === m.id; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; }),
          textos: d.textos.filter(function (t) { return t.modulo_id === m.id; }).sort(function (a, b) { return a.ordem - b.ordem; })
        });
      }));
    },
    abrirTexto: function () { toast('Na demonstração os textos não abrem. No site real, o PDF abre numa nova aba.'); },
    alunos: function () { var d = load(); return Promise.resolve(d.perfis.filter(function (p) { return p.papel === 'aluno'; })); },
    salvarPerfil: function (id, campos) { var d = load(); d.perfis.forEach(function (p) { if (p.id === id) Object.assign(p, campos); }); save(d); return Promise.resolve(); },
    salvarTurma: function (t) { var d = load(); if (t.id) d.turmas.forEach(function (x) { if (x.id === t.id) Object.assign(x, t); }); else { t.id = uid(); d.turmas.push(t); for (var n = 1; n <= 6; n++) d.modulos.push({ id: t.id + 'm' + n, turma_id: t.id, numero: n, titulo: TITULOS[n - 1], descricao: '', playlist: '' }); } save(d); return Promise.resolve(t); },
    salvarModulo: function (m) { var d = load(); d.modulos.forEach(function (x) { if (x.id === m.id) Object.assign(x, m); }); save(d); return Promise.resolve(); },
    salvarEncontro: function (e) { var d = load(); if (e.id) d.encontros.forEach(function (x) { if (x.id === e.id) Object.assign(x, e); }); else { e.id = uid(); d.encontros.push(e); } save(d); return Promise.resolve(); },
    apagarEncontro: function (id) { var d = load(); d.encontros = d.encontros.filter(function (x) { return x.id !== id; }); save(d); return Promise.resolve(); },
    salvarTexto: function (t) { var d = load(); t.id = uid(); t.url = t.url || '#'; t.ordem = d.textos.length; d.textos.push(t); save(d); return Promise.resolve(); },
    apagarTexto: function (id) { var d = load(); d.textos = d.textos.filter(function (x) { return x.id !== id; }); save(d); return Promise.resolve(); },
    reiniciar: function () { try { localStorage.removeItem(KEY); } catch (e) {} window.name = ''; }
  };

  /* ---------- Supabase (site real) ---------- */
  function Supa() {
    var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    function ok(r) { if (r.error) throw r.error; return r.data; }
    function perfil(user) { return sb.from('perfis').select('*').eq('id', user.id).single().then(ok); }
    return {
      demo: false,
      sessao: function () { return sb.auth.getSession().then(function (r) { var s = r.data && r.data.session; return s ? perfil(s.user) : null; }); },
      entrar: function (email, senha) {
        return sb.auth.signInWithPassword({ email: email, password: senha }).then(function (r) {
          if (r.error) throw new Error(/confirm/i.test(r.error.message) ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.' : 'E-mail ou senha incorretos.');
          return perfil(r.data.user).then(function (p) { if (!p.ativo) { sb.auth.signOut(); throw new Error('Seu acesso está suspenso. Fale com a coordenação.'); } return p; });
        });
      },
      cadastrar: function (nome, email, senha, codigo) {
        return sb.auth.signUp({ email: email, password: senha, options: { data: { nome: nome, codigo: codigo }, emailRedirectTo: location.href.split('#')[0] } }).then(function (r) {
          if (r.error) throw new Error(/database error/i.test(r.error.message) ? 'Código da turma inválido. Confira com a coordenação.' : /registered/i.test(r.error.message) ? 'Já existe uma conta com este e-mail.' : /password/i.test(r.error.message) ? 'A senha precisa ter pelo menos 6 caracteres.' : r.error.message);
          return r.data.session ? perfil(r.data.user).then(function (p) { return { perfil: p }; }) : { confirmar: true };
        });
      },
      recuperar: function (email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }).then(ok); },
      sair: function () { return sb.auth.signOut(); },
      turmas: function () { return sb.from('turmas').select('*').order('nome').then(ok); },
      modulos: function (turmaId) { return sb.from('modulos').select('*, encontros(*), textos(*)').eq('turma_id', turmaId).order('numero').then(ok).then(function (ms) { ms.forEach(function (m) { m.encontros.sort(function (a, b) { return a.data < b.data ? -1 : 1; }); m.textos.sort(function (a, b) { return a.ordem - b.ordem; }); }); return ms; }); },
      abrirTexto: function (t) {
        if (t.url) { window.open(t.url, '_blank', 'noopener'); return; }
        var w = window.open('', '_blank');
        sb.storage.from('textos').createSignedUrl(t.arquivo, 3600).then(function (r) { if (r.error) { w.close(); toast('Não foi possível abrir o arquivo.'); } else w.location = r.data.signedUrl; });
      },
      alunos: function () { return sb.from('perfis').select('*').eq('papel', 'aluno').order('nome').then(ok); },
      salvarPerfil: function (id, c) { return sb.from('perfis').update(c).eq('id', id).then(ok); },
      salvarTurma: function (t) {
        if (t.id) return sb.from('turmas').update({ nome: t.nome, codigo: t.codigo }).eq('id', t.id).then(ok);
        return sb.from('turmas').insert({ nome: t.nome, codigo: t.codigo }).select().single().then(ok).then(function (nt) {
          return sb.from('modulos').insert(TITULOS.map(function (ti, i) { return { turma_id: nt.id, numero: i + 1, titulo: ti }; })).then(ok).then(function () { return nt; });
        });
      },
      salvarModulo: function (m) { return sb.from('modulos').update({ titulo: m.titulo, descricao: m.descricao, playlist: m.playlist }).eq('id', m.id).then(ok); },
      salvarEncontro: function (e) { var c = { modulo_id: e.modulo_id, data: e.data, tema: e.tema, professor: e.professor || null, modalidade: e.modalidade === 'online' ? 'online' : 'misto', leitura: e.leitura, video: e.video || null }; return (e.id ? sb.from('encontros').update(c).eq('id', e.id) : sb.from('encontros').insert(c)).then(ok); },
      apagarEncontro: function (id) { return sb.from('encontros').delete().eq('id', id).then(ok); },
      salvarTexto: function (t, arquivo, turmaId) {
        var ins = function (path) { return sb.from('textos').insert({ modulo_id: t.modulo_id, encontro_id: t.encontro_id || null, titulo: t.titulo, arquivo: path || null, url: path ? null : (t.url || null) }).then(ok); };
        if (!arquivo) return ins(null);
        var path = turmaId + '/' + t.modulo_id + '/' + Date.now() + '-' + arquivo.name.normalize('NFD').replace(/[^\w.-]+/g, '_');
        return sb.storage.from('textos').upload(path, arquivo, { contentType: arquivo.type || 'application/pdf' }).then(ok).then(function () { return ins(path); });
      },
      apagarTexto: function (id) {
        return sb.from('textos').select('arquivo').eq('id', id).single().then(ok).then(function (t) {
          return (t.arquivo ? sb.storage.from('textos').remove([t.arquivo]) : Promise.resolve()).then(function () { return sb.from('textos').delete().eq('id', id).then(ok); });
        });
      }
    };
  }

  function backend() {
    if (DEMO) return Promise.resolve(Demo);
    if (window.supabase) return Promise.resolve(Supa());
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.onload = function () { res(Supa()); }; s.onerror = function () { rej(new Error('Não foi possível carregar o serviço de login.')); };
      document.head.appendChild(s);
    });
  }

  /* ---------- interface: aluno ---------- */
  if (DEMO) window.__circuloDemo = { entrarComo: Demo.entrarComo };
  var root = document.getElementById('area');
  if (!root) return;
  var MODO = root.getAttribute('data-modo'); // 'aluno' | 'coordenacao'
  var API, PERFIL, TURMAS = [];

  function banner() { return DEMO ? '<div class="demo-banner"><b>Modo demonstração.</b> Dados de exemplo, salvos só neste navegador. <button type="button" class="linkish" data-acao="reiniciar">Recomeçar a demonstração</button></div>' : ''; }
  function msg(el, texto, tipo) { el.innerHTML = texto ? '<p class="form-msg ' + (tipo || 'erro') + '">' + esc(texto) + '</p>' : ''; }

  function telaLogin(aba) {
    aba = aba || 'entrar';
    var demoAtalhos = DEMO ? '<div class="demo-atalhos"><p>Atalhos da demonstração:</p><button type="button" class="btn ghost" data-demo="u1">Entrar como aluna (Turma 2026)</button><button type="button" class="btn ghost" data-demo="u3">Entrar como aluna (Turma 2025)</button><button type="button" class="btn ghost" data-demo="c1">Entrar como coordenação</button><p class="dica">Para testar o cadastro, use um dos códigos: <code>FREUD24</code>, <code>FREUD25</code> ou <code>FREUD26</code>.</p></div>' : '';
    root.innerHTML = banner() + '<div class="auth"><div class="auth-intro"><p class="eyebrow">Área do aluno</p><h1>Formação em Psicanálise</h1><p>Espaço reservado aos alunos da Formação. Aqui você encontra o cronograma, os textos e os vídeos de cada módulo da sua turma.</p><p class="muted">No primeiro acesso, crie sua conta com o código da turma que a coordenação enviou a você.</p></div>' +
      '<div class="auth-card"><div class="tabs" role="tablist"><button role="tab" data-aba="entrar" aria-selected="' + (aba === 'entrar') + '">Entrar</button><button role="tab" data-aba="cadastrar" aria-selected="' + (aba === 'cadastrar') + '">Criar conta</button></div>' +
      (aba === 'entrar'
        ? '<form id="f-entrar" novalidate><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha<input type="password" name="senha" autocomplete="current-password" required></label><div class="out"></div><button class="btn" type="submit">Entrar</button><button type="button" class="linkish" data-acao="esqueci">Esqueci minha senha</button></form>'
        : aba === 'cadastrar'
        ? '<form id="f-cadastrar" novalidate><label>Nome completo<input name="nome" autocomplete="name" required></label><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha <span class="muted">(mínimo de 6 caracteres)</span><input type="password" name="senha" autocomplete="new-password" minlength="6" required></label><label>Código da turma<input name="codigo" autocomplete="off" required placeholder="Ex.: FREUD26" style="text-transform:uppercase"></label><div class="out"></div><button class="btn" type="submit">Criar conta</button></form>'
        : '<form id="f-recuperar" novalidate><p class="muted">Informe seu e-mail. Enviaremos um link para você criar uma nova senha.</p><label>E-mail<input type="email" name="email" autocomplete="email" required></label><div class="out"></div><button class="btn" type="submit">Enviar link</button><button type="button" class="linkish" data-aba="entrar">Voltar</button></form>') +
      '</div>' + demoAtalhos + '</div>';
    $$('[data-aba]', root).forEach(function (b) { b.onclick = function () { telaLogin(b.getAttribute('data-aba')); }; });
    var esq = $('[data-acao=esqueci]', root); if (esq) esq.onclick = function () { telaLogin('recuperar'); };
    $$('[data-demo]', root).forEach(function (b) { b.onclick = function () { Demo.entrarComo(b.getAttribute('data-demo')); iniciar(); }; });
    ligarReiniciar();
    var f = $('form', root), out = $('.out', root);
    f.onsubmit = function (ev) {
      ev.preventDefault(); var v = Object.fromEntries(new FormData(f)); var b = $('button[type=submit]', f);
      if (!f.checkValidity()) { msg(out, 'Preencha todos os campos corretamente.'); return; }
      b.disabled = true; msg(out, '');
      var p = f.id === 'f-entrar' ? API.entrar(v.email, v.senha).then(function () { iniciar(); })
        : f.id === 'f-cadastrar' ? API.cadastrar(v.nome.trim(), v.email.trim(), v.senha, v.codigo).then(function (r) { if (r.confirmar) { msg(out, 'Conta criada! Enviamos um link de confirmação para ' + v.email + '. Depois de confirmar, é só entrar.', 'ok'); f.reset(); } else iniciar(); })
        : API.recuperar(v.email.trim()).then(function () { msg(out, 'Se houver uma conta com este e-mail, o link chegará em alguns minutos.', 'ok'); });
      p.catch(function (e) { msg(out, e.message || 'Algo deu errado. Tente de novo.'); }).then(function () { b.disabled = false; });
    };
    var first = $('input', f); if (first && aba !== 'entrar') first.focus();
  }

  function ligarReiniciar() { var r = $('[data-acao=reiniciar]', root); if (r) r.onclick = function () { Demo.reiniciar(); location.reload(); }; }

  function situacao(m, hoje) {
    var e = m.encontros; if (!e.length) return m.textos.length || m.playlist ? 'concluido' : 'embreve';
    if (hoje < e[0].data) return 'embreve'; if (hoje > e[e.length - 1].data) return 'concluido'; return 'andamento';
  }
  var ROTULO = { andamento: 'Em andamento', concluido: 'Concluído', embreve: 'Em breve' };

  function turmaVista() {
    if (PERFIL.papel !== 'coordenacao') return PERFIL.turma_id;
    var q = new URLSearchParams(location.search).get('turma');
    return TURMAS.some(function (t) { return t.id === q; }) ? q : PERFIL.turma_id;
  }
  function seletorCoord() {
    if (PERFIL.papel !== 'coordenacao') return '';
    var atual = turmaVista();
    return '<label class="inline ver-turma">Ver como <select id="ver-turma">' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === atual ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></label>';
  }
  function cabecalho(sub) {
    return banner() + '<div class="area-top"><div><p class="eyebrow">Área do aluno · ' + esc(nomeTurma(turmaVista())) + '</p><h1>' + esc(sub || ('Olá, ' + PERFIL.nome.split(' ')[0])) + '</h1></div><div class="area-acoes">' + seletorCoord() + (PERFIL.papel === 'coordenacao' ? '<a class="btn ghost" href="coordenacao.html?turma=' + turmaVista() + '">Painel da coordenação</a>' : '') + '<button class="btn ghost" data-acao="sair">Sair</button></div></div>';
  }
  function textosDaAula(m, eid) { return m.textos.filter(function (t) { return (t.encontro_id || null) === (eid || null); }); }
  function rotuloAula(m, eid) { if (!eid) return 'Geral do módulo'; var i = -1; m.encontros.forEach(function (e, k) { if (e.id === eid) i = k; }); return i < 0 ? 'Geral do módulo' : 'Aula ' + (i + 1) + ' · ' + dataBR(m.encontros[i].data).full; }
  function listaArquivos(ts) { return '<ul class="textos">' + ts.map(function (t) { return '<li><button data-texto="' + t.id + '"><span class="ico" aria-hidden="true">PDF</span><span>' + esc(t.titulo) + '</span><span class="marrow" aria-hidden="true">↗</span></button></li>'; }).join('') + '</ul>'; }
  function nomeTurma(id) { var t = TURMAS.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : ''; }

  function painelAluno(turmaId) {
    turmaId = turmaId || turmaVista();
    root.innerHTML = '<p class="carregando">Carregando…</p>';
    API.modulos(turmaId).then(function (ms) {
      var hoje = hojeISO(), prox = [], atual = null;
      ms.forEach(function (m) { m.sit = situacao(m, hoje); if (m.sit === 'andamento' && !atual) atual = m; m.encontros.forEach(function (e) { if (e.data >= hoje) prox.push({ e: e, m: m }); }); });
      prox.sort(function (a, b) { return a.e.data < b.e.data ? -1 : 1; });
      var p = prox[0];
      root.innerHTML = cabecalho() +
        '<div class="area-grid"><section class="proximo">' + (p
          ? '<p class="eyebrow">Próximo encontro</p><div class="prox-data"><span class="dia">' + dataBR(p.e.data).d + '</span><span class="mes">' + dataBR(p.e.data).m + '</span></div><h2>' + esc(p.e.tema || 'Encontro') + '</h2>' + (p.e.professor ? '<p class="prof">com ' + esc(p.e.professor) + '</p>' : '') + (ehOnline(p.e) ? '<p>' + SELO_ONLINE + '</p>' : '') + '<p class="muted">Módulo ' + p.m.numero + ' · quarta-feira, 19h às 22h' + (ehOnline(p.e) ? ' · só online' : ' · presencial e online') + '</p>' + (p.e.leitura ? '<p class="leitura"><span>Leitura</span>' + esc(p.e.leitura) + '</p>' : '') + '<button class="btn" data-mod="' + p.m.id + '">Abrir o módulo ' + p.m.numero + ' →</button>'
          : '<p class="eyebrow">Próximo encontro</p><h2>Sem encontros agendados</h2><p class="muted">O cronograma aparecerá aqui assim que a coordenação publicar.</p>') +
        '</section><section><p class="eyebrow">' + (PERFIL.papel === 'coordenacao' ? 'Módulos da ' + esc(nomeTurma(turmaVista())) : 'Módulos da sua turma') + '</p><ol class="mods">' + ms.map(function (m) {
          return '<li class="mod ' + m.sit + '"><button data-mod="' + m.id + '"' + (m.sit === 'embreve' && !m.encontros.length && !m.textos.length ? ' disabled' : '') + '><span class="mnum">' + String(m.numero).padStart(2, '0') + '</span><span class="mtit">' + esc(m.titulo) + '<small>' + ROTULO[m.sit] + (m.encontros.length ? ' · ' + m.encontros.length + (m.encontros.length === 1 ? ' encontro' : ' encontros') : '') + (m.textos.length ? ' · ' + m.textos.length + (m.textos.length === 1 ? ' texto' : ' textos') : '') + (m.playlist ? ' · vídeos' : '') + '</small></span><span class="marrow" aria-hidden="true">→</span></button></li>';
        }).join('') + '</ol></section></div>';
      $$('[data-mod]', root).forEach(function (b) { b.onclick = function () { location.hash = 'modulo/' + b.getAttribute('data-mod'); }; });
      ligarComuns(); window.__MS = ms;
    }).catch(erroGeral);
  }

  function telaModulo(id) {
    var abrir = function (ms) {
      var m = ms.filter(function (x) { return x.id === id; })[0]; if (!m) { location.hash = ''; return; }
      var hoje = hojeISO(), pid = playlistId(m.playlist), nVid = m.encontros.filter(function (e) { return videoId(e.video); }).length, aba = m.encontros.length ? 'crono' : (pid || nVid) ? 'videos' : m.textos.length ? 'textos' : 'crono';
      var video = (m.encontros.length ? '<ol class="vlista">' + m.encontros.map(function (e, i) { var vid = videoId(e.video), d = dataBR(e.data); return '<li' + (vid ? '' : ' class="sem"') + '><div class="vlin"><div class="cdata"><b>' + d.d + '</b>' + d.m + '</div><div class="vtxt"><p class="ctema"><span class="muted">Encontro ' + (i + 1) + ' · </span>' + esc(e.tema || '') + '</p>' + (e.professor ? '<p class="cprof">' + esc(e.professor) + '</p>' : '') + '</div>' + (vid ? '<button class="btn ghost vbtn" data-video="' + vid + '" aria-expanded="false">▶ Assistir</button>' : '<span class="muted vsem">' + (e.data > hojeISO() ? 'Em breve' : 'Vídeo não publicado') + '</span>') + '</div><div class="vplayer" hidden></div></li>'; }).join('') + '</ol>' : '<p class="muted">Os encontros deste módulo ainda não foram publicados.</p>') +
        (pid ? '<p class="vplaylist"><a href="https://www.youtube.com/playlist?list=' + encodeURIComponent(pid) + '" target="_blank" rel="noopener">Abrir a playlist completa no YouTube ↗</a></p>' : '');
      root.innerHTML = cabecalho('Módulo ' + m.numero) +
        '<p><button class="linkish voltar" data-acao="voltar">← Todos os módulos</button></p><h2 class="mod-titulo">' + esc(m.titulo) + '</h2>' + (m.descricao ? '<p class="muted">' + esc(m.descricao) + '</p>' : '') +
        '<nav class="mod-tabs" role="tablist"><button role="tab" aria-selected="' + (aba === 'crono') + '" data-t="crono">Cronograma</button><button role="tab" aria-selected="' + (aba === 'textos') + '" data-t="textos">Textos <span class="n">' + m.textos.length + '</span></button><button role="tab" aria-selected="' + (aba === 'videos') + '" data-t="videos">Vídeos' + (nVid ? ' <span class="n">' + nVid + '</span>' : '') + '</button></nav>' +
        '<div class="mod-panel" data-p="crono"' + (aba === 'crono' ? '' : ' hidden') + '>' + (m.encontros.length ? (m.encontros.some(ehOnline) ? '<p class="crono-legenda"><span class="leg leg-misto"></span>Presencial e online <span class="leg leg-online"></span>Exclusivamente online</p>' : '') + '<ol class="crono">' + m.encontros.map(function (e, i) { var d = dataBR(e.data), cls = (e.data < hoje ? 'passado' : (e.data === hoje ? 'hoje' : '')) + (ehOnline(e) ? ' online' : ''); return '<li class="' + cls + '"><div class="cdata"><b>' + d.d + '</b>' + d.m + '</div><div>' + (ehOnline(e) ? SELO_ONLINE : '') + '<p class="ctema"><span class="muted">Encontro ' + (i + 1) + ' · </span>' + esc(e.tema || '') + '</p>' + (e.professor ? '<p class="cprof">Professor(a): ' + esc(e.professor) + '</p>' : '') + (e.leitura ? '<p class="cleit">' + esc(e.leitura) + '</p>' : '') + (textosDaAula(m, e.id).length ? listaArquivos(textosDaAula(m, e.id)) : '') + '</div></li>'; }).join('') + '</ol>' : '<p class="muted">O cronograma deste módulo ainda não foi publicado.</p>') + '</div>' +
        '<div class="mod-panel" data-p="textos"' + (aba === 'textos' ? '' : ' hidden') + '>' + (m.textos.length ? m.encontros.concat([{ id: null }]).map(function (e) { var ts = textosDaAula(m, e.id); return ts.length ? '<h3 class="aula-tit">' + esc(rotuloAula(m, e.id)) + (e.tema ? ' <span class="muted">· ' + esc(e.tema) + '</span>' : '') + '</h3>' + listaArquivos(ts) : ''; }).join('') : '<p class="muted">Nenhum texto publicado ainda.</p>') + '</div>' +
        '<div class="mod-panel" data-p="videos"' + (aba === 'videos' ? '' : ' hidden') + '>' + video + '</div>';
      $$('.mod-tabs [data-t]', root).forEach(function (b) { b.onclick = function () { $$('.mod-tabs [data-t]', root).forEach(function (x) { x.setAttribute('aria-selected', x === b); }); $$('.mod-panel', root).forEach(function (p) { p.hidden = p.getAttribute('data-p') !== b.getAttribute('data-t'); }); }; });
      $$('[data-texto]', root).forEach(function (b) { b.onclick = function () { API.abrirTexto(m.textos.filter(function (t) { return t.id === b.getAttribute('data-texto'); })[0]); }; });
      $$('[data-video]', root).forEach(function (b) { b.onclick = function () { var box = b.closest('li').querySelector('.vplayer'), abrir = box.hidden; $$('.vplayer', root).forEach(function (x) { x.hidden = true; x.innerHTML = ''; }); $$('[data-video]', root).forEach(function (x) { x.setAttribute('aria-expanded', 'false'); x.textContent = '▶ Assistir'; }); if (!abrir) return; box.hidden = false; b.setAttribute('aria-expanded', 'true'); b.textContent = 'Fechar'; box.innerHTML = DEMO ? '<div class="video-ph"><p><b>Vídeo do encontro</b><br>No site real, o vídeo não listado do YouTube toca aqui.</p></div>' : '<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-video') + '?rel=0" title="Vídeo do encontro" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>'; }; });
      $('[data-acao=voltar]', root).onclick = function () { location.hash = ''; };
      ligarComuns(); window.scrollTo(0, 0);
    };
    if (window.__MS) abrir(window.__MS); else API.modulos(turmaVista()).then(function (ms) { window.__MS = ms; abrir(ms); }).catch(erroGeral);
  }

  function ligarComuns() {
    var vt = $('#ver-turma', root); if (vt) vt.onchange = function () { location.href = location.pathname + '?turma=' + vt.value; };
    var s = $('[data-acao=sair]', root); if (s) s.onclick = function () { API.sair().then(function () { PERFIL = null; window.__MS = null; location.hash = ''; telaLogin(); }); };
    ligarReiniciar();
  }
  function erroGeral(e) { root.innerHTML = banner() + '<div class="aviso"><h2>Não foi possível carregar</h2><p>' + esc(e && e.message || 'Tente novamente em instantes.') + '</p><a class="btn" href="">Tentar de novo</a></div>'; }

  function rotaAluno() { if (!PERFIL) return; var h = location.hash.replace('#', ''); if (h.indexOf('modulo/') === 0) telaModulo(h.slice(7)); else painelAluno(); }

  /* ---------- interface: coordenação ---------- */
  var ADM = { aba: 'turmas', turma: null };
  function painelCoord() {
    if (PERFIL.papel !== 'coordenacao') { root.innerHTML = banner() + '<div class="aviso"><h2>Acesso restrito</h2><p>Esta página é só para a coordenação.</p><a class="btn" href="area-do-aluno.html">Ir para a área do aluno</a></div>'; return; }
    if (!ADM.turma) { var q = new URLSearchParams(location.search).get('turma'); ADM.turma = TURMAS.some(function (t) { return t.id === q; }) ? q : (PERFIL.turma_id || (TURMAS[0] && TURMAS[0].id)); }
    root.innerHTML = banner() + '<div class="area-top"><div><p class="eyebrow">Coordenação</p><h1>Painel da Formação</h1></div><div class="area-acoes"><a class="btn ghost" href="area-do-aluno.html?turma=' + ADM.turma + '">Ver como aluno · ' + esc(nomeTurma(ADM.turma)) + '</a><button class="btn ghost" data-acao="sair">Sair</button></div></div>' +
      '<nav class="mod-tabs" role="tablist">' + [['turmas', 'Turmas'], ['modulos', 'Módulos e cronograma'], ['alunos', 'Alunos']].map(function (a) { return '<button role="tab" data-adm="' + a[0] + '" aria-selected="' + (ADM.aba === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</nav><div id="adm"></div>';
    $$('[data-adm]', root).forEach(function (b) { b.onclick = function () { ADM.aba = b.getAttribute('data-adm'); painelCoord(); }; });
    ligarComuns();
    var box = $('#adm', root);
    if (ADM.aba === 'turmas') admTurmas(box); else if (ADM.aba === 'modulos') admModulos(box); else admAlunos(box);
  }
  function selTurma() { return '<label class="inline">Turma <select id="sel-turma">' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === ADM.turma ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></label>'; }
  function ligarSelTurma() { var s = $('#sel-turma', root); if (s) s.onchange = function () { ADM.turma = s.value; painelCoord(); }; }

  function admTurmas(box) {
    API.alunos().then(function (al) {
      box.innerHTML = '<p class="muted">Cada turma tem um código. Envie o código aos alunos da turma para que eles criem a conta. Se um código vazar, troque-o aqui: quem já tem conta continua com acesso.</p><div class="tcards">' + TURMAS.map(function (t) {
        var n = al.filter(function (a) { return a.turma_id === t.id; }).length;
        return '<form class="tcard" data-id="' + t.id + '"><label>Nome<input name="nome" value="' + esc(t.nome) + '" required></label><label>Código de cadastro<input name="codigo" value="' + esc(t.codigo) + '" required style="text-transform:uppercase"></label><p class="muted">' + n + ' aluno' + (n === 1 ? '' : 's') + '</p><button class="btn ghost" type="submit">Salvar</button><span class="out"></span></form>';
      }).join('') + '<form class="tcard nova"><p class="eyebrow">Nova turma</p><label>Nome<input name="nome" placeholder="Turma 2027" required></label><label>Código de cadastro<input name="codigo" placeholder="FREUD27" required style="text-transform:uppercase"></label><button class="btn" type="submit">Criar turma</button><span class="out"></span></form></div>';
      $$('.tcard', box).forEach(function (f) { f.onsubmit = function (ev) { ev.preventDefault(); var v = Object.fromEntries(new FormData(f)); var t = { id: f.getAttribute('data-id') || undefined, nome: v.nome.trim(), codigo: v.codigo.trim().toUpperCase() }; API.salvarTurma(t).then(function () { return API.turmas(); }).then(function (ts) { TURMAS = ts; painelCoord(); }).catch(function (e) { $('.out', f).textContent = e.message; }); }; });
    });
  }

  function admModulos(box) {
    API.modulos(ADM.turma).then(function (ms) {
      box.innerHTML = '<div class="adm-bar">' + selTurma() + '</div>' + ms.map(function (m) {
        return '<details class="adm-mod"' + (ADM.aberto === m.id ? ' open' : '') + ' data-id="' + m.id + '"><summary><span class="mnum">' + String(m.numero).padStart(2, '0') + '</span><span class="mtit">' + esc(m.titulo) + '<small>' + m.encontros.length + ' encontros · ' + m.textos.length + ' textos · ' + (m.playlist ? 'playlist publicada' : 'sem playlist') + '</small></span></summary><div class="adm-body">' +
          '<form class="f-mod"><label>Título<input name="titulo" value="' + esc(m.titulo) + '"></label><label>Descrição<input name="descricao" value="' + esc(m.descricao || '') + '"></label><label>Link da playlist do YouTube <span class="muted">(não listada)</span><input name="playlist" value="' + esc(m.playlist || '') + '" placeholder="https://www.youtube.com/playlist?list=…"></label><button class="btn ghost" type="submit">Salvar módulo</button></form>' +
          '<h4>Cronograma</h4><table class="tab crono-adm"><thead><tr><th>Data</th><th>Tema</th><th>Professor(a)</th><th>Formato</th><th>Leitura</th><th>Arquivos</th><th>Vídeo</th><th></th></tr></thead><tbody>' + m.encontros.map(function (e) { var n = textosDaAula(m, e.id).length; return '<tr' + (ehOnline(e) ? ' class="online"' : '') + '><td data-l="Data">' + dataBR(e.data).full + '</td><td data-l="Tema">' + esc(e.tema || '') + '</td><td data-l="Professor(a)">' + esc(e.professor || '') + '</td><td data-l="Formato">' + (ehOnline(e) ? SELO_ONLINE : '<span class="muted">Misto</span>') + '</td><td data-l="Leitura">' + esc(e.leitura || '') + '</td><td data-l="Arquivos">' + (n ? n + (n === 1 ? ' arquivo' : ' arquivos') : '<span class="muted">nenhum</span>') + '</td><td data-l="Vídeo">' + (videoId(e.video) ? '✓' : '<span class="muted">—</span>') + '</td><td class="acoes"><button class="linkish" data-edit="' + e.id + '">Editar</button> <button class="linkish del" data-enc="' + e.id + '">Remover</button></td></tr>'; }).join('') + '</tbody></table>' +
          '<form class="f-enc row"><input type="date" name="data" required><input name="tema" placeholder="Tema do encontro" required><input name="professor" placeholder="Professor(a)"><select name="modalidade" aria-label="Formato do encontro"><option value="misto">Misto (presencial e online)</option><option value="online">Exclusivamente online</option></select><input name="leitura" placeholder="Leitura (opcional)"><input name="video" placeholder="Link do vídeo no YouTube (pode incluir depois)"><button class="btn ghost" type="submit">Adicionar encontro</button></form>' +
          '<h4>Arquivos por aula</h4><ul class="adm-textos">' + m.textos.map(function (t) { return '<li><span><small class="muted">' + esc(rotuloAula(m, t.encontro_id)) + '</small> ' + esc(t.titulo) + '</span><button class="linkish del" data-tex="' + t.id + '">Remover</button></li>'; }).join('') + '</ul>' +
          '<form class="f-tex row"><select name="encontro_id" aria-label="Aula">' + m.encontros.map(function (e) { return '<option value="' + e.id + '">' + esc(rotuloAula(m, e.id)) + '</option>'; }).join('') + '<option value="">Geral do módulo</option></select><input name="titulo" placeholder="Título do arquivo" required><input type="file" name="arquivo" accept="application/pdf"><button class="btn ghost" type="submit">Adicionar arquivo</button></form>' +
          '<p class="out"></p></div></details>';
      }).join('');
      ligarSelTurma();
      $$('.adm-mod', box).forEach(function (d) {
        var id = d.getAttribute('data-id'), out = $('.out', d), recarregar = function () { ADM.aberto = id; toast('Salvo. Os alunos de ' + nomeTurma(ADM.turma) + ' já veem a alteração.'); admModulos(box); }, falha = function (e) { out.textContent = e.message || 'Erro ao salvar.'; };
        d.addEventListener('toggle', function () { if (d.open) ADM.aberto = id; });
        $('.f-mod', d).onsubmit = function (ev) { ev.preventDefault(); var v = Object.fromEntries(new FormData(ev.target)); API.salvarModulo({ id: id, titulo: v.titulo, descricao: v.descricao, playlist: v.playlist.trim() }).then(recarregar, falha); };
        var fe = $('.f-enc', d);
        $$('[data-edit]', d).forEach(function (b) { b.onclick = function () { var e = ms.filter(function (x) { return x.id === id; })[0].encontros.filter(function (x) { return x.id === b.getAttribute('data-edit'); })[0]; ['data', 'tema', 'professor', 'leitura', 'video'].forEach(function (k) { fe[k].value = e[k] || ''; }); fe.modalidade.value = ehOnline(e) ? 'online' : 'misto'; fe.setAttribute('data-eid', e.id); $('button[type=submit]', fe).textContent = 'Salvar alterações'; fe.scrollIntoView({ block: 'center', behavior: 'smooth' }); fe.tema.focus(); }; });
        fe.onsubmit = function (ev) { ev.preventDefault(); var v = Object.fromEntries(new FormData(ev.target)), v2 = v.video.trim(); if (v2 && !videoId(v2)) { out.textContent = 'O link do vídeo não parece ser do YouTube.'; return; } API.salvarEncontro({ id: fe.getAttribute('data-eid') || undefined, modulo_id: id, data: v.data, tema: v.tema, professor: v.professor.trim(), modalidade: v.modalidade, leitura: v.leitura, video: v2 }).then(recarregar, falha); };
        $('.f-tex', d).onsubmit = function (ev) { ev.preventDefault(); var f = ev.target, arq = f.arquivo.files[0]; API.salvarTexto({ modulo_id: id, encontro_id: f.encontro_id.value || null, titulo: f.titulo.value }, arq, ADM.turma).then(recarregar, falha); };
        $$('[data-enc]', d).forEach(function (b) { b.onclick = function () { confirma(b, function () { API.apagarEncontro(b.getAttribute('data-enc')).then(recarregar, falha); }); }; });
        $$('[data-tex]', d).forEach(function (b) { b.onclick = function () { confirma(b, function () { API.apagarTexto(b.getAttribute('data-tex')).then(recarregar, falha); }); }; });
      });
    }).catch(erroGeral);
  }

  function admAlunos(box) {
    API.alunos().then(function (al) {
      var lista = al.filter(function (a) { return !ADM.filtro || a.turma_id === ADM.filtro; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
      box.innerHTML = '<div class="adm-bar"><label class="inline">Mostrar <select id="filtro"><option value="">Todas as turmas</option>' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (ADM.filtro === t.id ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></label><span class="muted">' + lista.length + ' aluno' + (lista.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="tab-wrap"><table class="tab alunos"><thead><tr><th>Nome</th><th>E-mail</th><th>Turma</th><th>Acesso</th></tr></thead><tbody>' + lista.map(function (a) {
          return '<tr class="' + (a.ativo ? '' : 'inativo') + '"><td>' + esc(a.nome) + '</td><td>' + esc(a.email) + '</td><td><select data-turma="' + a.id + '">' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === a.turma_id ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></td><td><label class="switch"><input type="checkbox" data-ativo="' + a.id + '"' + (a.ativo ? ' checked' : '') + '><span>' + (a.ativo ? 'Ativo' : 'Suspenso') + '</span></label></td></tr>';
        }).join('') + '</tbody></table></div>';
      $('#filtro', box).onchange = function () { ADM.filtro = this.value; admAlunos(box); };
      $$('[data-turma]', box).forEach(function (s) { s.onchange = function () { API.salvarPerfil(s.getAttribute('data-turma'), { turma_id: s.value }).then(function () { admAlunos(box); }); }; });
      $$('[data-ativo]', box).forEach(function (c) { c.onchange = function () { API.salvarPerfil(c.getAttribute('data-ativo'), { ativo: c.checked }).then(function () { admAlunos(box); }); }; });
    }).catch(erroGeral);
  }

  /* ---------- início ---------- */
  function iniciar() {
    root.innerHTML = '<p class="carregando">Carregando…</p>';
    backend().then(function (api) {
      API = api;
      return API.sessao().then(function (p) {
        PERFIL = p;
        if (!p) { if (MODO === 'coordenacao') { root.innerHTML = banner() + '<div class="aviso"><h2>Entre primeiro</h2><p>Faça login na área do aluno com a conta da coordenação.</p><a class="btn" href="area-do-aluno.html">Entrar</a></div>'; ligarReiniciar(); } else telaLogin(); return; }
        return API.turmas().then(function (ts) { TURMAS = ts; if (MODO === 'coordenacao') painelCoord(); else rotaAluno(); });
      });
    }).catch(erroGeral);
  }
  window.addEventListener('hashchange', function () { if (MODO !== 'coordenacao') rotaAluno(); });
  iniciar();
})();
