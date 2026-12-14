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
  // data e hora de agora em Brasília (as aulas seguem esse fuso, onde quer que o aluno esteja)
  function agoraBR() {
    if (DEMO) { var rel = relogioDemo(); if (rel) return { data: rel.slice(0, 10), hora: rel.slice(11, 16) }; }
    var agora = new Date(Date.now() + DESVIO);
    try {
      var o = {}; FMT_BR = FMT_BR || new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      FMT_BR.formatToParts(agora).forEach(function (x) { o[x.type] = x.value; });
      return { data: o.year + '-' + o.month + '-' + o.day, hora: (o.hour === '24' ? '00' : o.hour) + ':' + o.minute };
    } catch (e) { // navegador sem fuso horário: Brasília é UTC-3 (sem horário de verão desde 2019)
      var i = new Date(agora.getTime() - 3 * 3600000).toISOString(); return { data: i.slice(0, 10), hora: i.slice(11, 16) };
    }
  }
  var FMT_BR = null, DESVIO = 0; // DESVIO: diferença entre o relógio do aparelho e o do servidor (ms)
  function hojeISO() { return agoraBR().data; }
  /* ---------- presença nas aulas ---------- */
  function hIni(e) { return String(e.hora_inicio || '19:00').slice(0, 5); }
  function hFim(e) { return String(e.hora_fim || '22:00').slice(0, 5); }
  function hTxt(h) { var p = h.split(':'); return +p[0] + 'h' + (p[1] !== '00' ? p[1] : ''); }
  function horario(e) { return hTxt(hIni(e)) + ' às ' + hTxt(hFim(e)); }
  function horarioPadrao(e) { return hIni(e) === '19:00' && hFim(e) === '22:00'; }
  var SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  function diaSemana(iso) { return SEMANA[new Date(iso + 'T12:00:00').getDay()]; }
  function ehFeriado(e) { return /^\s*feriado/i.test(e.tema || ''); }
  // 'feriado' | 'futura' (outro dia) | 'antes' (hoje, antes do horário) | 'aberta' | 'encerrada'
  function estadoAula(e, ag) {
    ag = ag || agoraBR();
    if (ehFeriado(e)) return 'feriado';
    if (e.data > ag.data) return 'futura';
    if (e.data < ag.data) return 'encerrada';
    return ag.hora < hIni(e) ? 'antes' : ag.hora < hFim(e) ? 'aberta' : 'encerrada';
  }
  function horaMarcada(p) { try { return new Date(p.marcada_em).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).replace(':', 'h'); } catch (e) { return ''; } }
  function pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '—'; }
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
  var KEY = 'circulo-area-demo-v7';
  var PROFS = ['Cícero Villela', 'Otávio Pacheco', 'Vinícius Lara'];
  function quartas(inicio, n) { var d = new Date(inicio + 'T12:00:00'), out = []; while (d.getDay() !== 3) d.setDate(d.getDate() + 1); for (var i = 0; i < n; i++) { out.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 7); } return out; }
  var TEMAS = {
    1: [['Apresentação do curso e do módulo', 'Freud, S. (1925). Um estudo autobiográfico.'], ['Os estudos sobre a histeria', 'Freud, S. & Breuer, J. (1895). Estudos sobre a histeria.'], ['O Projeto de 1895', 'Freud, S. (1895). Projeto para uma psicologia científica.'], ['A interpretação dos sonhos I', 'Freud, S. (1900). A interpretação dos sonhos, cap. II.'], ['A interpretação dos sonhos II', 'Freud, S. (1900). A interpretação dos sonhos, cap. VII.']],
    3: [['Recomendações aos médicos', 'Freud, S. (1912). Recomendações ao médico que pratica a psicanálise.'], ['A dinâmica da transferência', 'Freud, S. (1912). A dinâmica da transferência.'], ['O início do tratamento', 'Freud, S. (1913). O início do tratamento.'], ['Recordar, repetir e elaborar', 'Freud, S. (1914). Recordar, repetir e elaborar.']],
    5: [['Melanie Klein: posições', 'Klein, M. (1946). Notas sobre alguns mecanismos esquizoides.'], ['Winnicott: objetos transicionais', 'Winnicott, D. W. (1953). Objetos transicionais e fenômenos transicionais.'], ['Lacan: o estádio do espelho', 'Lacan, J. (1949). O estádio do espelho como formador da função do eu.']]
  };
  // casos de exemplo da clínica escola (fictícios)
  function seedClinica() {
    var casos = [
      { id: 'k1', aluno_id: 'u1', paciente: 'M. A. S.', idade: 34, inicio: '2026-09-01', encerrado: false },
      { id: 'k2', aluno_id: 'u1', paciente: 'J. P. R.', idade: 9, inicio: '2026-10-13', encerrado: false },
      { id: 'k3', aluno_id: 'u5', paciente: 'R. L.', idade: 52, inicio: '2026-08-04', encerrado: false },
      { id: 'k4', aluno_id: 'u5', paciente: 'C. F.', idade: 27, inicio: '2026-03-10', encerrado: true }
    ];
    var ex = {
      k1: [['Chega falando do trabalho e de uma promoção recusada. Associa a recusa ao medo de "ocupar o lugar do pai". Silêncio longo ao final.', 'Trabalho e rivalidade com o pai', 'Hipótese de neurose obsessiva: dúvida, adiamento, rituais de checagem que ela mesma ironiza.', 'Freud (1909). Notas sobre um caso de neurose obsessiva.'],
           ['Traz um sonho com uma casa de muitas portas trancadas. Ri ao dizer que "sempre confere tudo duas vezes".', 'Sonho das portas trancadas', 'Mantenho a hipótese obsessiva; a transferência parece marcada por uma demanda de aprovação.', 'Freud (1900). A interpretação dos sonhos, cap. VI.'],
           ['Falta sem avisar e retorna dizendo que esqueceu. Fala da mãe pela primeira vez.', 'Falta e a figura materna', 'Ato falho no lugar da fala; escutar o que a falta diz da transferência.', 'Freud (1912). A dinâmica da transferência.']],
      k2: [['Brinca de construir uma torre e derrubá-la repetidas vezes. Pede para a mãe esperar na sala.', 'Brincar e separação', 'Ainda sem hipótese estrutural; escutar a angústia de separação no brincar.', 'Winnicott (1971). O brincar e a realidade.'],
           ['Desenha a família e deixa o irmão mais novo de fora. Diz que ele "ainda não nasceu direito".', 'Chegada do irmão', 'Ciúme e rivalidade fraterna; posição na trama edípica.', 'Freud (1909). Análise de uma fobia em um menino de cinco anos.']],
      k3: [['Fala do luto pelo marido e da dificuldade de mexer nas coisas dele.', 'Luto', 'Diferenciar luto de melancolia; autorrecriminações aparecem pouco.', 'Freud (1917). Luto e melancolia.'],
           ['Conta que voltou a cantar no coral. Chora ao lembrar de uma música do casamento.', 'Retomada de laços', 'Trabalho de luto em curso; investimento em novos objetos.', 'Freud (1917). Luto e melancolia.'],
           ['Discute com a filha e se culpa. "Não sei mais ser mãe sozinha."', 'Culpa e lugar materno', 'Neurose histérica? Queixa dirigida ao outro e identificação com a filha.', 'Freud (1905). Fragmento da análise de um caso de histeria.']],
      k4: [['Sessão de encerramento combinada. Retoma o percurso desde a chegada.', 'Encerramento', 'Fobia social com melhora importante; manter a porta aberta para retorno.', 'Freud (1937). Análise terminável e interminável.']]
    };
    var sessoes = [], fim = '2026-12-10';
    casos.forEach(function (c) {
      var d = new Date(c.inicio + 'T12:00:00'), lista = ex[c.id];
      if (c.encerrado) { sessoes.push({ id: uid(), caso_id: c.id, data: '2026-06-30', sintese: lista[0][0], assunto: lista[0][1], escuta: lista[0][2], leituras: lista[0][3] }); return; }
      var datas = [];
      while (d.toISOString().slice(0, 10) <= fim) { datas.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 7); }
      // as sessões mais recentes têm texto; as mais antigas ficam só marcadas no calendário
      datas.forEach(function (iso, k) { var t = lista[k - (datas.length - lista.length)] || ['', '', '', '']; sessoes.push({ id: uid(), caso_id: c.id, data: iso, sintese: t[0], assunto: t[1], escuta: t[2], leituras: t[3] }); });
    });
    return { casos: casos, sessoes: sessoes };
  }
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
          datas.forEach(function (d, i) { var tm = temas[i] || ['Encerramento do módulo e discussão de casos', 'Retomada das leituras do módulo.'], eid = uid(); encontros.push({ id: eid, modulo_id: mid, data: d, tema: tm[0], professor: PROFS[i % 3], hora_inicio: '19:00', hora_fim: '22:00', modalidade: (i % 4 === 2 ? 'online' : 'misto'), leitura: tm[1], video: d < '2026-12-10' ? 'https://youtu.be/DEMOvideo' + String(i).padStart(2, '0') : '' }); if (temas[i]) textos.push({ id: uid(), modulo_id: mid, encontro_id: eid, titulo: tm[1], url: '#', ordem: i }); });
        } else if (n < atual[t.id]) {
          textos.push({ id: uid(), modulo_id: mid, encontro_id: null, titulo: 'Bibliografia do módulo ' + n + ' (PDF)', url: '#', ordem: 0 });
        }
      }
    });
    var perfis = [
      { id: 'u1', nome: 'Ana Beatriz Souza', email: 'ana@exemplo.com', turma_id: 't26', papel: 'aluno', ativo: true, clinica: true },
      { id: 'u2', nome: 'Bruno Carvalho', email: 'bruno@exemplo.com', turma_id: 't26', papel: 'aluno', ativo: true },
      { id: 'u3', nome: 'Carla Mendes', email: 'carla@exemplo.com', turma_id: 't25', papel: 'aluno', ativo: true },
      { id: 'u4', nome: 'Daniel Rocha', email: 'daniel@exemplo.com', turma_id: 't25', papel: 'aluno', ativo: false },
      { id: 'u5', nome: 'Elisa Prado', email: 'elisa@exemplo.com', turma_id: 't24', papel: 'aluno', ativo: true, clinica: true },
      { id: 'c1', nome: 'Coordenação (demonstração)', email: 'coordenacao@exemplo.com', turma_id: 't26', papel: 'coordenacao', ativo: true }
    ];
    var cl = seedClinica();
    // presenças de exemplo nas aulas que já aconteceram (algumas faltas; uma lançada pela coordenação)
    var presencas = [], turmaDoMod = {};
    modulos.forEach(function (m) { turmaDoMod[m.id] = m.turma_id; });
    encontros.forEach(function (e, k) {
      if (e.data >= '2026-12-14') return;
      perfis.forEach(function (p, j) {
        if (p.papel !== 'aluno' || p.turma_id !== turmaDoMod[e.modulo_id] || (k + j) % 5 === 0) return;
        var manual = (k + j) % 7 === 0;
        presencas.push({ id: uid(), encontro_id: e.id, aluno_id: p.id, marcada_em: e.data + 'T' + (manual ? '23:10' : '19:' + String(10 + (k * 7 + j * 3) % 40)) + ':00-03:00', registrada_por: manual ? 'c1' : p.id });
      });
    });
    return { turmas: turmas, modulos: modulos, encontros: encontros, textos: textos, perfis: perfis, casos: cl.casos, sessoes: cl.sessoes, presencas: presencas, sessao: null, relogio: null };
  }
  // guarda no localStorage; se o navegador bloquear (ex.: prévia), usa window.name, que sobrevive à troca de página
  function lerBruto() { try { var v = localStorage.getItem(KEY); if (v) return v; } catch (e) {} try { var n = JSON.parse(window.name || '{}'); return n[KEY] || null; } catch (e) { return null; } }
  function load() { try { var d = JSON.parse(lerBruto()); if (d && d.turmas) return d; } catch (e) {} var s = seed(); save(s); return s; }
  function save(d) { var j = JSON.stringify(d); try { localStorage.setItem(KEY, j); } catch (e) {} try { var n = {}; try { n = JSON.parse(window.name || '{}') || {}; } catch (e) {} n[KEY] = j; window.name = JSON.stringify(n); } catch (e) {} }

  function relogioDemo() { try { var d = JSON.parse(lerBruto()); return d && d.relogio; } catch (e) { return null; } }
  function erroPresenca(msg) { var e = new Error(msg); e.presenca = true; return e; }
  function comSessoes(c, d) { return Object.assign({}, c, { sessoes: d.sessoes.filter(function (s) { return s.caso_id === c.id; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; }) }); }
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
    casos: function (alunoId) { var d = load(); return Promise.resolve(d.casos.filter(function (c) { return c.aluno_id === alunoId; }).map(function (c) { return comSessoes(c, d); })); },
    salvarCaso: function (c) { var d = load(); if (c.id) d.casos.forEach(function (x) { if (x.id === c.id) Object.assign(x, c); }); else { c.id = uid(); c.aluno_id = d.sessao; c.encerrado = !!c.encerrado; d.casos.push(c); } save(d); return Promise.resolve(c); },
    apagarCaso: function (id) { var d = load(); d.casos = d.casos.filter(function (x) { return x.id !== id; }); d.sessoes = d.sessoes.filter(function (x) { return x.caso_id !== id; }); save(d); return Promise.resolve(); },
    salvarSessao: function (s) { var d = load(); if (s.id) d.sessoes.forEach(function (x) { if (x.id === s.id) Object.assign(x, s); }); else { s.id = uid(); d.sessoes.push(s); } save(d); return Promise.resolve(s); },
    apagarSessao: function (id) { var d = load(); d.sessoes = d.sessoes.filter(function (x) { return x.id !== id; }); save(d); return Promise.resolve(); },
    todosOsCasos: function () { var d = load(); return Promise.resolve(d.casos.map(function (c) { return comSessoes(c, d); })); },
    minhasPresencas: function (alunoId) { return Promise.resolve(load().presencas.filter(function (p) { return p.aluno_id === alunoId; })); },
    // na demonstração, as mesmas regras que o Supabase aplica no servidor
    marcarPresenca: function (eid) {
      var d = load(), me = d.perfis.filter(function (p) { return p.id === d.sessao; })[0], e = d.encontros.filter(function (x) { return x.id === eid; })[0];
      var m = e && d.modulos.filter(function (x) { return x.id === e.modulo_id; })[0];
      if (!me || !me.ativo || !m || m.turma_id !== me.turma_id || estadoAula(e) !== 'aberta') return Promise.reject(erroPresenca('A marcação de presença só fica aberta no dia da aula, durante o horário dela.'));
      if (d.presencas.some(function (p) { return p.encontro_id === eid && p.aluno_id === me.id; })) return Promise.reject(erroPresenca('Sua presença nesta aula já estava registrada.'));
      var p = { id: uid(), encontro_id: eid, aluno_id: me.id, marcada_em: new Date().toISOString(), registrada_por: me.id };
      if (d.relogio) p.marcada_em = d.relogio + ':00-03:00';
      d.presencas.push(p); save(d); return Promise.resolve(p);
    },
    presencasDe: function (ids) { return Promise.resolve(load().presencas.filter(function (p) { return ids.indexOf(p.encontro_id) >= 0; })); },
    lancarPresenca: function (eid, alunoId) { var d = load(); if (!d.presencas.some(function (p) { return p.encontro_id === eid && p.aluno_id === alunoId; })) d.presencas.push({ id: uid(), encontro_id: eid, aluno_id: alunoId, marcada_em: new Date().toISOString(), registrada_por: d.sessao }); save(d); return Promise.resolve(); },
    apagarPresenca: function (eid, alunoId) { var d = load(); d.presencas = d.presencas.filter(function (p) { return !(p.encontro_id === eid && p.aluno_id === alunoId); }); save(d); return Promise.resolve(); },
    simularRelogio: function (v) { var d = load(); d.relogio = v || null; save(d); },
    reiniciar: function () { try { localStorage.removeItem(KEY); } catch (e) {} window.name = ''; }
  };

  /* ---------- Supabase (site real) ---------- */
  function Supa() {
    var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    function ok(r) { if (r.error) throw r.error; return r.data; }
    function ordenaSessoes(cs) { cs.forEach(function (c) { c.sessoes.sort(function (a, b) { return a.data < b.data ? -1 : 1; }); }); return cs; }
    function perfil(user) { return sb.from('perfis').select('*').eq('id', user.id).single().then(ok); }
    return {
      demo: false,
      // acerta o relógio da tela pelo do servidor (celular com hora errada não esconde nem mostra o botão por engano)
      acertarRelogio: function () { var t0 = Date.now(); return sb.rpc('hora_servidor').then(function (r) { if (!r.error && r.data) { var t1 = Date.now(), srv = new Date(r.data).getTime(); if (!isNaN(srv)) DESVIO = srv - (t0 + t1) / 2; } }, function () {}); },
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
      salvarEncontro: function (e) { var c = { modulo_id: e.modulo_id, data: e.data, tema: e.tema, professor: e.professor || null, modalidade: e.modalidade === 'online' ? 'online' : 'misto', hora_inicio: e.hora_inicio || '19:00', hora_fim: e.hora_fim || '22:00', leitura: e.leitura, video: e.video || null }; return (e.id ? sb.from('encontros').update(c).eq('id', e.id) : sb.from('encontros').insert(c)).then(ok); },
      apagarEncontro: function (id) { return sb.from('encontros').delete().eq('id', id).then(ok); },
      salvarTexto: function (t, arquivo, turmaId) {
        var ins = function (path) { return sb.from('textos').insert({ modulo_id: t.modulo_id, encontro_id: t.encontro_id || null, titulo: t.titulo, arquivo: path || null, url: path ? null : (t.url || null) }).then(ok); };
        if (!arquivo) return ins(null);
        var path = turmaId + '/' + t.modulo_id + '/' + Date.now() + '-' + arquivo.name.normalize('NFD').replace(/[^\w.-]+/g, '_');
        return sb.storage.from('textos').upload(path, arquivo, { contentType: arquivo.type || 'application/pdf' }).then(ok).then(function () { return ins(path); });
      },
      casos: function (alunoId) { return sb.from('casos').select('*, sessoes(*)').eq('aluno_id', alunoId).order('criado_em').then(ok).then(ordenaSessoes); },
      salvarCaso: function (c) { var f = { paciente: c.paciente, idade: c.idade === '' || c.idade == null ? null : +c.idade, inicio: c.inicio || null, encerrado: !!c.encerrado }; return (c.id ? sb.from('casos').update(f).eq('id', c.id) : sb.from('casos').insert(f)).select().single().then(ok); },
      apagarCaso: function (id) { return sb.from('casos').delete().eq('id', id).then(ok); },
      salvarSessao: function (s) { var f = { caso_id: s.caso_id, data: s.data, sintese: s.sintese || null, assunto: s.assunto || null, escuta: s.escuta || null, leituras: s.leituras || null }; return (s.id ? sb.from('sessoes').update(f).eq('id', s.id) : sb.from('sessoes').insert(f)).select().single().then(ok); },
      apagarSessao: function (id) { return sb.from('sessoes').delete().eq('id', id).then(ok); },
      todosOsCasos: function () { return sb.from('casos').select('*, sessoes(*)').order('criado_em').then(ok).then(ordenaSessoes); },
      minhasPresencas: function (alunoId) { return sb.from('presencas').select('encontro_id, aluno_id, marcada_em, registrada_por').eq('aluno_id', alunoId).then(ok); },
      // o servidor (RLS) só aceita a presença do próprio aluno, na aula da turma dele, no dia e no horário da aula
      marcarPresenca: function (eid) {
        return sb.from('presencas').insert({ encontro_id: eid }).select('encontro_id, aluno_id, marcada_em, registrada_por').single().then(function (r) {
          if (r.error) throw erroPresenca(r.error.code === '23505' ? 'Sua presença nesta aula já estava registrada.' : r.error.code === '42501' ? 'A marcação de presença só fica aberta no dia da aula, durante o horário dela.' : (r.error.message || 'Não foi possível registrar a presença.'));
          return r.data;
        });
      },
      presencasDe: function (ids) { return ids.length ? sb.from('presencas').select('encontro_id, aluno_id, marcada_em, registrada_por').in('encontro_id', ids).then(ok) : Promise.resolve([]); },
      lancarPresenca: function (eid, alunoId) { return sb.from('presencas').insert({ encontro_id: eid, aluno_id: alunoId }).then(function (r) { if (r.error && r.error.code !== '23505') throw r.error; }); },
      apagarPresenca: function (eid, alunoId) { return sb.from('presencas').delete().eq('encontro_id', eid).eq('aluno_id', alunoId).then(ok); },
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

  function banner() {
    if (!DEMO) return '';
    var rel = relogioDemo(), relogio = rel ? '<span class="demo-relogio">Relógio simulado: ' + diaSemana(rel.slice(0, 10)) + ', ' + dataBR(rel.slice(0, 10)).full + ', ' + hTxt(rel.slice(11, 16)) + '. <button type="button" class="linkish" data-relogio="">Voltar ao horário real</button></span>'
      : '<button type="button" class="linkish" data-relogio="2026-12-16T20:00">Simular quarta, 16/12, 20h (aula aberta para marcar presença)</button>';
    return '<div class="demo-banner"><b>Modo demonstração.</b> Dados de exemplo, salvos só neste navegador. <button type="button" class="linkish" data-acao="reiniciar">Recomeçar a demonstração</button>' + relogio + '</div>';
  }
  function msg(el, texto, tipo) { el.innerHTML = texto ? '<p class="form-msg ' + (tipo || 'erro') + '">' + esc(texto) + '</p>' : ''; }

  function telaLogin(aba) {
    aba = aba || 'entrar';
    var demoAtalhos = DEMO ? '<div class="demo-atalhos"><p>Atalhos da demonstração:</p><button type="button" class="btn ghost" data-demo="u1">Entrar como aluna da clínica escola (Turma 2026)</button><button type="button" class="btn ghost" data-demo="u3">Entrar como aluna (Turma 2025)</button><button type="button" class="btn ghost" data-demo="c1">Entrar como coordenação</button><p class="dica">Para testar o cadastro, use um dos códigos: <code>FREUD24</code>, <code>FREUD25</code> ou <code>FREUD26</code>.</p></div>' : '';
    root.innerHTML = banner() + '<div class="auth"><div class="auth-intro"><p class="eyebrow">Área do aluno</p><h1>Formação em Psicanálise</h1><p>Espaço reservado aos alunos da Formação. Aqui você encontra o cronograma, os textos e os vídeos de cada módulo da sua turma.</p><p class="muted">No primeiro acesso, crie sua conta com o código da turma que a coordenação enviou a você.</p></div>' +
      '<div class="auth-card"><div class="tabs" role="tablist"><button role="tab" data-aba="entrar" aria-selected="' + (aba === 'entrar') + '">Entrar</button><button role="tab" data-aba="cadastrar" aria-selected="' + (aba === 'cadastrar') + '">Criar conta</button></div>' +
      (aba === 'entrar'
        ? '<form id="f-entrar" novalidate><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha<input type="password" name="senha" autocomplete="current-password" required></label><div class="out"></div><button class="btn" type="submit">Entrar</button><button type="button" class="linkish" data-acao="esqueci">Esqueci minha senha</button></form>'
        : aba === 'cadastrar'
        ? '<form id="f-cadastrar" novalidate><label>Nome completo<input name="nome" autocomplete="name" required></label><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha <span class="muted">(mínimo de 6 caracteres)</span><input type="password" name="senha" autocomplete="new-password" minlength="6" required></label><label>Código da turma<input name="codigo" autocomplete="off" required style="text-transform:uppercase"></label><div class="out"></div><button class="btn" type="submit">Criar conta</button></form>'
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

  function ligarReiniciar() {
    var r = $('[data-acao=reiniciar]', root); if (r) r.onclick = function () { Demo.reiniciar(); location.reload(); };
    $$('[data-relogio]', root).forEach(function (b) { b.onclick = function () { Demo.simularRelogio(b.getAttribute('data-relogio')); if (!PERFIL) telaLogin(); else if (MODO === 'coordenacao') painelCoord(); else rotaAluno(); }; });
  }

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
    return banner() + '<div class="area-top"><div><p class="eyebrow">Área do aluno · ' + esc(nomeTurma(turmaVista())) + '</p><h1>' + esc(sub || ('Olá, ' + PERFIL.nome.split(' ')[0])) + '</h1></div><div class="area-acoes">' + (PERFIL.clinica && MODO !== 'coordenacao' ? '<a class="btn ghost btn-clinica" href="#clinica">' + ICO_CLINICA + 'Clínica escola</a>' : '') + seletorCoord() + (PERFIL.papel === 'coordenacao' ? '<a class="btn ghost" href="coordenacao.html?turma=' + turmaVista() + '">Painel da coordenação</a>' : '') + '<button class="btn ghost" data-acao="sair">Sair</button></div></div>';
  }
  function textosDaAula(m, eid) { return m.textos.filter(function (t) { return (t.encontro_id || null) === (eid || null); }); }
  function rotuloAula(m, eid) { if (!eid) return 'Geral do módulo'; var i = -1; m.encontros.forEach(function (e, k) { if (e.id === eid) i = k; }); return i < 0 ? 'Geral do módulo' : 'Aula ' + (i + 1) + ' · ' + dataBR(m.encontros[i].data).full; }
  function listaArquivos(ts) { return '<ul class="textos">' + ts.map(function (t) { return '<li><button data-texto="' + t.id + '"><span class="ico" aria-hidden="true">PDF</span><span>' + esc(t.titulo) + '</span><span class="marrow" aria-hidden="true">↗</span></button></li>'; }).join('') + '</ul>'; }
  function nomeTurma(id) { var t = TURMAS.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : ''; }

  /* presença: aluno */
  function carregaPres() {
    if (PERFIL.papel !== 'aluno' || !API.minhasPresencas) return Promise.resolve(null);
    return API.minhasPresencas(PERFIL.id).then(function (ps) { var m = {}; ps.forEach(function (p) { m[p.encontro_id] = p; }); return m; }).catch(function () { return null; });
  }
  function porCoord(p) { return p.registrada_por && p.registrada_por !== p.aluno_id; }
  function presencaProx(e) {
    var P = window.__PRES; if (!P) return '';
    var st = estadoAula(e), p = P[e.id];
    if (st === 'feriado') return '';
    if (p) return '<p class="pres-ok">✓ Presença registrada' + (horaMarcada(p) && !porCoord(p) ? ' às ' + horaMarcada(p) : '') + '</p>';
    if (st === 'aberta') return '<div class="pres-box"><button class="btn pres-btn" data-presenca="' + e.id + '">✓ Marcar minha presença</button><p class="muted">Aula em andamento. A marcação fica aberta até ' + hTxt(hFim(e)) + '.</p></div>';
    if (st === 'antes') return '<p class="pres-info">A marcação de presença abre hoje às ' + hTxt(hIni(e)) + '.</p>';
    if (st === 'encerrada') return '<p class="pres-info">A marcação de presença desta aula foi encerrada às ' + hTxt(hFim(e)) + '. Se você esteve na aula, fale com a coordenação.</p>';
    return '<p class="pres-info">A presença é marcada aqui, no dia da aula, das ' + horario(e) + '.</p>';
  }
  function presencaCrono(e) {
    var P = window.__PRES; if (!P) return '';
    var st = estadoAula(e), p = P[e.id];
    if (st === 'feriado' || st === 'futura') return '';
    if (p) return '<p class="pres-tag ok">✓ Presente' + (porCoord(p) ? ' <span>· lançada pela coordenação</span>' : '') + '</p>';
    if (st === 'aberta') return '<p class="pres-acao"><button class="btn pres-btn" data-presenca="' + e.id + '">✓ Marcar minha presença</button><span class="muted">até ' + hTxt(hFim(e)) + '</span></p>';
    if (st === 'antes') return '<p class="pres-tag">Marcação de presença abre às ' + hTxt(hIni(e)) + '</p>';
    return '<p class="pres-tag falta">Presença não registrada</p>';
  }
  function frequencia(m) {
    var P = window.__PRES; if (!P) return '';
    var ag = agoraBR(), dadas = m.encontros.filter(function (e) { var st = estadoAula(e, ag); return st === 'encerrada' || ((st === 'aberta' || st === 'antes') && P[e.id]); });
    if (!dadas.length) return '';
    var n = dadas.filter(function (e) { return P[e.id]; }).length;
    return '<p class="freq"><span>Sua frequência neste módulo</span><b>' + n + ' de ' + dadas.length + (dadas.length === 1 ? ' aula' : ' aulas') + '</b><span class="freq-pct">' + pct(n, dadas.length) + '</span></p>';
  }
  function ligarPresenca() {
    $$('[data-presenca]', root).forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-presenca'); b.disabled = true; b.textContent = 'Registrando…';
        API.marcarPresenca(id).then(function (p) { window.__PRES[id] = p; toast('Presença registrada. Bom encontro!'); rotaAluno(); })
          .catch(function (e) { toast(e.message || 'Não foi possível registrar a presença.'); carregaPres().then(function (m) { window.__PRES = m; rotaAluno(); }); });
      };
    });
  }
  // a tela se atualiza sozinha quando a marcação abre ou fecha (ex.: aluno com a página aberta às 18h59)
  var SIG = '';
  function assinaturaHoje() { var ag = agoraBR(); return (window.__MS || []).map(function (m) { return m.encontros.filter(function (e) { return e.data === ag.data; }).map(function (e) { return e.id + estadoAula(e, ag); }).join(','); }).join('|') + ag.data; }
  setInterval(function () {
    if (MODO === 'coordenacao' || !PERFIL || !window.__MS || window.__PRES == null) return;
    var h = location.hash.replace('#', ''); if (h && h.indexOf('modulo/') !== 0) return;
    var a = assinaturaHoje(); if (a !== SIG) { SIG = a; rotaAluno(); }
  }, 20000);

  function painelAluno(turmaId) {
    turmaId = turmaId || turmaVista(); TELA_MOD = null;
    root.innerHTML = '<p class="carregando">Carregando…</p>';
    Promise.all([API.modulos(turmaId), carregaPres()]).then(function (r) {
      var ms = r[0]; window.__PRES = r[1];
      var hoje = hojeISO(), prox = [], atual = null;
      ms.forEach(function (m) { m.sit = situacao(m, hoje); if (m.sit === 'andamento' && !atual) atual = m; m.encontros.forEach(function (e) { if (e.data >= hoje) prox.push({ e: e, m: m }); }); });
      prox.sort(function (a, b) { return a.e.data < b.e.data ? -1 : 1; });
      var p = prox[0];
      root.innerHTML = cabecalho() +
        '<div class="area-grid"><section class="proximo">' + (p
          ? '<p class="eyebrow">Próximo encontro</p><div class="prox-data"><span class="dia">' + dataBR(p.e.data).d + '</span><span class="mes">' + dataBR(p.e.data).m + '</span></div><h2>' + esc(p.e.tema || 'Encontro') + '</h2>' + (p.e.professor ? '<p class="prof">com ' + esc(p.e.professor) + '</p>' : '') + (ehOnline(p.e) ? '<p>' + SELO_ONLINE + '</p>' : '') + '<p class="muted">Módulo ' + p.m.numero + ' · ' + diaSemana(p.e.data) + ', ' + horario(p.e) + (ehOnline(p.e) ? ' · só online' : ' · presencial e online') + '</p>' + presencaProx(p.e) + (p.e.leitura ? '<p class="leitura"><span>Leitura</span>' + esc(p.e.leitura) + '</p>' : '') + '<button class="btn" data-mod="' + p.m.id + '">Abrir o módulo ' + p.m.numero + ' →</button>'
          : '<p class="eyebrow">Próximo encontro</p><h2>Sem encontros agendados</h2><p class="muted">O cronograma aparecerá aqui assim que a coordenação publicar.</p>') +
        '</section><section><p class="eyebrow">' + (PERFIL.papel === 'coordenacao' ? 'Módulos da ' + esc(nomeTurma(turmaVista())) : 'Módulos da sua turma') + '</p><ol class="mods">' + ms.map(function (m) {
          return '<li class="mod ' + m.sit + '"><button data-mod="' + m.id + '"' + (m.sit === 'embreve' && !m.encontros.length && !m.textos.length ? ' disabled' : '') + '><span class="mnum">' + String(m.numero).padStart(2, '0') + '</span><span class="mtit">' + esc(m.titulo) + '<small>' + ROTULO[m.sit] + (m.encontros.length ? ' · ' + m.encontros.length + (m.encontros.length === 1 ? ' encontro' : ' encontros') : '') + (m.textos.length ? ' · ' + m.textos.length + (m.textos.length === 1 ? ' texto' : ' textos') : '') + (m.playlist ? ' · vídeos' : '') + '</small></span><span class="marrow" aria-hidden="true">→</span></button></li>';
        }).join('') + '</ol>' + (PERFIL.clinica ? '<a class="clinica-card" href="#clinica"><span class="clinica-ico">' + ICO_CLINICA + '</span><span><b>Clínica escola</b><small>Prontuários dos seus casos em atendimento</small></span><span class="marrow" aria-hidden="true">→</span></a>' : '') + '</section></div>';
      $$('[data-mod]', root).forEach(function (b) { b.onclick = function () { location.hash = 'modulo/' + b.getAttribute('data-mod'); }; });
      window.__MS = ms; SIG = assinaturaHoje(); ligarComuns(); ligarPresenca();
    }).catch(erroGeral);
  }

  var TELA_MOD = null;
  function telaModulo(id) {
    var abrir = function (ms) {
      var m = ms.filter(function (x) { return x.id === id; })[0]; if (!m) { location.hash = ''; return; }
      var hoje = hojeISO(), pid = playlistId(m.playlist), nVid = m.encontros.filter(function (e) { return videoId(e.video); }).length, aba = m.encontros.length ? 'crono' : (pid || nVid) ? 'videos' : m.textos.length ? 'textos' : 'crono';
      var video = (m.encontros.length ? '<ol class="vlista">' + m.encontros.map(function (e, i) { var vid = videoId(e.video), d = dataBR(e.data); return '<li' + (vid ? '' : ' class="sem"') + '><div class="vlin"><div class="cdata"><b>' + d.d + '</b>' + d.m + '</div><div class="vtxt"><p class="ctema"><span class="muted">Encontro ' + (i + 1) + ' · </span>' + esc(e.tema || '') + '</p>' + (e.professor ? '<p class="cprof">' + esc(e.professor) + '</p>' : '') + '</div>' + (vid ? '<button class="btn ghost vbtn" data-video="' + vid + '" aria-expanded="false">▶ Assistir</button>' : '<span class="muted vsem">' + (e.data > hojeISO() ? 'Em breve' : 'Vídeo não publicado') + '</span>') + '</div><div class="vplayer" hidden></div></li>'; }).join('') + '</ol>' : '<p class="muted">Os encontros deste módulo ainda não foram publicados.</p>') +
        (pid ? '<p class="vplaylist"><a href="https://www.youtube.com/playlist?list=' + encodeURIComponent(pid) + '" target="_blank" rel="noopener">Abrir a playlist completa no YouTube ↗</a></p>' : '');
      root.innerHTML = cabecalho('Módulo ' + m.numero) +
        '<p><button class="linkish voltar" data-acao="voltar">← Todos os módulos</button></p><h2 class="mod-titulo">' + esc(m.titulo) + '</h2>' + (m.descricao ? '<p class="muted">' + esc(m.descricao) + '</p>' : '') +
        '<nav class="mod-tabs" role="tablist"><button role="tab" aria-selected="' + (aba === 'crono') + '" data-t="crono">Cronograma</button><button role="tab" aria-selected="' + (aba === 'textos') + '" data-t="textos">Textos <span class="n">' + m.textos.length + '</span></button><button role="tab" aria-selected="' + (aba === 'videos') + '" data-t="videos">Vídeos' + (nVid ? ' <span class="n">' + nVid + '</span>' : '') + '</button></nav>' +
        '<div class="mod-panel" data-p="crono"' + (aba === 'crono' ? '' : ' hidden') + '>' + frequencia(m) + (m.encontros.length ? (m.encontros.some(ehOnline) ? '<p class="crono-legenda"><span class="leg leg-misto"></span>Presencial e online <span class="leg leg-online"></span>Exclusivamente online</p>' : '') + '<ol class="crono">' + m.encontros.map(function (e, i) { var d = dataBR(e.data), cls = (e.data < hoje ? 'passado' : (e.data === hoje ? 'hoje' : '')) + (ehOnline(e) ? ' online' : ''); return '<li class="' + cls + '"><div class="cdata"><b>' + d.d + '</b>' + d.m + '</div><div>' + (ehOnline(e) ? SELO_ONLINE : '') + '<p class="ctema"><span class="muted">Encontro ' + (i + 1) + ' · </span>' + esc(e.tema || '') + '</p>' + (e.professor ? '<p class="cprof">Professor(a): ' + esc(e.professor) + '</p>' : '') + (horarioPadrao(e) || ehFeriado(e) ? '' : '<p class="cprof">Horário: ' + horario(e) + '</p>') + (e.leitura ? '<p class="cleit">' + esc(e.leitura) + '</p>' : '') + (textosDaAula(m, e.id).length ? listaArquivos(textosDaAula(m, e.id)) : '') + presencaCrono(e) + '</div></li>'; }).join('') + '</ol>' : '<p class="muted">O cronograma deste módulo ainda não foi publicado.</p>') + '</div>' +
        '<div class="mod-panel" data-p="textos"' + (aba === 'textos' ? '' : ' hidden') + '>' + (m.textos.length ? m.encontros.concat([{ id: null }]).map(function (e) { var ts = textosDaAula(m, e.id); return ts.length ? '<h3 class="aula-tit">' + esc(rotuloAula(m, e.id)) + (e.tema ? ' <span class="muted">· ' + esc(e.tema) + '</span>' : '') + '</h3>' + listaArquivos(ts) : ''; }).join('') : '<p class="muted">Nenhum texto publicado ainda.</p>') + '</div>' +
        '<div class="mod-panel" data-p="videos"' + (aba === 'videos' ? '' : ' hidden') + '>' + video + '</div>';
      $$('.mod-tabs [data-t]', root).forEach(function (b) { b.onclick = function () { $$('.mod-tabs [data-t]', root).forEach(function (x) { x.setAttribute('aria-selected', x === b); }); $$('.mod-panel', root).forEach(function (p) { p.hidden = p.getAttribute('data-p') !== b.getAttribute('data-t'); }); }; });
      $$('[data-texto]', root).forEach(function (b) { b.onclick = function () { API.abrirTexto(m.textos.filter(function (t) { return t.id === b.getAttribute('data-texto'); })[0]); }; });
      $$('[data-video]', root).forEach(function (b) { b.onclick = function () { var box = b.closest('li').querySelector('.vplayer'), abrir = box.hidden; $$('.vplayer', root).forEach(function (x) { x.hidden = true; x.innerHTML = ''; }); $$('[data-video]', root).forEach(function (x) { x.setAttribute('aria-expanded', 'false'); x.textContent = '▶ Assistir'; }); if (!abrir) return; box.hidden = false; b.setAttribute('aria-expanded', 'true'); b.textContent = 'Fechar'; box.innerHTML = DEMO ? '<div class="video-ph"><p><b>Vídeo do encontro</b><br>No site real, o vídeo não listado do YouTube toca aqui.</p></div>' : '<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-video') + '?rel=0" title="Vídeo do encontro" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>'; }; });
      $('[data-acao=voltar]', root).onclick = function () { location.hash = ''; };
      SIG = assinaturaHoje(); ligarComuns(); ligarPresenca();
      if (TELA_MOD !== id) { TELA_MOD = id; window.scrollTo(0, 0); }
    };
    if (window.__MS && window.__PRES !== undefined) abrir(window.__MS);
    else Promise.all([window.__MS ? window.__MS : API.modulos(turmaVista()), carregaPres()]).then(function (r) { window.__MS = r[0]; window.__PRES = r[1]; abrir(r[0]); }).catch(erroGeral);
  }

  function ligarComuns() {
    var vt = $('#ver-turma', root); if (vt) vt.onchange = function () { location.href = location.pathname + '?turma=' + vt.value; };
    var s = $('[data-acao=sair]', root); if (s) s.onclick = function () { API.sair().then(function () { PERFIL = null; window.__MS = null; window.__PRES = undefined; location.hash = ''; telaLogin(); }); };
    ligarReiniciar();
  }
  function erroGeral(e) { root.innerHTML = banner() + '<div class="aviso"><h2>Não foi possível carregar</h2><p>' + esc(e && e.message || 'Tente novamente em instantes.') + '</p><a class="btn" href="">Tentar de novo</a></div>'; }

  function rotaAluno() { if (!PERFIL) return; var h = location.hash.replace('#', ''); if (h.indexOf('modulo/') === 0) telaModulo(h.slice(7)); else if (h === 'clinica') telaClinica(); else if (h.indexOf('clinica/') === 0) telaCaso(h.slice(8)); else painelAluno(); }

  /* ---------- clínica escola: aluno ---------- */
  var ICO_CLINICA = '<svg class="ico-clinica" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V9.5a2.5 2.5 0 0 1 5 0V13h11a2 2 0 0 1 2 2v3"/><path d="M3 18h18"/><path d="M4.5 18v2M19.5 18v2"/><path d="M8 13c0-1.7 1.3-3 3-3h4"/></svg>';
  var MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var CAMPOS_SESSAO = [['sintese', 'Síntese da sessão', 5, 'O que aconteceu na sessão, falas marcantes, atos, sonhos…'], ['assunto', 'Assunto central', 2, 'O tema que organizou a sessão'], ['escuta', 'Como tenho escutado o caso (nosografia psicanalítica)', 4, 'Hipóteses diagnósticas (neurose histérica, obsessiva, fobia, psicose, perversão…), transferência, posição do sujeito'], ['leituras', 'Leituras', 2, 'Textos que têm ajudado a pensar o caso']];
  var CL = { caso: null, mes: null, data: null };
  function idadeTxt(n) { return n === null || n === undefined || n === '' ? 'idade não informada' : n + (+n === 1 ? ' ano' : ' anos'); }
  function nSessoes(n) { return n + (n === 1 ? ' sessão' : ' sessões'); }
  function avisoSigilo() { return '<p class="sigilo"><b>Prontuário confidencial.</b> Só você e a coordenação têm acesso a estes registros. Para proteger o paciente, prefira identificá-lo pelas iniciais.</p>'; }

  function telaClinica() {
    if (!PERFIL.clinica) { root.innerHTML = cabecalho('Clínica escola') + '<div class="aviso"><p>Você ainda não está cadastrado(a) na clínica escola. Fale com a coordenação.</p><a class="btn ghost" href="#">← Voltar</a></div>'; ligarComuns(); return; }
    root.innerHTML = '<p class="carregando">Carregando…</p>';
    API.casos(PERFIL.id).then(function (cs) {
      var ativos = cs.filter(function (c) { return !c.encerrado; }), enc = cs.filter(function (c) { return c.encerrado; });
      var card = function (c) { var u = c.sessoes[c.sessoes.length - 1]; return '<li><a class="caso-card' + (c.encerrado ? ' enc' : '') + '" href="#clinica/' + c.id + '"><span class="caso-nome">' + esc(c.paciente) + '</span><span class="muted">' + esc(idadeTxt(c.idade)) + (c.inicio ? ' · desde ' + dataBR(c.inicio).full : '') + '</span><span class="caso-meta">' + nSessoes(c.sessoes.length) + (u ? ' · última em ' + dataBR(u.data).full : '') + '</span><span class="marrow" aria-hidden="true">→</span></a></li>'; };
      root.innerHTML = cabecalho('Clínica escola') + '<p><a class="linkish voltar" href="#">← Área do aluno</a></p>' + avisoSigilo() +
        '<div class="cl-grid"><section><p class="eyebrow">Casos em atendimento</p>' + (ativos.length ? '<ul class="casos">' + ativos.map(card).join('') + '</ul>' : '<p class="muted">Nenhum caso em atendimento. Cadastre o primeiro ao lado.</p>') +
        (enc.length ? '<details class="casos-enc"><summary>Casos encerrados (' + enc.length + ')</summary><ul class="casos">' + enc.map(card).join('') + '</ul></details>' : '') + '</section>' +
        '<section><form class="novo-caso" id="f-caso"><p class="eyebrow">Novo caso</p><label><span>Paciente <span class="muted">(nome ou iniciais)</span></span><input name="paciente" required maxlength="120"></label><div class="duas"><label>Idade<input name="idade" type="number" min="0" max="120" inputmode="numeric"></label><label>Início do atendimento<input name="inicio" type="date" value="' + hojeISO() + '"></label></div><div class="out"></div><button class="btn" type="submit">Cadastrar caso</button></form></section></div>';
      var f = $('#f-caso', root);
      f.onsubmit = function (ev) { ev.preventDefault(); if (!f.paciente.value.trim()) { msg($('.out', f), 'Informe o paciente.'); return; } API.salvarCaso({ paciente: f.paciente.value.trim(), idade: f.idade.value, inicio: f.inicio.value }).then(function (c) { location.hash = 'clinica/' + c.id; }).catch(function (e) { msg($('.out', f), e.message || 'Não foi possível salvar.'); }); };
      ligarComuns(); window.scrollTo(0, 0);
    }).catch(erroGeral);
  }

  function calendario(mes, marcadas, sel, hoje) {
    var y = +mes.slice(0, 4), m = +mes.slice(5, 7), ini = new Date(y, m - 1, 1).getDay(), dias = new Date(y, m, 0).getDate(), h = '';
    for (var i = 0; i < ini; i++) h += '<span></span>';
    for (var d = 1; d <= dias; d++) {
      var iso = mes + '-' + String(d).padStart(2, '0'), cls = (marcadas[iso] ? ' tem' : '') + (iso === sel ? ' sel' : '') + (iso === hoje ? ' hoje' : '');
      h += '<button type="button" class="dia' + cls + '" data-dia="' + iso + '"' + (iso > hoje ? ' disabled' : '') + ' aria-label="' + d + ' de ' + MESES_LONGOS[m - 1] + (marcadas[iso] ? ', sessão registrada' : '') + '"' + (iso === sel ? ' aria-pressed="true"' : '') + '>' + d + '</button>';
    }
    return '<div class="cal"><div class="cal-top"><button type="button" class="cal-nav" data-mes="-1" aria-label="Mês anterior">‹</button><b>' + MESES_LONGOS[m - 1].charAt(0).toUpperCase() + MESES_LONGOS[m - 1].slice(1) + ' de ' + y + '</b><button type="button" class="cal-nav" data-mes="1" aria-label="Próximo mês"' + (mes >= hoje.slice(0, 7) ? ' disabled' : '') + '>›</button></div><div class="cal-sem"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div><div class="cal-dias">' + h + '</div><p class="cal-leg"><span class="leg-tem"></span>Sessão registrada · clique num dia para marcar ou abrir</p></div>';
  }

  function telaCaso(id) {
    if (!PERFIL.clinica) { telaClinica(); return; }
    if (CL.caso !== id) { CL.caso = id; CL.data = null; CL.mes = null; }
    API.casos(PERFIL.id).then(function (cs) {
      var c = cs.filter(function (x) { return x.id === id; })[0]; if (!c) { location.hash = 'clinica'; return; }
      var hoje = hojeISO(), porData = {}; c.sessoes.forEach(function (s) { porData[s.data] = s; });
      if (!CL.mes) CL.mes = (c.sessoes.length ? c.sessoes[c.sessoes.length - 1].data : hoje).slice(0, 7);
      var s = CL.data ? (porData[CL.data] || { data: CL.data }) : null;
      var form = s ? '<form id="f-sessao" class="sessao-form"><div class="sessao-top"><p class="eyebrow">' + (s.id ? 'Sessão registrada' : 'Nova sessão') + '</p><label class="inline">Data <input type="date" name="data" value="' + s.data + '" max="' + hoje + '" required></label></div>' +
          CAMPOS_SESSAO.map(function (k) { return '<label>' + k[1] + '<textarea name="' + k[0] + '" rows="' + k[2] + '" placeholder="' + esc(k[3]) + '">' + esc(s[k[0]] || '') + '</textarea></label>'; }).join('') +
          '<div class="out"></div><div class="sessao-acoes"><button class="btn" type="submit">' + (s.id ? 'Salvar alterações' : 'Marcar sessão realizada') + '</button>' + (s.id ? '<button type="button" class="linkish del" data-acao="apagar-sessao">Remover esta sessão</button>' : '<button type="button" class="linkish" data-acao="cancelar">Cancelar</button>') + '</div></form>'
        : '<div class="sessao-vazia"><p class="eyebrow">Sessões</p><p>Clique num dia do calendário para marcar uma sessão realizada e escrever o registro. Os campos podem ser preenchidos depois.</p><button class="btn ghost" type="button" data-dia="' + hoje + '">Registrar sessão de hoje</button></div>';
      var hist = c.sessoes.slice().reverse();
      root.innerHTML = cabecalho(c.paciente) + '<p><a class="linkish voltar" href="#clinica">← Todos os casos</a></p>' +
        '<form id="f-dados" class="caso-dados"><label>Paciente<input name="paciente" value="' + esc(c.paciente) + '" required maxlength="120"></label><label>Idade<input name="idade" type="number" min="0" max="120" value="' + esc(c.idade == null ? '' : c.idade) + '"></label><label>Início<input name="inicio" type="date" value="' + esc(c.inicio || '') + '"></label><label>Situação<select name="encerrado"><option value="">Em atendimento</option><option value="1"' + (c.encerrado ? ' selected' : '') + '>Encerrado</option></select></label><button class="btn ghost" type="submit">Salvar dados</button></form>' +
        '<div class="caso-grid"><section>' + calendario(CL.mes, porData, CL.data, hoje) + '<p class="caso-total">' + nSessoes(c.sessoes.length) + ' registrada' + (c.sessoes.length === 1 ? '' : 's') + '</p>' +
        (hist.length ? '<ol class="hist">' + hist.map(function (x) { return '<li><button type="button" data-dia="' + x.data + '"' + (x.data === CL.data ? ' aria-current="true"' : '') + '><b>' + dataBR(x.data).full + '</b><span>' + (x.assunto ? esc(x.assunto) : '<i class="muted">sem registro escrito</i>') + '</span></button></li>'; }).join('') + '</ol>' : '') +
        '</section><section>' + form + '</section></div>' +
        '<p class="caso-rodape">' + avisoSigilo() + '<button type="button" class="linkish del" data-acao="apagar-caso">Apagar este caso e todas as sessões</button></p>';
      var abrirDia = function (iso) { CL.data = iso; CL.mes = iso.slice(0, 7); CL.rolar = true; telaCaso(id); };
      if (CL.rolar) { CL.rolar = false; var alvo = $('#f-sessao', root); if (alvo && window.innerWidth < 900) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      $$('[data-dia]', root).forEach(function (b) { b.onclick = function () { abrirDia(b.getAttribute('data-dia')); }; });
      $$('[data-mes]', root).forEach(function (b) { b.onclick = function () { var y = +CL.mes.slice(0, 4), m = +CL.mes.slice(5, 7) - 1 + (+b.getAttribute('data-mes')), d = new Date(y, m, 1); CL.mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); telaCaso(id); }; });
      var fd = $('#f-dados', root);
      fd.onsubmit = function (ev) { ev.preventDefault(); API.salvarCaso({ id: id, paciente: fd.paciente.value.trim() || c.paciente, idade: fd.idade.value, inicio: fd.inicio.value, encerrado: !!fd.encerrado.value }).then(function () { toast('Dados do caso salvos.'); telaCaso(id); }).catch(function (e) { toast(e.message || 'Não foi possível salvar.'); }); };
      var fs = $('#f-sessao', root);
      if (fs) {
        fs.onsubmit = function (ev) {
          ev.preventDefault(); var v = Object.fromEntries(new FormData(fs)), out = $('.out', fs);
          if (!v.data) { msg(out, 'Informe a data.'); return; }
          if (v.data > hoje) { msg(out, 'Só é possível marcar sessões já realizadas.'); return; }
          var outra = porData[v.data]; if (outra && outra.id !== s.id) { msg(out, 'Já existe uma sessão registrada em ' + dataBR(v.data).full + '. Abra-a no calendário para editar.'); return; }
          API.salvarSessao({ id: s.id, caso_id: id, data: v.data, sintese: v.sintese.trim(), assunto: v.assunto.trim(), escuta: v.escuta.trim(), leituras: v.leituras.trim() }).then(function () { toast('Sessão de ' + dataBR(v.data).full + ' salva.'); CL.data = v.data; CL.mes = v.data.slice(0, 7); telaCaso(id); }).catch(function (e) { msg(out, e.message || 'Não foi possível salvar.'); });
        };
        var ap = $('[data-acao=apagar-sessao]', fs); if (ap) ap.onclick = function () { confirma(ap, function () { API.apagarSessao(s.id).then(function () { CL.data = null; toast('Sessão removida.'); telaCaso(id); }); }); };
        var ca = $('[data-acao=cancelar]', fs); if (ca) ca.onclick = function () { CL.data = null; telaCaso(id); };
      }
      var ac = $('[data-acao=apagar-caso]', root); ac.onclick = function () { confirma(ac, function () { API.apagarCaso(id).then(function () { CL.caso = null; toast('Caso apagado.'); location.hash = 'clinica'; }); }); };
      ligarComuns();
    }).catch(erroGeral);
  }

  /* ---------- interface: coordenação ---------- */
  var ADM = { aba: 'turmas', turma: null };
  function painelCoord() {
    if (PERFIL.papel !== 'coordenacao') { root.innerHTML = banner() + '<div class="aviso"><h2>Acesso restrito</h2><p>Esta página é só para a coordenação.</p><a class="btn" href="area-do-aluno.html">Ir para a área do aluno</a></div>'; return; }
    var h = location.hash.replace('#', '');
    if (h.indexOf('clinica') === 0) ADM.aba = 'clinica'; else if (ADM.aba === 'clinica') ADM.aba = 'turmas';
    if (!ADM.turma) { var q = new URLSearchParams(location.search).get('turma'); ADM.turma = TURMAS.some(function (t) { return t.id === q; }) ? q : (PERFIL.turma_id || (TURMAS[0] && TURMAS[0].id)); }
    root.innerHTML = banner() + '<div class="area-top"><div><p class="eyebrow">Coordenação</p><h1>Painel da Formação</h1></div><div class="area-acoes"><a class="btn ghost" href="area-do-aluno.html?turma=' + ADM.turma + '">Ver como aluno · ' + esc(nomeTurma(ADM.turma)) + '</a><button class="btn ghost" data-acao="sair">Sair</button></div></div>' +
      '<nav class="mod-tabs adm-tabs" role="tablist">' + [['turmas', 'Turmas'], ['modulos', 'Módulos e cronograma'], ['presencas', 'Presenças'], ['alunos', 'Alunos'], ['clinica', 'Clínica escola']].map(function (a) { return '<button role="tab" data-adm="' + a[0] + '" aria-selected="' + (ADM.aba === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</nav><div id="adm"></div>';
    $$('[data-adm]', root).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-adm'); if (k === 'clinica') { if (location.hash !== '#clinica') { location.hash = 'clinica'; return; } } else if (location.hash) history.pushState('', '', location.pathname + location.search); ADM.aba = k; painelCoord(); }; });
    ligarComuns();
    var box = $('#adm', root);
    if (ADM.aba === 'turmas') admTurmas(box); else if (ADM.aba === 'modulos') admModulos(box); else if (ADM.aba === 'clinica') admClinica(box); else if (ADM.aba === 'presencas') admPresencas(box); else admAlunos(box);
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
          '<h4>Cronograma</h4><table class="tab crono-adm"><thead><tr><th>Data</th><th>Tema</th><th>Professor(a)</th><th>Formato</th><th>Leitura</th><th>Arquivos</th><th>Vídeo</th><th></th></tr></thead><tbody>' + m.encontros.map(function (e) { var n = textosDaAula(m, e.id).length; return '<tr' + (ehOnline(e) ? ' class="online"' : '') + '><td data-l="Data">' + dataBR(e.data).full + (horarioPadrao(e) ? '' : '<small class="muted"> · ' + horario(e) + '</small>') + '</td><td data-l="Tema">' + esc(e.tema || '') + '</td><td data-l="Professor(a)">' + esc(e.professor || '') + '</td><td data-l="Formato">' + (ehOnline(e) ? SELO_ONLINE : '<span class="muted">Misto</span>') + '</td><td data-l="Leitura">' + esc(e.leitura || '') + '</td><td data-l="Arquivos">' + (n ? n + (n === 1 ? ' arquivo' : ' arquivos') : '<span class="muted">nenhum</span>') + '</td><td data-l="Vídeo">' + (videoId(e.video) ? '✓' : '<span class="muted">—</span>') + '</td><td class="acoes"><button class="linkish" data-edit="' + e.id + '">Editar</button> <button class="linkish del" data-enc="' + e.id + '">Remover</button></td></tr>'; }).join('') + '</tbody></table>' +
          '<form class="f-enc row"><input type="date" name="data" required><input name="tema" placeholder="Tema do encontro" required><input name="professor" placeholder="Professor(a)"><label class="hora" title="Início da aula (horário de Brasília)">Início<input type="time" name="hora_inicio" value="19:00" required></label><label class="hora" title="Fim da aula (horário de Brasília)">Fim<input type="time" name="hora_fim" value="22:00" required></label><select name="modalidade" aria-label="Formato do encontro"><option value="misto">Misto (presencial e online)</option><option value="online">Exclusivamente online</option></select><input name="leitura" placeholder="Leitura (opcional)"><input name="video" placeholder="Link do vídeo no YouTube (pode incluir depois)"><button class="btn ghost" type="submit">Adicionar encontro</button></form>' +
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
        $$('[data-edit]', d).forEach(function (b) { b.onclick = function () { var e = ms.filter(function (x) { return x.id === id; })[0].encontros.filter(function (x) { return x.id === b.getAttribute('data-edit'); })[0]; ['data', 'tema', 'professor', 'leitura', 'video'].forEach(function (k) { fe[k].value = e[k] || ''; }); fe.modalidade.value = ehOnline(e) ? 'online' : 'misto'; fe.hora_inicio.value = hIni(e); fe.hora_fim.value = hFim(e); fe.setAttribute('data-eid', e.id); $('button[type=submit]', fe).textContent = 'Salvar alterações'; fe.scrollIntoView({ block: 'center', behavior: 'smooth' }); fe.tema.focus(); }; });
        fe.onsubmit = function (ev) { ev.preventDefault(); var v = Object.fromEntries(new FormData(ev.target)), v2 = v.video.trim(); if (v2 && !videoId(v2)) { out.textContent = 'O link do vídeo não parece ser do YouTube.'; return; } if (!v.hora_inicio || !v.hora_fim || v.hora_fim <= v.hora_inicio) { out.textContent = 'Confira o horário: o fim da aula precisa ser depois do início.'; return; } API.salvarEncontro({ id: fe.getAttribute('data-eid') || undefined, modulo_id: id, data: v.data, tema: v.tema, professor: v.professor.trim(), modalidade: v.modalidade, hora_inicio: v.hora_inicio, hora_fim: v.hora_fim, leitura: v.leitura, video: v2 }).then(recarregar, falha); };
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
        '<div class="tab-wrap"><table class="tab alunos"><thead><tr><th>Nome</th><th>E-mail</th><th>Turma</th><th>Acesso</th><th>Clínica escola</th></tr></thead><tbody>' + lista.map(function (a) {
          return '<tr class="' + (a.ativo ? '' : 'inativo') + '"><td class="al-nome">' + esc(a.nome) + '</td><td class="al-email">' + esc(a.email) + '</td><td data-l="Turma"><select data-turma="' + a.id + '">' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === a.turma_id ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></td><td data-l="Acesso"><label class="switch"><input type="checkbox" data-ativo="' + a.id + '"' + (a.ativo ? ' checked' : '') + '><span>' + (a.ativo ? 'Ativo' : 'Suspenso') + '</span></label></td><td data-l="Clínica escola"><label class="switch"><input type="checkbox" data-clinica="' + a.id + '"' + (a.clinica ? ' checked' : '') + '><span>' + (a.clinica ? 'Atende' : 'Não') + '</span></label></td></tr>';
        }).join('') + '</tbody></table></div>';
      $('#filtro', box).onchange = function () { ADM.filtro = this.value; admAlunos(box); };
      $$('[data-turma]', box).forEach(function (s) { s.onchange = function () { API.salvarPerfil(s.getAttribute('data-turma'), { turma_id: s.value }).then(function () { admAlunos(box); }); }; });
      $$('[data-clinica]', box).forEach(function (c) { c.onchange = function () { API.salvarPerfil(c.getAttribute('data-clinica'), { clinica: c.checked }).then(function () { toast(c.checked ? 'Aluno marcado na clínica escola.' : 'Aluno retirado da clínica escola. Os registros dele continuam guardados.'); admAlunos(box); }); }; });
      $$('[data-ativo]', box).forEach(function (c) { c.onchange = function () { API.salvarPerfil(c.getAttribute('data-ativo'), { ativo: c.checked }).then(function () { admAlunos(box); }); }; });
    }).catch(erroGeral);
  }

  /* presenças na coordenação: por turma, módulo, aula e aluno */
  function admPresencas(box, silencioso) {
    if (!silencioso) box.innerHTML = '<p class="carregando">Carregando…</p>';
    var ag = agoraBR(), hoje = ag.data;
    Promise.all([API.modulos(ADM.turma), API.alunos()]).then(function (r) {
      var ms = r[0];
      if (!ms.some(function (m) { return m.id === ADM.presMod; })) {
        var comAulas = ms.filter(function (m) { return m.encontros.length; });
        var em = ms.filter(function (m) { return situacao(m, hoje) === 'andamento'; })[0] || comAulas.filter(function (m) { return m.encontros[0].data <= hoje; }).pop() || comAulas[0] || ms[0];
        ADM.presMod = em && em.id; ADM.presAula = null; ADM.presScroll = null;
      }
      var m = ms.filter(function (x) { return x.id === ADM.presMod; })[0];
      var aulas = m ? m.encontros.filter(function (e) { return !ehFeriado(e); }) : [];
      return API.presencasDe(aulas.map(function (e) { return e.id; })).then(function (ps) { desenhaPresencas(box, ms, m, aulas, r[1], ps, ag); });
    }).catch(function (e) { box.innerHTML = '<div class="adm-bar">' + selTurma() + '</div><p class="form-msg erro">Não foi possível carregar as presenças. ' + esc(e && e.message || '') + '</p><p class="muted">Se for a primeira vez, confira se o arquivo <code>supabase/ajuste-presenca.sql</code> já foi rodado no Supabase.</p>'; ligarSelTurma(); });
  }
  function desenhaPresencas(box, ms, m, aulas, todos, ps, ag) {
    var P = {}; ps.forEach(function (p) { P[p.encontro_id + '|' + p.aluno_id] = p; });
    var temPres = {}; ps.forEach(function (p) { temPres[p.aluno_id] = true; });
    var alunos = todos.filter(function (a) { return a.turma_id === ADM.turma && (a.ativo || temPres[a.id]); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
    var num = {}; if (m) m.encontros.forEach(function (e, i) { num[e.id] = i + 1; });
    var dadas = aulas.filter(function (e) { var st = estadoAula(e, ag); return st === 'encerrada' || st === 'aberta'; });
    var dadasIds = {}; dadas.forEach(function (e) { dadasIds[e.id] = true; });
    var freqAluno = function (a) { var n = dadas.filter(function (e) { return P[e.id + '|' + a.id]; }).length; return { n: n, d: dadas.length }; };
    var totPres = 0; alunos.forEach(function (a) { totPres += freqAluno(a).n; });
    var ddmm = function (iso) { return dataBR(iso).full.slice(0, 5); };
    var cel = function (e, a) {
      var st = estadoAula(e, ag), p = P[e.id + '|' + a.id], nome = esc(a.nome) + ' · ' + ddmm(e.data);
      if (!dadasIds[e.id] && !p) return '<td class="pm-c pm-fut" aria-label="' + nome + ': aula ainda não aconteceu"></td>';
      var tit = p ? (porCoord(p) ? 'presença lançada pela coordenação' : 'presente, marcou às ' + horaMarcada(p)) + '. Clique para retirar.' : 'sem presença. Clique para lançar a presença.';
      return '<td class="pm-c"><button type="button" class="pm-cel ' + (p ? (porCoord(p) ? 'ok manual' : 'ok') : 'falta') + (st === 'aberta' ? ' agora' : '') + '" data-cel="' + e.id + '|' + a.id + '" title="' + nome + ': ' + tit + '" aria-label="' + nome + ': ' + tit + '">' + (p ? '✓' : '·') + '</button></td>';
    };
    var det = '';
    var ea = aulas.filter(function (e) { return e.id === ADM.presAula; })[0];
    if (ea) {
      var pres = alunos.filter(function (a) { return P[ea.id + '|' + a.id]; }), aus = alunos.filter(function (a) { return !P[ea.id + '|' + a.id]; }), st = estadoAula(ea, ag);
      det = '<section class="pm-det"><button type="button" class="linkish pm-fechar no-print" data-aula="' + ea.id + '">Fechar</button><p class="eyebrow">Encontro ' + num[ea.id] + ' · ' + diaSemana(ea.data) + ', ' + dataBR(ea.data).full + ' · ' + horario(ea) + '</p><h3>' + esc(ea.tema || 'Encontro') + '</h3>' + (ea.professor ? '<p class="muted">Professor(a): ' + esc(ea.professor) + '</p>' : '') +
        (st === 'futura' || st === 'antes' ? '<p class="muted">Esta aula ainda não começou. A marcação abre ' + (st === 'antes' ? 'hoje' : 'no dia') + ' às ' + hTxt(hIni(ea)) + '.</p>' :
        '<div class="pm-listas"><div><p class="pm-lt">Presentes <b>' + pres.length + '</b></p><ul>' + (pres.map(function (a) { var p = P[ea.id + '|' + a.id]; return '<li>' + esc(a.nome) + ' <span class="muted">' + (porCoord(p) ? 'lançada pela coordenação' : 'às ' + horaMarcada(p)) + '</span></li>'; }).join('') || '<li class="muted">Ninguém marcou presença.</li>') + '</ul></div>' +
        '<div><p class="pm-lt">Sem presença <b>' + aus.length + '</b></p><ul>' + (aus.map(function (a) { return '<li>' + esc(a.nome) + '</li>'; }).join('') || '<li class="muted">Todos marcaram presença.</li>') + '</ul></div></div>') + '</section>';
    }
    box.innerHTML = '<div class="adm-bar no-print">' + selTurma() + '<label class="inline">Módulo <select id="pres-mod">' + ms.map(function (x) { return '<option value="' + x.id + '"' + (m && x.id === m.id ? ' selected' : '') + '>' + x.numero + '. ' + esc(x.titulo) + '</option>'; }).join('') + '</select></label>' +
      (aulas.length && alunos.length ? '<span class="pm-acoes"><button type="button" class="btn ghost" data-acao="csv">Baixar planilha</button><button type="button" class="btn ghost" data-acao="imprimir">Imprimir</button></span>' : '') + '</div>' +
      '<p class="muted cl-intro no-print">Cada aluno marca a própria presença na área do aluno, no dia da aula e só durante o horário dela (horário de Brasília). Aqui você acompanha por aula e por aluno. Para lançar ou retirar uma presença (por exemplo, de quem esqueceu de marcar), clique na célula. Clique na data para ver a lista da aula.</p>' +
      '<div class="pm-cab"><h2>' + esc(nomeTurma(ADM.turma)) + (m ? ' · Módulo ' + m.numero : '') + '</h2>' + (m ? '<p class="muted">' + esc(m.titulo) + '</p>' : '') +
      (aulas.length ? '<p class="pm-resumo"><span><b>' + dadas.length + '</b> de ' + aulas.length + ' aulas realizadas</span><span><b>' + alunos.filter(function (a) { return a.ativo; }).length + '</b> alunos ativos</span><span>Frequência média <b>' + pct(totPres, dadas.length * alunos.length) + '</b></span></p>' : '') + '</div>' +
      (!aulas.length ? '<p class="muted">O cronograma deste módulo ainda não tem aulas cadastradas.</p>' : !alunos.length ? '<p class="muted">Nenhum aluno cadastrado nesta turma.</p>' :
      '<div class="pm-wrap"><table class="tab pres-mat"><thead><tr><th class="pm-nome">Aluno</th>' + aulas.map(function (e) { var st = estadoAula(e, ag); return '<th class="pm-h' + (st === 'aberta' ? ' agora' : '') + (e.id === ADM.presAula ? ' sel' : '') + (ehOnline(e) ? ' online' : '') + '"><button type="button" data-aula="' + e.id + '" title="' + esc('Encontro ' + num[e.id] + ': ' + (e.tema || '')) + '"><b>' + ddmm(e.data) + '</b><small>' + (st === 'aberta' ? 'agora' : 'aula ' + num[e.id]) + '</small></button></th>'; }).join('') + '<th class="pm-freq">Frequência</th></tr></thead><tbody>' +
        alunos.map(function (a) { var f = freqAluno(a); return '<tr' + (a.ativo ? '' : ' class="inativo"') + '><th class="pm-nome" scope="row">' + esc(a.nome) + (a.ativo ? '' : ' <span class="selo-fora">suspenso</span>') + '</th>' + aulas.map(function (e) { return cel(e, a); }).join('') + '<td class="pm-freq"><b>' + pct(f.n, f.d) + '</b><small>' + f.n + '/' + f.d + '</small></td></tr>'; }).join('') +
        '</tbody><tfoot><tr><th class="pm-nome" scope="row">Presentes</th>' + aulas.map(function (e) { var n = alunos.filter(function (a) { return P[e.id + '|' + a.id]; }).length; return '<td class="pm-c">' + (dadasIds[e.id] || n ? n : '') + '</td>'; }).join('') + '<td class="pm-freq"></td></tr></tfoot></table></div>' +
      '<p class="pm-leg"><span><i class="pm-cel ok">✓</i> marcou presença</span><span><i class="pm-cel ok manual">✓</i> lançada pela coordenação</span><span><i class="pm-cel falta">·</i> sem presença</span><span><i class="pm-cel pm-fut"></i> aula ainda não aconteceu</span></p>') + det;
    ligarSelTurma();
    var wrap = $('.pm-wrap', box);
    if (wrap && ADM.presScroll != null) wrap.scrollLeft = ADM.presScroll;
    else if (wrap) { // na primeira vez, mostra a aula mais recente (no celular a grade não cabe inteira)
      var hs = $$('.pm-h', wrap), alvo = null; aulas.forEach(function (e, i) { if (dadasIds[e.id]) alvo = hs[i]; });
      var nomeW = ($('.pm-nome', wrap) || {}).offsetWidth || 0;
      if (alvo && alvo.offsetLeft + alvo.offsetWidth > wrap.clientWidth) wrap.scrollLeft = alvo.offsetLeft + alvo.offsetWidth - wrap.clientWidth + Math.max(0, Math.min(60, wrap.clientWidth - nomeW - alvo.offsetWidth));
    }
    var redesenha = function () { ADM.presScroll = wrap ? wrap.scrollLeft : 0; admPresencas(box, true); };
    $('#pres-mod', box).onchange = function () { ADM.presMod = this.value; ADM.presAula = null; ADM.presScroll = null; admPresencas(box); };
    $$('[data-aula]', box).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-aula'); ADM.presAula = ADM.presAula === id ? null : id; redesenha(); }; });
    $$('[data-cel]', box).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-cel').split('|'), feito = function () { redesenha(); }, falha = function (e) { toast(e.message || 'Não foi possível salvar.'); };
        if (P[k[0] + '|' + k[1]]) confirma(b, function () { API.apagarPresenca(k[0], k[1]).then(function () { toast('Presença retirada.'); feito(); }, falha); });
        else { b.disabled = true; API.lancarPresenca(k[0], k[1]).then(function () { toast('Presença lançada.'); feito(); }, falha); }
      };
    });
    var imp = $('[data-acao=imprimir]', box); if (imp) imp.onclick = function () { window.print(); };
    var csv = $('[data-acao=csv]', box);
    if (csv) csv.onclick = function () {
      var q = function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var linhas = [['Aluno', 'E-mail'].concat(aulas.map(function (e) { return dataBR(e.data).full; })).concat(['Presenças', 'Aulas realizadas', 'Frequência'])];
      alunos.forEach(function (a) { var f = freqAluno(a); linhas.push([a.nome, a.email].concat(aulas.map(function (e) { var p = P[e.id + '|' + a.id]; return p ? (porCoord(p) ? 'P (coord.)' : 'P') : dadasIds[e.id] ? 'F' : ''; })).concat([f.n, f.d, pct(f.n, f.d)])); });
      var blob = new Blob(['﻿' + linhas.map(function (l) { return l.map(q).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = ('presencas-' + nomeTurma(ADM.turma) + '-modulo-' + (m ? m.numero : '')).toLowerCase().normalize('NFD').replace(/[^\w-]+/g, '-') + '.csv';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
  }

  /* clínica escola na coordenação: casos por aluno (só leitura) e relatório */
  function admClinica(box) {
    var h = location.hash.replace('#', '').split('/');
    var nav = function (atual) { return '<nav class="cl-subnav no-print" aria-label="Clínica escola"><a href="#clinica"' + (atual === 'casos' ? ' aria-current="page"' : '') + '>Casos por aluno</a><a href="#clinica/relatorio"' + (atual === 'relatorio' ? ' aria-current="page"' : '') + '>Relatório por período</a></nav>'; };
    if (h[1] === 'relatorio') { box.innerHTML = nav('relatorio') + '<div id="cl-box"></div>'; admRelatorio($('#cl-box', box)); return; }
    box.innerHTML = nav('casos') + '<div id="cl-box"><p class="carregando">Carregando…</p></div>';
    var alvo = $('#cl-box', box);
    Promise.all([API.alunos(), API.todosOsCasos()]).then(function (r) {
      if (h[1] === 'aluno' && h[2]) coordAluno(alvo, r[0], r[1], h[2]);
      else if (h[1] === 'caso' && h[2]) coordCaso(alvo, r[0], r[1], h[2]);
      else coordAlunosClinica(alvo, r[0], r[1]);
      window.scrollTo(0, 0);
    }).catch(function (e) { alvo.innerHTML = '<p class="form-msg erro">' + esc(e.message || 'Não foi possível carregar os casos.') + '</p>'; });
  }
  function ultimaSessao(cs) { var u = ''; cs.forEach(function (c) { var s = c.sessoes[c.sessoes.length - 1]; if (s && s.data > u) u = s.data; }); return u; }
  function contaSessoes(cs) { return cs.reduce(function (n, c) { return n + c.sessoes.length; }, 0); }
  function nCasos(n) { return n + (n === 1 ? ' caso' : ' casos'); }

  function coordAlunosClinica(out, alunos, casos) {
    var porAluno = {};
    casos.forEach(function (c) { (porAluno[c.aluno_id] = porAluno[c.aluno_id] || []).push(c); });
    var F = ADM.clTurma || '';
    var lista = alunos.filter(function (a) { return (a.clinica || porAluno[a.id]) && (!F || a.turma_id === F); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
    out.innerHTML = '<p class="muted cl-intro">Marque na aba <b>Alunos</b> quem atende na clínica escola. Esses alunos passam a ver o botão <b>Clínica escola</b> na área do aluno, onde preenchem os prontuários. Aqui você abre os casos de cada aluno, só para leitura.</p>' +
      '<div class="adm-bar"><label class="inline">Turma <select id="cl-turma"><option value="">Todas</option>' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (F === t.id ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></label><span class="muted">' + lista.length + (lista.length === 1 ? ' aluno' : ' alunos') + '</span></div>' +
      (lista.length ? '<ul class="casos cl-alunos">' + lista.map(function (a) {
        var cs = porAluno[a.id] || [], at = cs.filter(function (c) { return !c.encerrado; }).length, en = cs.length - at, u = ultimaSessao(cs), ns = contaSessoes(cs);
        return '<li><a class="caso-card" href="#clinica/aluno/' + a.id + '"><span class="caso-nome">' + esc(a.nome) + (a.clinica ? '' : ' <span class="selo-fora">fora da clínica</span>') + '</span><span class="muted">' + esc(nomeTurma(a.turma_id)) + ' · ' + (cs.length ? at + ' em atendimento' + (en ? ' · ' + en + (en === 1 ? ' encerrado' : ' encerrados') : '') : 'nenhum caso cadastrado') + '</span><span class="caso-meta">' + (ns ? nSessoes(ns) + ' · última em ' + dataBR(u).full : 'nenhuma sessão registrada') + '</span><span class="marrow" aria-hidden="true">→</span></a></li>';
      }).join('') + '</ul>' : '<p class="muted">' + (F ? 'Nenhum aluno desta turma atende na clínica escola.' : 'Nenhum aluno marcado na clínica escola ainda.') + '</p>');
    $('#cl-turma', out).onchange = function () { ADM.clTurma = this.value; coordAlunosClinica(out, alunos, casos); };
  }

  function coordAluno(out, alunos, casos, id) {
    var a = alunos.filter(function (x) { return x.id === id; })[0] || { nome: '(aluno removido)', turma_id: null };
    var cs = casos.filter(function (c) { return c.aluno_id === id; }), at = cs.filter(function (c) { return !c.encerrado; }), en = cs.filter(function (c) { return c.encerrado; });
    var card = function (c) { var u = c.sessoes[c.sessoes.length - 1]; return '<li><a class="caso-card' + (c.encerrado ? ' enc' : '') + '" href="#clinica/caso/' + c.id + '"><span class="caso-nome">' + esc(c.paciente) + '</span><span class="muted">' + esc(idadeTxt(c.idade)) + (c.inicio ? ' · desde ' + dataBR(c.inicio).full : '') + '</span><span class="caso-meta">' + nSessoes(c.sessoes.length) + (u ? ' · última em ' + dataBR(u.data).full : '') + '</span><span class="marrow" aria-hidden="true">→</span></a></li>'; };
    out.innerHTML = '<p><a class="linkish voltar" href="#clinica">← Todos os alunos</a></p>' +
      '<div class="cl-cab"><h2>' + esc(a.nome) + '</h2><p class="muted">' + esc(nomeTurma(a.turma_id)) + ' · ' + nCasos(cs.length) + ' · ' + nSessoes(contaSessoes(cs)) + (a.clinica ? '' : ' · <span class="selo-fora">fora da clínica</span>') + '</p></div>' +
      '<p class="eyebrow">Casos em atendimento</p>' + (at.length ? '<ul class="casos">' + at.map(card).join('') + '</ul>' : '<p class="muted">Nenhum caso em atendimento.</p>') +
      (en.length ? '<details class="casos-enc" open><summary>Casos encerrados (' + en.length + ')</summary><ul class="casos">' + en.map(card).join('') + '</ul></details>' : '');
  }

  function coordCaso(out, alunos, casos, id) {
    var c = casos.filter(function (x) { return x.id === id; })[0];
    if (!c) { out.innerHTML = '<p class="muted">Caso não encontrado. Ele pode ter sido apagado pelo aluno.</p><p><a class="linkish voltar" href="#clinica">← Todos os alunos</a></p>'; return; }
    var a = alunos.filter(function (x) { return x.id === c.aluno_id; })[0] || { nome: '(aluno removido)', turma_id: null };
    var ses = c.sessoes.slice().reverse(), u = c.sessoes[c.sessoes.length - 1];
    var tem = function (s) { return s.sintese || s.assunto || s.escuta || s.leituras; };
    var campo = function (rot, v) { return v ? '<div class="rel-campo"><span>' + rot + '</span><p>' + esc(v).replace(/\n/g, '<br>') + '</p></div>' : ''; };
    out.innerHTML = '<p class="no-print"><a class="linkish voltar" href="#clinica/aluno/' + c.aluno_id + '">← Casos de ' + esc(a.nome) + '</a></p>' +
      '<article class="relatorio caso-coord"><header class="rel-cab"><p class="eyebrow">Clínica escola · ' + esc(a.nome) + ' · ' + esc(nomeTurma(a.turma_id)) + '</p><h2>' + esc(c.paciente) + '</h2><p>' + esc(idadeTxt(c.idade)) + (c.inicio ? ' · início em ' + dataBR(c.inicio).full : '') + ' · <b>' + (c.encerrado ? 'encerrado' : 'em atendimento') + '</b></p><p class="rel-resumo">' + nSessoes(c.sessoes.length) + (u ? ' · última em ' + dataBR(u.data).full : '') + '</p><p class="rel-conf">Prontuário confidencial. Só leitura: os registros são escritos e editados pelo aluno.</p></header>' +
      (ses.length ? '<div class="sessoes-acoes no-print"><button type="button" class="linkish" data-abrir="1">Abrir todas</button> · <button type="button" class="linkish" data-abrir="0">Fechar todas</button> · <button type="button" class="linkish" data-acao="imprimir">Imprimir ou salvar em PDF</button></div>' +
        '<div class="sessoes-coord">' + ses.map(function (s, i) {
          return '<details class="sessao-coord"' + (i < 3 ? ' open' : '') + '><summary><b>' + dataBR(s.data).full + '</b><span>' + (s.assunto ? esc(s.assunto) : '<i class="muted">' + (tem(s) ? 'sem assunto central' : 'sem registro escrito') + '</i>') + '</span></summary>' +
            (tem(s) ? campo('Assunto central', s.assunto) + campo('Síntese da sessão', s.sintese) + campo('Como tenho escutado o caso', s.escuta) + campo('Leituras', s.leituras) : '<p class="muted rel-sem">Sessão marcada sem registro escrito.</p>') + '</details>';
        }).join('') + '</div>' : '<p class="muted">Nenhuma sessão registrada neste caso.</p>') + '</article>';
    var todos = function (v) { $$('.sessao-coord', out).forEach(function (d) { d.open = v; }); };
    $$('[data-abrir]', out).forEach(function (b) { b.onclick = function () { todos(b.getAttribute('data-abrir') === '1'); }; });
    var imp = $('[data-acao=imprimir]', out); if (imp) imp.onclick = function () { var antes = $$('.sessao-coord', out).map(function (d) { return d.open; }); todos(true); window.print(); $$('.sessao-coord', out).forEach(function (d, i) { d.open = antes[i]; }); };
  }

  function admRelatorio(box) {
    var hoje = hojeISO();
    if (!ADM.rel) ADM.rel = { de: hoje.slice(0, 8) + '01', ate: hoje, turma: '', detalhe: 'completo' };
    var R = ADM.rel;
    API.alunos().then(function (al) {
      box.innerHTML = '<div class="no-print">' +
        '<form id="f-rel" class="rel-form"><p class="eyebrow">Relatório dos casos em atendimento</p><div class="rel-campos"><label>De<input type="date" name="de" value="' + R.de + '" required></label><label>Até<input type="date" name="ate" value="' + R.ate + '" required></label><label>Turma<select name="turma"><option value="">Todas</option>' + TURMAS.map(function (t) { return '<option value="' + t.id + '"' + (R.turma === t.id ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></label><label>Conteúdo<select name="detalhe"><option value="completo">Completo (com os registros)</option><option value="resumo"' + (R.detalhe === 'resumo' ? ' selected' : '') + '>Resumo (só datas e contagem)</option></select></label></div>' +
        '<p class="atalhos-periodo">Atalhos: <button type="button" class="linkish" data-per="mes">este mês</button> · <button type="button" class="linkish" data-per="anterior">mês passado</button> · <button type="button" class="linkish" data-per="semestre">este semestre</button> · <button type="button" class="linkish" data-per="ano">este ano</button></p><button class="btn" type="submit">Gerar relatório</button></form></div><div id="relatorio"></div>';
      var f = $('#f-rel', box);
      $$('[data-per]', f).forEach(function (b) { b.onclick = function () { var y = +hoje.slice(0, 4), m = +hoje.slice(5, 7), p2 = function (n) { return String(n).padStart(2, '0'); }, k = b.getAttribute('data-per'), de, ate = hoje;
        if (k === 'mes') de = hoje.slice(0, 8) + '01';
        else if (k === 'anterior') { var a = new Date(y, m - 2, 1), z = new Date(y, m - 1, 0); de = a.getFullYear() + '-' + p2(a.getMonth() + 1) + '-01'; ate = z.getFullYear() + '-' + p2(z.getMonth() + 1) + '-' + p2(z.getDate()); }
        else if (k === 'semestre') de = y + (m <= 6 ? '-01-01' : '-07-01');
        else de = y + '-01-01';
        f.de.value = de; f.ate.value = ate; f.requestSubmit ? f.requestSubmit() : f.onsubmit(new Event('submit')); }; });
      f.onsubmit = function (ev) { ev.preventDefault(); R.de = f.de.value; R.ate = f.ate.value; R.turma = f.turma.value; R.detalhe = f.detalhe.value; if (!R.de || !R.ate || R.de > R.ate) { toast('Confira o período: a data inicial deve vir antes da final.'); return; } gerarRelatorio($('#relatorio', box), al); };
      if (R.gerado) gerarRelatorio($('#relatorio', box), al);
    }).catch(erroGeral);
  }

  function gerarRelatorio(out, alunos) {
    var R = ADM.rel; R.gerado = true;
    out.innerHTML = '<p class="carregando">Gerando…</p>';
    API.todosOsCasos().then(function (cs) {
      var porAluno = {};
      alunos.forEach(function (a) { porAluno[a.id] = a; });
      var grupos = {}, totS = 0, totC = 0;
      cs.forEach(function (c) {
        var a = porAluno[c.aluno_id] || { nome: '(aluno removido)', turma_id: null };
        if (R.turma && a.turma_id !== R.turma) return;
        var ses = c.sessoes.filter(function (s) { return s.data >= R.de && s.data <= R.ate; });
        // entra no relatório: teve sessão no período, ou estava em atendimento e já tinha começado
        var emAtend = !c.encerrado && (!c.inicio || c.inicio <= R.ate);
        if (!ses.length && !emAtend) return;
        (grupos[c.aluno_id] = grupos[c.aluno_id] || { a: a, casos: [] }).casos.push({ c: c, ses: ses, ult: c.sessoes[c.sessoes.length - 1] });
        totS += ses.length; totC++;
      });
      var lista = Object.keys(grupos).map(function (k) { return grupos[k]; }).sort(function (x, y) { return x.a.nome.localeCompare(y.a.nome, 'pt'); });
      var per = dataBR(R.de).full + ' a ' + dataBR(R.ate).full;
      var campo = function (rot, v) { return v ? '<div class="rel-campo"><span>' + rot + '</span><p>' + esc(v).replace(/\n/g, '<br>') + '</p></div>' : ''; };
      out.innerHTML = '<div class="rel-acoes no-print"><button class="btn" type="button" data-acao="imprimir">Imprimir ou salvar em PDF</button><span class="muted">Na janela de impressão, escolha “Salvar como PDF” para guardar o arquivo.</span></div>' +
        '<article class="relatorio"><header class="rel-cab"><p class="eyebrow">Círculo de Estudos Psicanalíticos de Juiz de Fora · Clínica escola</p><h2>Relatório dos casos em atendimento</h2><p>Período: <b>' + per + '</b>' + (R.turma ? ' · ' + esc(nomeTurma(R.turma)) : ' · todas as turmas') + '</p><p class="rel-resumo">' + lista.length + (lista.length === 1 ? ' aluno' : ' alunos') + ' · ' + totC + (totC === 1 ? ' caso' : ' casos') + ' · ' + nSessoes(totS) + ' no período</p><p class="rel-conf">Documento confidencial: contém informações clínicas. Não compartilhe fora da coordenação. Gerado em ' + dataBR(hojeISO()).full + '.</p></header>' +
        (lista.length ? lista.map(function (g) {
          return '<section class="rel-aluno"><h3>' + esc(g.a.nome) + ' <small>' + esc(nomeTurma(g.a.turma_id)) + '</small></h3>' + g.casos.map(function (k) {
            var c = k.c;
            return '<div class="rel-caso"><h4>' + esc(c.paciente) + ' <span>' + esc(idadeTxt(c.idade)) + (c.inicio ? ' · início ' + dataBR(c.inicio).full : '') + ' · ' + (c.encerrado ? 'encerrado' : 'em atendimento') + '</span></h4>' +
              '<p class="rel-datas"><b>' + nSessoes(k.ses.length) + ' no período</b>' + (k.ses.length ? ': ' + k.ses.map(function (s) { return dataBR(s.data).full.slice(0, 5); }).join(', ') : '') + (!k.ses.length && k.ult ? ' · última sessão em ' + dataBR(k.ult.data).full : '') + '</p>' +
              (R.detalhe === 'completo' ? (function () { var tem = function (s) { return s.sintese || s.assunto || s.escuta || s.leituras; }, com = k.ses.filter(tem), sem = k.ses.length - com.length; return com.map(function (s) { return '<div class="rel-sessao"><p class="rel-sdata">Sessão de ' + dataBR(s.data).full + '</p>' + campo('Assunto central', s.assunto) + campo('Síntese da sessão', s.sintese) + campo('Como tenho escutado o caso', s.escuta) + campo('Leituras', s.leituras) + '</div>'; }).join('') + (sem ? '<p class="rel-sem muted">' + sem + (sem === 1 ? ' sessão marcada sem registro escrito.' : ' sessões marcadas sem registro escrito.') + '</p>' : ''); })() : '') + '</div>';
          }).join('') + '</section>';
        }).join('') : '<p class="muted">Nenhum caso em atendimento nem sessão registrada neste período.</p>') + '</article>';
      $('[data-acao=imprimir]', out).onclick = function () { window.print(); };
    }).catch(function (e) { out.innerHTML = '<p class="form-msg erro">' + esc(e.message || 'Não foi possível gerar o relatório.') + '</p>'; });
  }

  /* ---------- início ---------- */
  function iniciar() {
    root.innerHTML = '<p class="carregando">Carregando…</p>';
    backend().then(function (api) {
      API = api;
      return API.sessao().then(function (p) {
        PERFIL = p;
        if (!p) { if (MODO === 'coordenacao') { root.innerHTML = banner() + '<div class="aviso"><h2>Entre primeiro</h2><p>Faça login na área do aluno com a conta da coordenação.</p><a class="btn" href="area-do-aluno.html">Entrar</a></div>'; ligarReiniciar(); } else telaLogin(); return; }
        return Promise.all([API.turmas(), API.acertarRelogio ? API.acertarRelogio() : null]).then(function (r) { var ts = r[0]; TURMAS = ts; if (MODO === 'coordenacao') painelCoord(); else rotaAluno(); });
      });
    }).catch(erroGeral);
  }
  window.addEventListener('hashchange', function () { if (MODO !== 'coordenacao') rotaAluno(); else if (PERFIL && PERFIL.papel === 'coordenacao') painelCoord(); });
  iniciar();
})();
