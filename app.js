"use strict";
window.FRASES = {
  aguardando: 'Falta o dono do sistema autorizar este computador.', bloqueado: 'Este computador foi bloqueado pelo dono do sistema.',
  sem_cadastro: 'O cadastro deste computador foi removido. Entre de novo.', sem_acesso: 'Este computador não tem acesso a isso.',
  devagar: 'Muitas mensagens seguidas. Espere um minuto.', muitos_pedidos: 'Muitos pedidos de entrada agora. Tente de novo em uma hora.',
  sem_ponte: 'O Google Drive ainda não foi ligado pelo dono do sistema.', ponte: 'O Google Drive não respondeu. Tente de novo em alguns minutos.',
  google: 'O Google Drive recusou agora. Tente de novo em alguns minutos.', cheio: 'O Google Drive da igreja está cheio. Apague arquivos antigos ou avise o dono do sistema.',
  sumiu: 'Este arquivo não está mais na nuvem.', pasta: 'Esta pasta não existe mais na nuvem.', nome: 'Escolha um nome com até 150 letras.',
  tipo: 'Este tipo de arquivo não entra no Exibra.', senha_errada: 'Usuário ou senha não conferem.', espere: 'Muitas tentativas. Espere 15 minutos e tente de novo.', desativado: 'Este usuário foi desativado. Fale com o administrador.',
  senha_curta: 'A senha precisa ter pelo menos 8 letras ou números.', senha_igual: 'A senha nova precisa ser diferente da atual.', sem_login: 'Este computador entrou sem usuário e senha. O administrador cria um para você em Usuários.',
  login_ruim: 'O usuário precisa ter de 3 a 40 letras, sem espaço nem acento.', login_repetido: 'Já existe alguém com esse usuário.', falta_senha: 'Escreva uma senha provisória.', falta_depto: 'Escolha a congregação e o departamento.', ultimo_adm: 'O sistema precisa de pelo menos um administrador.',
  falta_tipo: 'Marque o que você precisa.', falta_titulo: 'Escreva o nome do evento ou da arte.', falta_prazo: 'Escolha para quando precisa, de hoje em diante.', falta_motivo: 'Escreva o que falta ou o que precisa mudar.', falta_arte: 'Coloque a arte antes de mandar para aprovação.', etapa: 'Este pedido já mudou de etapa. Veja como ele está agora.', ja_comecou: 'A mídia já começou. Escreva na conversa o que precisa mudar.',
  nao_aprovado: 'O download abre depois que a arte for aprovada.', muitos_arquivos: 'Este pedido já tem arquivos demais.', link: 'O endereço venceu. Abra o pedido de novo.', texto: 'Escreva a mensagem.', tamanho: 'O arquivo está vazio ou passa de 600 MB.',
};
// Exibra Mídias na web: o mesmo servidor e as mesmas telas do programa. Os arquivos vão direto do aparelho para o Google Drive da igreja.
(() => {
  const BASE = window.EXIBRA_SERVIDOR || 'https://fauzxjljuckyasiblilz.supabase.co', PUBLICA = 'sb_publishable_blx6N1pX8CgStGN0MZqZqw_So0hartn', VERSAO = '1.1.1', MB = 1048576, MAXIMO = 600 * MB;
  const VIDEOS = ['mp4', 'mov', 'm4v', 'webm'], FOTOS = ['jpg', 'jpeg', 'png'], DOCS = ['pdf', 'pptx', 'ppsx', 'docx', 'xlsx', 'odp', 'odt', 'ods', 'ppt', 'pps', 'doc', 'xls', 'txt', 'rtf', 'csv'], SONS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'], CONVERTE = ['webp', 'gif', 'bmp', 'heic', 'heif', 'avif'], EXTRAS = ['svg', 'ai', 'eps', 'psd', 'cdr', 'zip', 'ttf', 'otf'];
  const FRASES = window.FRASES, ext = (n) => (/\.([^.]+)$/.exec(n)?.[1] || '').toLowerCase(), igualN = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(), espera = (ms) => new Promise((r) => setTimeout(r, ms));
  class Falha extends Error { constructor(c, t) { super(t || FRASES[c] || 'O servidor não aceitou o pedido. Tente de novo daqui a pouco.'); this.codigo = c; } get deRede() { return ['rede', 'google', 'ponte'].includes(this.codigo); } }
  const guarda = (k, v) => { try { localStorage.setItem('exibra-' + k, JSON.stringify(v)); } catch { /* navegador sem memória: vale só agora */ } }, le = (k, p) => { try { return { ...p, ...JSON.parse(localStorage.getItem('exibra-' + k) || '{}') }; } catch { return p; } };
  const cfg = le('cfg', { chave: '', nome: '', dentro: false, comLogin: true, tema: 'vidro', lidas: {}, favoritas: [], avisarChat: false }), salvar = () => { guarda('cfg', cfg); mudou(); };
  const zero = () => ({ pessoa: null, pedidos: [], deptos: [], equipe: [], avisos: null, marca: '' }), semNuvem = () => ({ pastas: [], arquivos: [], espaco: null, raiz: '' });
  let eu = null, problema = '', mensagens = [], pd = zero(), nuvem = semNuvem(), fila = [], ouvinte = () => {}, olhando = false, acorda = () => {}, vezNuvem = 0, vezApagadas = 0, tm; const arquivos = new Map(), capas = new Map();
  const mudou = () => { clearTimeout(tm); tm = setTimeout(() => ouvinte('mudou'), 60); }, lider = () => eu?.papel === 'lider', novaChave = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  async function pedir(url, corpo, limite = 45000) {
    let r, t; try { r = await fetch(BASE + url, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: PUBLICA }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(limite) }); t = await r.text(); } catch { throw new Falha('rede', 'Sem internet, ou o servidor não respondeu.'); }
    let v = null; try { v = t ? JSON.parse(t) : null; } catch { /* página de erro */ } if (r.ok) return v; if (r.status >= 500 && !v?.erro && !v?.message) throw new Falha('rede', 'O servidor não respondeu. Tentando de novo.'); throw new Falha(v?.erro || v?.message || 'servidor');
  }
  const rpc = (n, a = {}) => pedir('/rest/v1/rpc/' + n, { p_chave: cfg.chave, ...a }), midia = (acao, a = {}) => pedir('/functions/v1/midia', { chave: cfg.chave, acao, ...a }, 60000), arte = (acao, a = {}) => pedir('/functions/v1/pedidos', { chave: cfg.chave, acao, ...a }, 120000);
  const limpa = () => { eu = null; mensagens = []; pd = zero(); nuvem = semNuvem(); problema = ''; capas.clear(); };
  async function login(u, s) { if (!String(u).trim() || !s) throw new Falha('login', 'Escreva o usuário e a senha.'); if (!cfg.dentro || !cfg.chave) cfg.chave = novaChave(); const r = await rpc('exibra_login', { p_usuario: String(u), p_senha: String(s), p_versao: 'W ' + VERSAO }); if (r.erro) throw new Falha(r.erro); limpa(); eu = r; cfg.nome = r.nome; cfg.dentro = true; salvar(); await sincronizar(); vezNuvem = 0; acorda(); }
  async function sair() { await rpc('exibra_sair').catch(() => {}); cfg.chave = ''; cfg.dentro = false; limpa(); salvar(); }
  async function sincronizar() {
    const primeira = !mensagens.length, r = await rpc('exibra_sincronizar', { p_versao: 'W ' + VERSAO, p_no_ar: false, p_erro: null, p_depois: mensagens.at(-1)?.id || 0, p_lista: false });
    if (!r.eu.aprovado) throw new Falha('aguardando', 'Entre de novo com o seu usuário e a sua senha.');
    eu = r.eu; problema = ''; const novas = r.mensagens.filter((m) => !mensagens.some((x) => x.id === m.id)); mensagens = [...mensagens, ...novas].sort((a, b) => a.id - b.id).slice(-1000); if (!primeira) for (const m of novas) if (!m.meu && !m.apagada) notificar(m.autor, m.texto, 'chat');
    if (Date.now() - vezApagadas > 60000) { vezApagadas = Date.now(); const ids = new Set(await rpc('exibra_apagadas')); for (const m of mensagens) if (ids.has(m.id)) { m.apagada = true; m.texto = ''; } }
    await sincPedidos(); mudou();
  }
  async function sincPedidos() { const r = await rpc('exibra_ped_sinc', { p_marca: pd.marca }), antes = pd.avisos; if (r.pedidos) Object.assign(pd, { pedidos: r.pedidos, deptos: r.deptos, equipe: r.equipe }); pd.pessoa = r.pessoa; pd.avisos = r.avisos; pd.marca = r.marca; if (antes) for (const a of r.avisos) if (!a.lido && a.id > (antes[0]?.id || 0)) { ouvinte('avisou', a); notificar(a.titulo, a.texto, a.pedido ? 'pedido:' + a.pedido : 'painel'); } }
  const depois = async (p) => { const r = await p; await sincPedidos(); mudou(); return r; };
  function falhou(e) { problema = e.message; if (['sem_cadastro', 'aguardando', 'desativado', 'bloqueado', 'sem_acesso'].includes(e.codigo)) { cfg.dentro = false; cfg.chave = ''; limpa(); salvar(); ouvinte('recado', { texto: e.codigo === 'desativado' ? e.message : 'Entre de novo com o seu usuário e a sua senha.', ruim: true }); } mudou(); }
  async function listar() { if (lider()) return; nuvem = { ...await midia('listar'), quando: Date.now() }; vezNuvem = Date.now(); mudou(); }
  async function rodar() { while (true) { if (cfg.dentro) { try { await sincronizar(); if (!lider() && Date.now() - vezNuvem > 300000) await listar(); } catch (e) { falhou(e); } } await new Promise((r) => { const t = setTimeout(r, document.hidden ? 60000 : olhando ? 4000 : 15000); acorda = () => { clearTimeout(t); r(); }; }); } }
  document.addEventListener('visibilitychange', () => { ouvinte('foco', !document.hidden); if (!document.hidden) acorda(); }); addEventListener('online', () => { acorda(); trabalhar(); });
  async function notificar(titulo, corpo, pagina) { if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return; try { const r = await navigator.serviceWorker?.ready; await r.showNotification(titulo, { body: corpo, icon: 'img/app-192.png', badge: 'img/app-192.png', data: { pagina }, tag: titulo }); } catch { /* aparelho sem avisos */ } }
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.ir) ouvinte('ir', e.data.ir); });

  // ---- envios
  function olhar(f, extra) { const e = ext(f.name); if (!f.size) return 'O arquivo está vazio.'; if (f.size > MAXIMO) return `Tem ${Math.round(f.size / MB)} MB. O limite é 600 MB: exporte com qualidade menor.`; if (![...VIDEOS, ...FOTOS, ...DOCS, ...SONS, ...CONVERTE, ...(extra ? EXTRAS : [])].includes(e)) return 'O Exibra recebe vídeo, foto, PDF, PowerPoint, Word, Excel, texto e música.'; return ''; }
  async function converter(f) { const png = ['webp', 'gif', 'avif'].includes(ext(f.name)); let b; try { b = await createImageBitmap(f); } catch { throw new Falha('arquivo', 'Este aparelho não conseguiu converter a foto. Salve em JPG ou PNG.'); } const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); const g = await new Promise((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', .93)); return new File([g], f.name.replace(/\.[^.]+$/, png ? '.png' : '.jpg')); }
  const lugar = (id) => { const p = nuvem.pastas.find((x) => x.id === id); return !p ? 'Todas' : p.nivel === 1 ? p.igreja : `${p.igreja} › ${p.nome}`; }, repetido = (pasta, nome) => nuvem.arquivos.find((a) => a.pasta === pasta && igualN(a.nome) === igualN(nome));
  function juntar(chave, pasta, extra = {}) { const f = arquivos.get(chave), erro = f ? olhar(f, extra.extra) : 'O arquivo não está mais aqui.', e = { id: crypto.randomUUID(), nome: f?.name.normalize('NFC') || chave, pasta, lugar: lugar(pasta), total: f?.size || 0, enviado: 0, estado: erro ? 'erro' : 'fila', erro, fatal: !!erro, veloz: 0, f, ...extra }; fila.push(e); mudou(); trabalhar(); return e; }
  let ocupado = false;
  async function trabalhar() { if (ocupado) return; ocupado = true; try { let e; while ((e = fila.find((x) => x.estado === 'fila')) && cfg.dentro) { try { await mandar(e); } catch (x) { if (e.estado !== 'pausado' && e.estado !== 'cancelado') { if (x instanceof Falha && !x.deRede) { e.estado = 'erro'; e.erro = x.message; e.fatal = x.codigo === 'arquivo'; ouvinte('recado', { texto: `${e.nome}: ${x.message}`, ruim: true }); } else { e.estado = 'esperando'; e.erro = 'A internet caiu. Continua sozinho de onde parou.'; e.vezes = (e.vezes || 0) + 1; setTimeout(() => { if (e.estado === 'esperando') { e.estado = 'fila'; trabalhar(); } }, Math.min(60000, 3000 * e.vezes)); } } } mudou(); } } finally { ocupado = false; } }
  const pedaco = (e, corpo, faixa) => new Promise((ok, nao) => { const x = new XMLHttpRequest(), de = e.enviado; e.x = x; x.open('PUT', e.endereco); x.setRequestHeader('Content-Range', faixa); let t0 = Date.now(); x.upload.onprogress = (p) => { if (!corpo) return; e.enviado = de + p.loaded; e.veloz = p.loaded / Math.max(.2, (Date.now() - t0) / 1000); mudou(); }; x.onload = () => { if (x.status === 308) { const m = /bytes=0-(\d+)/.exec(x.getResponseHeader('Range') || ''); ok({ ate: m ? +m[1] + 1 : 0 }); } else if (x.status === 200 || x.status === 201) ok({ pronto: JSON.parse(x.responseText) }); else if ([404, 410].includes(x.status)) ok({ novo: true }); else nao(new Falha(x.responseText.includes('storageQuotaExceeded') ? 'cheio' : 'google')); }; x.onerror = x.onabort = () => { e.enviado = de; nao(new Falha('rede')); }; x.send(corpo); });
  async function mandar(e) {
    e.estado = 'preparando'; e.erro = ''; mudou(); if (CONVERTE.includes(ext(e.f.name))) { e.f = await converter(e.f); e.nome = e.f.name; e.total = e.f.size; }
    if (!e.endereco) { const r = e.pedido ? await arte('enviar', { pedido: e.pedido, uso: e.uso, nome: e.nome, tamanho: e.total }) : e.material ? await arte('idenviar', { material: e.material, nome: e.nome, tamanho: e.total }) : await midia('enviar', { pasta: e.pasta, nome: e.nome, tamanho: e.total }); Object.assign(e, { endereco: r.endereco, lugar: r.lugar, enviado: 0 }); }
    else { const r = await pedaco(e, null, `bytes */${e.total}`); if (r.novo) { e.endereco = ''; e.enviado = 0; return mandar(e); } if (r.pronto) return terminou(e, r.pronto); e.enviado = r.ate; }
    e.estado = 'enviando'; mudou();
    while (true) { const de = e.enviado, ate = Math.min(e.total, de + 8 * MB), r = await pedaco(e, e.f.slice(de, ate), `bytes ${de}-${ate - 1}/${e.total}`); if (r.novo) { e.endereco = ''; e.enviado = 0; return mandar(e); } if (r.pronto) return terminou(e, r.pronto); e.enviado = r.ate; }
  }
  async function terminou(e, g) {
    if (Number(g.size) !== e.total) { e.endereco = ''; e.enviado = 0; throw new Falha('rede'); } const fim = () => e.pedido ? arte('pronto', { pedido: e.pedido, uso: e.uso, id: g.id }) : e.material ? arte('idpronto', { material: e.material, para: e.para, lote: e.lote, avisar: e.avisar, id: g.id }) : midia('pronto', { id: g.id, troca: e.troca });
    for (let i = 0; ; i++) try { await fim(); break; } catch (x) { if (i >= 3 || !x.deRede) throw x; await espera(1500); }
    e.enviado = e.total; e.estado = 'pronto'; e.f = null; if (e.pedido || e.material) await sincPedidos().catch(() => {}); else { if (e.troca) nuvem.arquivos = nuvem.arquivos.filter((a) => a.id !== e.troca); nuvem.arquivos.push({ id: g.id, nome: g.name || e.nome, pasta: e.pasta, tamanho: e.total, criado: new Date().toISOString() }); if (!fila.some((x) => ['fila', 'preparando', 'enviando', 'esperando'].includes(x.estado))) ouvinte('terminou', 1); } mudou();
  }
  addEventListener('beforeunload', (ev) => { if (fila.some((x) => ['fila', 'preparando', 'enviando', 'esperando'].includes(x.estado))) ev.preventDefault(); });
  const chaveDe = (f) => { let n = f.name || 'arquivo', i = 2; while (arquivos.has(n) && arquivos.get(n) !== f) n = f.name.replace(/(\.[^.]+)?$/, ` (${i++})$1`); arquivos.set(n, f); return n; }, baixa = (u) => { const a = document.createElement('a'); a.href = u; a.rel = 'noreferrer'; document.body.append(a); a.click(); a.remove(); };
  const F = (id) => fila.find((x) => x.id === id), A = (id) => nuvem.arquivos.find((x) => x.id === id), nomeLivre = (p, n) => { const m = /(\.[^.]+)?$/.exec(n)[0], b = n.slice(0, n.length - m.length); let r = n; for (let i = 2; repetido(p, r); i++) r = `${b} (${i})${m}`; return r; };
  const O = {
    retrato: () => { const nl = {}; for (const m of mensagens) if (!m.meu && !m.apagada && m.id > (cfg.lidas[m.sala] || 0)) nl[m.sala] = (nl[m.sala] || 0) + 1; return { eu, dentro: cfg.dentro, nome: cfg.nome, problema, comLogin: true, nuvem, fila: fila.map(({ f, x, ...e }) => e), mensagens, minhaSala: 'p:MIDIA', naoLidas: nl, novaVersao: null, versao: VERSAO, pd, ajustes: { pasta: '', pastaLigada: false, avisarChat: cfg.avisarChat, tema: cfg.tema, iniciar: false, favoritas: cfg.favoritas, avisos: 'Notification' in window ? Notification.permission : 'nao' } }; },
    pronta() {}, login, sairDoChat: sair, entrar: () => { throw new Falha('login', 'No celular a entrada é com usuário e senha. Peça ao administrador.'); }, senha: async (a, n) => { const r = await rpc('exibra_senha', { p_atual: a, p_nova: n }); if (r.erro) throw new Falha(r.erro); await depois(null); },
    olhando: (v) => { olhando = !!v; if (v) acorda(); }, lida: (s) => { const u = mensagens.filter((m) => m.sala === s).at(-1)?.id || 0; if (u > (cfg.lidas[s] || 0)) { cfg.lidas[s] = u; salvar(); } }, falar: async (s, t, c) => { await rpc('exibra_enviar', { p_sala: s, p_texto: t, p_codigo: c }); await sincronizar(); }, apagarMensagem: async (id) => { await rpc('exibra_apagar', { p_id: id }); const m = mensagens.find((x) => x.id === id); if (m) { m.apagada = true; m.texto = ''; } mudou(); },
    listar, historico: () => midia('historico').then((r) => r.envios), escolher: (livre) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = livre ? '' : [...VIDEOS, ...FOTOS, ...CONVERTE, ...DOCS, ...SONS].map((x) => '.' + x).join(',') + ',image/*,video/*'; i.onchange = () => ok([...i.files].map(chaveDe)); i.oncancel = () => ok([]); i.click(); }),
    conferir: (p, l) => l.map((c) => { const f = arquivos.get(c); return { caminho: c, nome: f.name, tamanho: f.size, erro: olhar(f), repetido: !!repetido(p, f.name) }; }), enviar: (p, l, jeito) => { let n = 0; for (const c of l) { const f = arquivos.get(c), la = repetido(p, f.name); if (la && jeito === 'pular') continue; const e = juntar(c, p, { troca: la && jeito === 'trocar' ? la.id : undefined }); if (la && jeito !== 'trocar') e.nome = nomeLivre(p, e.nome); n++; } return n; },
    pausar: (id) => { const e = F(id); e.estado = 'pausado'; e.x?.abort(); mudou(); }, continuar: (id) => { const e = F(id); e.estado = 'fila'; e.erro = ''; mudou(); trabalhar(); }, cancelar: (id) => { const e = F(id); if (!e) return; e.estado = 'cancelado'; e.x?.abort(); fila = fila.filter((x) => x !== e); mudou(); }, limparProntos: () => { fila = fila.filter((e) => e.estado !== 'pronto' && !e.fatal); mudou(); },
    apagar: async (id) => { await midia('apagar', { id }); const a = A(id); nuvem.arquivos = nuvem.arquivos.filter((x) => x.id !== id); mudou(); return a; }, restaurar: async (a) => { await midia('restaurar', { id: a.id }); nuvem.arquivos.push(a); mudou(); }, renomear: async (id, nome) => { const r = await midia('renomear', { id, nome }); A(id).nome = r.nome; mudou(); }, mover: async (id, pasta) => { await midia('mover', { id, pasta }); A(id).pasta = pasta; mudou(); }, criarPasta: async (igreja, nome) => { const r = await midia('pasta', { igreja, nome }); await listar(); return r; }, baixar: (id) => baixa(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`),
    pedCriar: (d) => depois(rpc('exibra_ped_criar', { p_dados: d })), pedMudar: (n, a, d) => depois(rpc('exibra_ped_mudar', { p_id: n, p_acao: a, p_dados: d || {} })), pedFalas: (n) => rpc('exibra_ped_falas', { p_id: n }), pedFalar: (n, t, c) => depois(rpc('exibra_ped_falar', { p_id: n, p_texto: t, p_codigo: c })), pedLinks: (n, l) => arte('links', { pedido: n, arquivos: l }).then((r) => r.links), pedAprovar: (n, v) => depois(arte('aprovar', { pedido: n, versao: v })), pedTirar: (n, a) => depois(arte('tirar', { pedido: n, arquivo: a })), pedBaixar: async (n, a) => baixa((await arte('baixar', { pedido: n, arquivo: a })).endereco),
    pedArquivos: (n, uso, l) => l.flatMap((c) => { const ex = uso === 'redes', erro = olhar(arquivos.get(c), ex); if (erro) return [{ nome: c, erro }]; juntar(c, '', { pedido: n, uso, extra: ex, lugar: 'Pedido ' + n }); return []; }), avisosLidos: (ate, ped) => depois(rpc('exibra_avisos_lidos', { p_ate: ate, p_pedido: ped === 0 || ped ? ped : null })), pessoas: () => rpc('exibra_pessoas'), pessoaSalvar: (d) => depois(rpc('exibra_pessoa_salvar', { p_dados: d })),
    identidade: async () => { const r = await rpc('exibra_identidade'), ag = Date.now(), falta = r.materiais.flatMap((m) => m.arquivos.map((a) => [m.id, a.id])).filter(([, a]) => !(capas.get(a)?.ate > ag)); if (falta.length) try { const { links } = await arte('idlinks', { itens: falta.slice(0, 200) }); for (const [k, u] of Object.entries(links)) capas.set(k, { u, ate: ag + 9e6 }); } catch { /* sem capas */ } for (const m of r.materiais) for (const a of m.arquivos) { const c = capas.get(a.id)?.u; a.capa = !c || /\.(zip|ttf|otf|cdr|eps)$/i.test(a.nome) ? '' : /\.svg$/i.test(a.nome) ? c : c + '&capa=1'; } return r; },
    idSalvar: async (d) => { const id = await rpc('exibra_id_salvar', { p_dados: { id: d.id || undefined, nome: d.nome, cat: d.cat, nota: d.nota } }), ruins = []; for (const [para, l] of Object.entries(d.novos || {})) { const lote = crypto.randomUUID(); for (const c of l) { const e = juntar(c, '', { material: id, para, lote, avisar: !!d.avisar, extra: true, lugar: 'Identidade' }); if (e.estado === 'erro') ruins.push(`${e.nome}: ${e.erro}`); } } return { id, ruins }; },
    idTirar: (m) => rpc('exibra_id_tirar', { p_id: m }), idHistorico: (m) => rpc('exibra_id_historico', { p_id: m }), igrejaSalvar: (n, c) => rpc('exibra_igreja_salvar', { p_nome: n, p_cor: c }), idBaixar: async (m, a) => baixa((await arte('idbaixar', { material: m, arquivo: a })).endereco), idLink: async (m, l) => { const r = []; for (const a of l) r.push((await arte('idlink', { material: m, arquivo: a })).endereco); return r.join('\n'); },
    copiar: (t) => navigator.clipboard.writeText(t), whats: (n, t) => baixaFora(`https://wa.me/${String(n).replace(/\D/g, '')}?text=${encodeURIComponent(String(t).slice(0, 1500))}`),
    ajustar: async (n, v) => { if (n === 'tema') { cfg.tema = v; corDaBarra(); } else if (n === 'favorita') { const k = cfg.favoritas.indexOf(v); if (k >= 0) cfg.favoritas.splice(k, 1); else cfg.favoritas.push(v); } else if (n === 'avisos') { if (!('Notification' in window)) throw new Falha('x', 'Para receber avisos no iPhone, toque em Compartilhar › Adicionar à Tela de Início e abra por lá.'); if (await Notification.requestPermission() !== 'granted') throw new Falha('x', 'O aparelho bloqueou os avisos. Libere nas configurações do navegador.'); } salvar(); },
  };
  const baixaFora = (u) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noreferrer'; document.body.append(a); a.click(); a.remove(); }, corDaBarra = () => { document.querySelector('meta[name=theme-color]').content = cfg.tema === 'claro' ? '#E4ECFB' : cfg.tema === 'grafite' ? '#191C24' : '#0A1740'; };
  const cena = document.querySelector('#abertura'); let foi = false; const acabou = () => { if (foi) return; foi = true; cena.classList.add('fim'); setTimeout(() => cena.remove(), 400); }; let carregou = false, entrou = false; const ve = () => { if (carregou && entrou) acabou(); }; const pula = () => { cena.classList.add('pulou'); entrou = true; ve(); }; cena.addEventListener('pointerdown', pula); setTimeout(() => { entrou = true; ve(); }, 2200); setTimeout(acabou, 9000);
  window.exibra = { abriu: () => { carregou = true; ve(); }, web: true, mac: false, ouvir: (f) => { ouvinte = f; }, caminho: chaveDe, pedir: async (o, ...a) => { if (!Object.hasOwn(O, o)) throw new Error('Isso só funciona no programa do computador.'); return O[o](...a); } };
  corDaBarra(); rodar(); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

// Pedidos de arte: painel, kanban, calendário, artes do departamento e usuários. Usa as peças de ui.js.
const ETAPAS = [['nova', 'Nova solicitação', '#38BDF8'], ['producao', 'Em produção', '#6B8CFF'], ['aguardando', 'Aguardando informação', '#F5B83D'], ['aprovacao', 'Em aprovação', '#B07CFF'], ['revisao', 'Revisão solicitada', '#FF7A7A'], ['publicar', 'Para publicar', '#FF8AD1'], ['concluido', 'Concluído', '#4ADE9C']];
const ETAPA = Object.fromEntries([...ETAPAS, ['cancelado', 'Cancelado', '#94A3B8']].map((e) => [e[0], { nome: e[1], cor: e[2] }]));
const TIPOS = [['telao', 'Banner para telão'], ['feed', 'Post de feed'], ['story', 'Story'], ['background', 'Background'], ['video', 'Vídeo animado'], ['impresso', 'Impresso'], ['outro', 'Outro']], TIPO = { ...Object.fromEntries(TIPOS), identidade: 'Identidade visual' };
let semUsuario = false, filtro = { igreja: '', depto: '', resp: '', tipo: '', texto: '', meus: false }, modoPed = 'kanban', cal = { modo: 'mes', dia: null, prazos: true, eventos: true, marcado: null }, aberto = null, pessoas = null, trocando = false;

const eu = () => S.pd.pessoa || {}, souLider = () => S.eu?.papel === 'lider', souAdm = () => eu().papel === 'adm', souEquipe = () => !souLider();
const quemSou = () => souLider() ? `${eu().dep_nome || ''} · ${eu().igreja || ''}` : souAdm() ? 'Administração' : 'Equipe de mídia';
const depto = (id) => S.pd.deptos.find((d) => d.id === id) || { nome: 'Departamento', igreja: '' }, nomeDepto = (id) => { const d = depto(id); return `${d.nome} · ${d.igreja}`; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, deIso = (t) => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d); }, hoje = () => iso(new Date());
const somaDias = (t, n) => { const d = deIso(t); d.setDate(d.getDate() + n); return iso(d); }, faltam = (t) => Math.round((deIso(t) - deIso(hoje())) / 864e5);
const dm = (t) => deIso(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), diaLongo = (t) => { const x = deIso(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return x[0].toUpperCase() + x.slice(1); };
const viva = (p) => !['concluido', 'cancelado'].includes(p.etapa), fazendo = (p) => ['nova', 'producao', 'aguardando', 'aprovacao', 'revisao'].includes(p.etapa), atrasado = (p) => fazendo(p) && p.prazo < hoje();
const prazoTexto = (p) => { if (!fazendo(p)) return dm(p.prazo); const n = faltam(p.prazo); return n < 0 ? `${-n === 1 ? '1 dia' : -n + ' dias'} de atraso` : n === 0 ? 'Entrega hoje' : n === 1 ? 'Entrega amanhã' : `Entrega ${dm(p.prazo)}`; };
const etiqueta = (e) => el('span', { class: 'etq', style: `--cor:${ETAPA[e].cor}` }, ETAPA[e].nome);
const inicial = (n) => el('span', { class: 'bola', title: n, style: `--h:${[...String(n)].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360}` }, String(n).split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase());
const minhaVez = (p) => p.fechado ? false : souLider() ? ['aprovacao', 'aguardando'].includes(p.etapa) : (p.responsavel === eu().id && ['nova', 'producao', 'revisao'].includes(p.etapa)) || (p.etapa === 'publicar' && (p.publicador === eu().id || (!p.publicador && eu().posta)));

function itensDoMenu(n, er) {
  const nov = (S.pd.avisos || []).filter((a) => !a.lido && a.pedido).length;
  if (souLider()) return [['painel', 'Painel'], ['pedidos', 'Pedidos', nov], ['calendario', 'Calendário'], ['artes', 'Minhas artes'], ['identidade', 'Identidade'], ['chat', 'Chat', n], ['ajustes', 'Ajustes', S.novaVersao ? 1 : 0, 'fim']];
  return [['painel', 'Painel'], ['pedidos', 'Pedidos', nov], ['calendario', 'Calendário'], ['midias', 'Mídias'], ['envios', 'Envios', er], ['identidade', 'Identidade'], ['chat', 'Chat', n], souAdm() && ['usuarios', 'Usuários'], ['ajustes', 'Ajustes', S.novaVersao ? 1 : 0, 'fim']].filter(Boolean);
}
function salasDoChat() {
  const q = S.naoLidas;
  if (souLider()) return eu().depto ? [['d:' + eu().depto, 'Equipe de mídia', 'Só o seu departamento e a mídia', q['d:' + eu().depto]]] : [];
  return [['todas', 'Todas as congregações', 'Todo mundo lê', q.todas], [S.minhaSala, 'Sede e suporte', 'Só a mídia, a Sede e o dono', q[S.minhaSala]], ...S.pd.deptos.map((d) => ['d:' + d.id, d.nome, d.igreja, q['d:' + d.id]])];
}
function depoisDeAtualizar() {
  const s = $('#sino'), n = (S.pd.avisos || []).filter((a) => !a.lido).length; s.hidden = !S.eu?.aprovado;
  if (s.dataset.n !== String(n)) { s.dataset.n = n; s.replaceChildren(ic('sino'), ...(n ? [el('span', { class: 'num' }, n > 99 ? '99+' : n)] : [])); s.setAttribute('aria-label', n ? `Avisos, ${n} novos` : 'Avisos'); }
  s.onclick = abrirAvisos;
  const l = $('#luz'), claro = S.ajustes.tema === 'claro'; l.hidden = false; if (l.dataset.t !== S.ajustes.tema) { l.dataset.t = S.ajustes.tema; l.replaceChildren(ic(claro ? 'lua' : 'sol')); l.title = claro ? 'Usar o vidro escuro' : 'Usar o vidro claro'; l.setAttribute('aria-label', l.title); l.onclick = () => P('ajustar', 'tema', claro ? 'vidro' : 'claro').then(atualizar); }
  if (aberto) aberto.atualizar();
  if (S.eu?.aprovado && S.pd.pessoa?.trocar && !trocando && !$('#caixa').open) trocarSenha(true);
}
function abrirAvisos() {
  if ($('.avisos')) return fecharAvisos();
  const l = S.pd.avisos || [], cx = el('div', { class: 'avisos vidro', role: 'dialog', 'aria-label': 'Avisos' }, el('div', { class: 'tit' }, el('b', {}, 'Avisos'), l.some((a) => !a.lido) ? el('button', { class: 'lig', onclick: tenta(async () => { await P('avisosLidos', l[0].id); fecharAvisos(); }) }, 'Marcar tudo como lido') : null),
    el('div', { class: 'lst' }, l.length ? l.map((a) => el('button', { class: a.lido ? '' : 'novo-av', onclick: () => { fecharAvisos(); if (!a.lido) P('avisosLidos', a.id, a.pedido || 0).catch(() => {}); if (a.pedido) { ir('pedidos'); abrirPedido(a.pedido); } else if (/Identidade/.test(a.titulo)) ir('identidade'); } }, el('b', {}, a.titulo), a.texto ? el('span', {}, a.texto) : null, el('small', {}, `${dia(a.criado)}, ${hora(a.criado)}`))) : el('p', { class: 'fraco' }, 'Nenhum aviso ainda.')));
  document.body.append(cx); setTimeout(() => addEventListener('pointerdown', foraAvisos, true)); addEventListener('keydown', escAvisos);
}
const fecharAvisos = () => { $('.avisos')?.remove(); removeEventListener('pointerdown', foraAvisos, true); removeEventListener('keydown', escAvisos); };
function foraAvisos(e) { if (!e.target.closest('.avisos,#sino')) fecharAvisos(); } function escAvisos(e) { if (e.key === 'Escape') fecharAvisos(); }

// ------------------------------------------------------------------ entrada
function entradaComSenha() {
  const u = el('input', { class: 'c', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, maxLength: 40 }), s = el('input', { class: 'c', type: 'password', maxLength: 72 }), er = el('p', { class: 'errado', role: 'alert' });
  const b = bt('Entrar', async () => { b.disabled = true; er.textContent = ''; try { await P('login', u.value, s.value); pagina = 'painel'; await atualizar(); } catch (e) { er.textContent = e.message; s.select(); } b.disabled = false; }, 'p');
  for (const i of [u, s]) i.addEventListener('keydown', (e) => { if (e.key === 'Enter') b.click(); });
  const ex = (c, t, d) => el('div', { class: 'vidro' }, el('i', { style: 'background:' + c }), el('span', {}, el('b', {}, t), el('small', {}, d)));
  $('#pagina').append(el('div', { class: 'porta' }, el('div', { class: 'fala-g', 'aria-hidden': 'true' }, el('h1', {}, 'Peça a arte.', el('br'), 'Aprove daqui.'), el('p', {}, 'Os departamentos pedem, a mídia faz e a arte aprovada chega sozinha ao telão da igreja.'), el('div', { class: 'cartoes' }, ex('#38BDF8', 'Nova solicitação', 'O departamento diz o que precisa e para quando'), ex('#B07CFF', 'Arte pronta para aprovar', 'Você vê, aprova ou pede revisão'), ex('#4ADE9C', 'Aprovada', 'Telão na igreja, redes sociais para baixar'))), el('div', { class: 'entrada vidro' }, el('img', { class: 'cad', src: 'img/m-cofre.png', alt: '' }), el('h1', {}, 'Exibra Mídias'), el('p', { class: 'fraco' }, 'Entre com o usuário e a senha que o administrador criou para você.'), el('label', {}, 'Usuário', u), el('label', {}, 'Senha', s), er, b, X.web ? null : el('button', { class: 'lig', onclick: () => { semUsuario = true; montado = ''; desenhar(); } }, 'Sou da equipe de mídia e ainda não tenho usuário')))); u.focus();
}
async function trocarSenha(obrigado) {
  trocando = true;
  const a = el('input', { class: 'c', type: 'password' }), n = el('input', { class: 'c', type: 'password', maxLength: 72 }), r = el('input', { class: 'c', type: 'password', maxLength: 72 }), er = el('p', { class: 'errado', role: 'alert' });
  const b = bt('Salvar a senha', async () => { er.textContent = ''; if (n.value !== r.value) { er.textContent = 'As duas senhas novas não são iguais.'; return; } b.disabled = true; try { await P('senha', a.value, n.value); $('#caixa').close(); recado('Senha trocada'); } catch (e) { er.textContent = e.message; } b.disabled = false; }, 'p');
  await caixa(obrigado ? 'Escolha a sua senha' : 'Trocar a senha', [el('p', {}, obrigado ? 'A senha que você recebeu é provisória. Crie uma que só você saiba.' : 'Os outros aparelhos em que você entrou vão pedir a senha nova.'), el('label', { class: 'campo' }, obrigado ? 'Senha que você recebeu' : 'Senha atual', a), el('label', { class: 'campo' }, 'Senha nova (pelo menos 8 letras ou números)', n), el('label', { class: 'campo' }, 'Repita a senha nova', r), er], [[obrigado ? 'Depois' : 'Cancelar', null], [b]]);
  if (!obrigado) trocando = false;
}

// ------------------------------------------------------------------ painel
const cab = (img, t, d, ...c) => el('div', { class: 'cab2' }, el('img', { src: `img/m-${img}.png`, alt: '' }), el('div', {}, el('h1', {}, t), el('p', { class: 'fraco' }, d)), ...c);
function vPainel(novo) {
  const ps = S.pd.pedidos, k = JSON.stringify([S.pd.marca, hoje(), S.eu?.papel]), f = $('.folha'); if (!novo && f?.dataset.k === k) return; const rol = f?.scrollTop || 0;
  const mes = hoje().slice(0, 7), conta = (e) => ps.filter((p) => p.etapa === e).length;
  const nums = [...ETAPAS.slice(0, 6).map(([e, n, c]) => [e, n, c, conta(e)]), ['concluido', 'Concluídas neste mês', ETAPA.concluido.cor, ps.filter((p) => p.etapa === 'concluido' && String(p.fim || p.prazo).slice(0, 7) === mes).length]];
  const vez = ps.filter(minhaVez), prox = ps.filter((p) => fazendo(p) && faltam(p.prazo) <= 7).sort((a, b) => a.prazo.localeCompare(b.prazo)).slice(0, 8);
  const porDep = new Map(); for (const p of ps) if (viva(p)) { const x = porDep.get(p.depto) || { n: 0, e: {} }; x.n++; x.e[p.etapa] = (x.e[p.etapa] || 0) + 1; porDep.set(p.depto, x); }
  const deps = [...porDep].sort((a, b) => b[1].n - a[1].n), maior = Math.max(1, ...deps.map((d) => d[1].n));
  const carga = souLider() ? [] : S.pd.equipe.filter((x) => x.papel !== 'lider').map((x) => ({ x, n: ps.filter((p) => p.responsavel === x.id && fazendo(p) && p.etapa !== 'aprovacao').length, a: ps.filter((p) => p.responsavel === x.id && atrasado(p)).length })).sort((a, b) => b.n - a.n), semResp = ps.filter((p) => !p.fechado && !p.responsavel && fazendo(p)).length;
  const linhaPed = (p) => el('button', { class: 'lp', onclick: () => abrirPedido(p.id) }, el('i', { style: `background:${ETAPA[p.etapa].cor}` }), el('span', {}, el('b', {}, p.fechado ? depto(p.depto).nome : p.titulo), el('small', {}, p.fechado ? `${depto(p.depto).igreja} · ${ETAPA[p.etapa].nome}` : `${nomeDepto(p.depto)} · ${ETAPA[p.etapa].nome}`)), el('em', { class: atrasado(p) ? 'tarde' : '' }, prazoTexto(p)));
  const cx = (t, ...c) => el('section', { class: 'bloco vidro' }, el('h2', {}, t), ...c);
  const n = el('div', { class: 'folha larga' }, el('div', {}, cab('painel', `Olá, ${String(S.nome).split(' ')[0]}!`, `${quemSou()} · ${new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}`, bt('Pedir arte', () => novoPedido(), 'p gr', 'mais')),
    el('div', { class: 'nums' }, nums.map(([e, t, c, q]) => el('button', { class: 'numero vidro', style: `--cor:${c}`, onclick: () => { ir('pedidos'); setTimeout(() => $(`.col[data-e="${e}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }), 50); } }, el('b', {}, q), el('span', {}, t)))),
    el('div', { class: 'duas' }, cx(souLider() ? 'Precisa de você' : 'Sua vez', vez.length ? vez.map(linhaPed) : el('p', { class: 'fraco' }, souLider() ? 'Nada esperando por você agora.' : 'Nenhum pedido com você agora.'), !souLider() && semResp ? el('p', { class: 'nota' }, semResp === 1 ? '1 pedido ainda está sem responsável.' : `${semResp} pedidos ainda estão sem responsável.`) : null), cx('Entregas dos próximos 7 dias', prox.length ? prox.map(linhaPed) : el('p', { class: 'fraco' }, 'Nenhuma entrega nesta semana.'))),
    el('div', { class: 'duas' }, cx('Pedidos por departamento', deps.length ? deps.map(([d, x]) => el('div', { class: 'faixa', title: ETAPAS.filter((e) => x.e[e[0]]).map((e) => `${e[1]}: ${x.e[e[0]]}`).join('\n') }, el('span', {}, depto(d).nome, el('small', {}, depto(d).igreja)), el('div', { class: 'trilho' }, el('div', { style: `width:${x.n / maior * 100}%` }, ETAPAS.filter((e) => x.e[e[0]]).map((e) => el('i', { style: `flex:${x.e[e[0]]};background:${e[2]}` })))), el('b', {}, x.n))) : el('p', { class: 'fraco' }, 'Nenhum pedido aberto.')),
      souLider() ? cx('Como funciona', el('ol', { class: 'passos' }, ['Você pede a arte e diz para quando precisa.', 'A mídia faz e manda aqui para você ver.', 'Você aprova ou pede revisão.', 'Aprovou: a arte do telão vai para o computador da igreja, e a das redes sociais abre para baixar.'].map((t) => el('li', {}, t)))) : cx('Quem está com o quê', carga.length ? carga.map(({ x, n: q, a }) => el('div', { class: 'gente' }, inicial(x.nome), el('span', {}, x.nome), a ? el('em', { class: 'tarde' }, a === 1 ? '1 atrasado' : `${a} atrasados`) : null, el('b', {}, q === 1 ? '1 pedido' : `${q} pedidos`))) : el('p', { class: 'fraco' }, 'Crie os usuários da equipe em Usuários.')))));
  n.dataset.k = k; if (f) f.replaceWith(n); else $('#pagina').append(n); n.scrollTop = rol;
}

// ------------------------------------------------------------------ filtros (kanban e calendário)
function filtrados() {
  const t = igual(filtro.texto.trim());
  return S.pd.pedidos.filter((p) => p.etapa !== 'cancelado' && (!filtro.igreja || depto(p.depto).igreja === filtro.igreja) && (!filtro.depto || p.depto === filtro.depto) && (!filtro.resp || (filtro.resp === '-' ? !p.fechado && !p.responsavel : p.responsavel === filtro.resp)) && (!filtro.tipo || p.tipos?.includes(filtro.tipo)) && (!filtro.meus || (souLider() ? !p.fechado : p.responsavel === eu().id || p.publicador === eu().id)) && (!t || igual([p.titulo, p.tema, p.referencia, nomeDepto(p.depto), p.id].join(' ')).includes(t)));
}
function barraFiltros(cont, extra) {
  const igs = [...new Set(S.pd.deptos.map((d) => d.igreja))].sort((a, b) => a.localeCompare(b, 'pt', { numeric: true })), deps = S.pd.deptos.filter((d) => !filtro.igreja || d.igreja === filtro.igreja);
  if (filtro.depto && !deps.some((d) => d.id === filtro.depto)) filtro.depto = '';
  const k = JSON.stringify([filtro.igreja, igs, deps, S.pd.equipe.map((x) => x.nome), filtro.meus]); if (cont.dataset.k === k) return; cont.dataset.k = k;
  const sel = (n, campo, ops) => { const s = el('select', { class: 'b', 'aria-label': n, onchange: () => { filtro[campo] = s.value; desenhar(); } }, [['', n], ...ops].map(([v, t]) => el('option', { value: v, selected: filtro[campo] === v }, t))); return s; };
  const b = el('input', { class: 'c', type: 'search', placeholder: 'Procurar pedido', 'aria-label': 'Procurar pedido', value: filtro.texto, oninput: () => { filtro.texto = b.value; desenhar(); } });
  cont.replaceChildren(b, sel('Todas as congregações', 'igreja', igs.map((i) => [i, i])), sel('Todos os departamentos', 'depto', deps.map((d) => [d.id, filtro.igreja ? d.nome : `${d.nome} (${d.igreja})`])), souLider() ? '' : sel('Todos os responsáveis', 'resp', [['-', 'Sem responsável'], ...S.pd.equipe.filter((x) => x.papel !== 'lider').map((x) => [x.id, x.nome])]), sel('Todos os tipos', 'tipo', TIPOS),
    el('button', { class: 'b' + (filtro.meus ? ' p' : ''), 'aria-pressed': String(filtro.meus), onclick: () => { filtro.meus = !filtro.meus; desenhar(); } }, souLider() ? 'Só do meu departamento' : 'Só os meus'), ...(extra || []));
}

// ------------------------------------------------------------------ kanban
function vPedidos(novo) {
  if (novo) {
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Ver como' }, [['kanban', 'Kanban'], ['lista', 'Lista']].map(([v, t]) => el('button', { 'data-m': v, onclick: () => { modoPed = v; montado = ''; desenhar(); } }, t)));
    $('#pagina').append(el('section', { class: 'cheia' }, cab('pedidos', 'Pedidos', souLider() ? 'Os do seu departamento abrem por inteiro. Dos outros, você vê a etapa e o prazo.' : 'Arraste o cartão para mudar de etapa. Clique para abrir.', seg, bt('Pedir arte', () => novoPedido(), 'p gr', 'mais')), el('div', { class: 'filtros2' }), modoPed === 'kanban' ? el('div', { class: 'kanban' }, ETAPAS.map(([e, n, c]) => coluna(e, n, c))) : el('div', { class: 'tabela vidro' })));
  }
  for (const b of document.querySelectorAll('.cab2 .seg button')) b.setAttribute('aria-pressed', String(b.dataset.m === modoPed));
  barraFiltros($('.filtros2'));
  const ps = filtrados(), lim = somaDias(hoje(), -45);
  if (modoPed === 'kanban') for (const [e] of ETAPAS) {
    const c = $(`.col[data-e="${e}"]`); let l = ps.filter((p) => p.etapa === e); if (e === 'concluido') l = l.filter((p) => String(p.fim || p.prazo).slice(0, 10) >= lim).sort((a, b) => String(b.fim || b.prazo).localeCompare(String(a.fim || a.prazo)));
    $('.qt', c).textContent = l.length; lista($('.pilha', c), l.slice(0, 80), (p) => p.id, (p) => JSON.stringify([p, hoje()]), cartaoPedido); $('.sem', c).hidden = l.length > 0;
  } else {
    const l = ps.sort((a, b) => viva(b) - viva(a) || a.prazo.localeCompare(b.prazo));
    $('.tabela').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ['Pedido', 'Departamento', 'Etapa', 'Responsável', 'Evento', 'Entrega'].map((t) => el('th', {}, t)))), el('tbody', {}, l.slice(0, 400).map((p) => el('tr', { tabIndex: 0, onclick: () => abrirPedido(p.id), onkeydown: (e) => { if (e.key === 'Enter') abrirPedido(p.id); } }, el('td', {}, el('b', {}, p.fechado ? 'Pedido de outro departamento' : p.titulo)), el('td', {}, nomeDepto(p.depto)), el('td', {}, etiqueta(p.etapa)), el('td', {}, p.resp_nome || ''), el('td', {}, p.evento ? dm(p.evento) : ''), el('td', { class: atrasado(p) ? 'tarde' : '' }, prazoTexto(p)))))), l.length ? '' : el('p', { class: 'fraco', style: 'padding:24px' }, 'Nenhum pedido com esses filtros.'));
  }
}
function coluna(e, n, c) {
  const x = el('section', { class: 'col', 'data-e': e, style: `--cor:${c}` }, el('header', {}, el('i', {}), el('b', {}, n), el('span', { class: 'qt' })), el('div', { class: 'pilha' }), el('p', { class: 'sem' }, { nova: 'Nenhum pedido novo', publicar: 'Nada para postar' }[e] || 'Vazio'));
  x.addEventListener('dragover', (ev) => { if (!arrastado || arrastado.etapa === e) return; ev.preventDefault(); x.classList.add('sobre'); }); x.addEventListener('dragleave', (ev) => { if (!x.contains(ev.relatedTarget)) x.classList.remove('sobre'); });
  x.addEventListener('drop', (ev) => { x.classList.remove('sobre'); if (!arrastado) return; ev.preventDefault(); const p = arrastado; arrastado = null; mudarEtapa(p, e); });
  return x;
}
let arrastado = null;
function cartaoPedido(p) {
  if (p.fechado) return el('div', { class: 'cartao fechado', title: 'Só o departamento que pediu e a mídia abrem este pedido.' }, el('div', { class: 'l1' }, ic('cadeado'), el('b', {}, depto(p.depto).nome)), el('small', {}, depto(p.depto).igreja), el('div', { class: 'pe' }, el('span', { class: atrasado(p) ? 'tarde' : '' }, prazoTexto(p))));
  const arr = !souLider() && p.etapa !== 'concluido', artes = p.arquivos.filter((a) => a.uso !== 'referencia').length;
  return el('button', { class: 'cartao' + (minhaVez(p) ? ' vez' : ''), draggable: arr, onclick: () => abrirPedido(p.id), ondragstart: (e) => { arrastado = p; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.titulo); }, ondragend: () => { arrastado = null; } },
    p.urgente ? el('span', { class: 'urg' }, 'Urgente') : null, el('b', { class: 'ti' }, p.titulo), el('small', {}, nomeDepto(p.depto)), el('div', { class: 'tps' }, p.tipos.map((t) => el('span', {}, TIPO[t]))),
    el('div', { class: 'pe' }, el('span', { class: atrasado(p) ? 'tarde' : fazendo(p) && faltam(p.prazo) <= 2 ? 'perto' : '' }, prazoTexto(p)), el('span', { class: 'dir' }, artes ? el('span', { title: 'Artes' }, ic('foto'), artes) : null, p.falas ? el('span', { title: 'Mensagens' }, ic('chat'), p.falas) : null, p.etapa === 'publicar' ? (p.pub_nome ? inicial(p.pub_nome) : null) : p.resp_nome ? inicial(p.resp_nome) : null)));
}
async function motivo(titulo, dica, botao) { const t = el('textarea', { class: 'c', rows: 4, maxLength: 1500, 'aria-label': titulo }); const r = caixa(titulo, [el('p', {}, dica), t], [['Cancelar', null], [botao, () => t.value.trim(), 'p']]); t.focus(); const v = await r; if (v === '') { recado('Escreva o que falta ou o que precisa mudar.', { ruim: true }); return null; } return v; }
const mudar = (p, a, d) => P('pedMudar', p.id, a, d);
/** Arrastou o cartão: só o que faz sentido no fluxo. */
const mudarEtapa = (p, e) => tenta(irPara)(p, e);
async function irPara(p, e) {
  if (e === 'producao') { if (p.etapa === 'aprovacao' && !await confirmar('Voltar para produção?', 'O departamento deixa de ver a arte até você mandar de novo.', 'Voltar')) return; return mudar(p, 'etapa', { etapa: 'producao' }); }
  if (e === 'nova' && ['producao', 'aguardando'].includes(p.etapa)) return mudar(p, 'etapa', { etapa: 'nova' });
  if (e === 'aguardando' && p.etapa !== 'publicar') { const t = await motivo('O que está faltando?', `${nomeDepto(p.depto)} recebe um aviso com este texto.`, 'Pedir a informação'); if (t) await mudar(p, 'etapa', { etapa: 'aguardando', texto: t }); return; }
  if (e === 'aprovacao' && p.etapa !== 'publicar') { if (!p.arquivos.some((a) => a.uso !== 'referencia' && a.estado === 'rascunho')) { recado('Coloque a arte no pedido antes de mandar para aprovação.', { ruim: true }); abrirPedido(p.id); return; } return mandarAprovar(p); }
  if (e === 'concluido' && p.etapa === 'publicar') { if (await confirmar('Já publicou?', 'O departamento recebe um aviso.', 'Já publiquei')) await mudar(p, 'publicado'); return; }
  recado(e === 'revisao' ? 'Quem pede revisão é o departamento.' : e === 'publicar' || e === 'concluido' ? 'O pedido passa por aqui sozinho quando o departamento aprova.' : 'O pedido não pode ir para essa etapa agora.', { ruim: true });
}
const confirmar = (t, d, b) => caixa(t, el('p', {}, d), [['Cancelar', false], [b, true, 'p']]);
async function mandarAprovar(p) { const n = p.arquivos.filter((a) => a.uso !== 'referencia' && a.estado === 'rascunho'); if (await confirmar('Mandar para aprovação?', `${n.length === 1 ? 'Vai 1 arte' : `Vão ${n.length} artes`} para ${nomeDepto(p.depto)} ver.`, 'Mandar')) { await mudar(p, 'aprovacao'); recado('Enviado para aprovação'); } }

// ------------------------------------------------------------------ formulário do pedido
async function novoPedido(prazo, ped) {
  const v = ped || { tipos: [], prazo: prazo || '', urgente: false }, c = (n, x, a = {}) => el('input', { class: 'c', name: n, value: x || '', ...a }), area = (n, x, l, dica) => { const t = el('textarea', { class: 'c', name: n, rows: l, maxLength: 2000, placeholder: dica || '' }); t.value = x || ''; return t; }, rot = (t, i, cl) => el('label', { class: 'campo ' + (cl || '') }, t, i);
  let depSel = null; const er = el('p', { class: 'errado', role: 'alert' });
  if (!ped && souEquipe()) { const ps = igrejas().filter((i) => partes(i.id).length); depSel = el('select', { class: 'c' }, el('option', { value: '' }, 'Escolha'), ps.map((i) => el('optgroup', { label: i.nome }, partes(i.id).filter((d) => !/^background/i.test(d.nome.replace(/ /g, ''))).map((d) => el('option', { value: d.id }, `${d.nome} (${i.nome})`))))); }
  const tipos = el('div', { class: 'opcoes' }, TIPOS.map(([k, t]) => { const i = el('input', { type: 'checkbox', value: k, checked: v.tipos.includes(k) }); return el('label', {}, i, el('span', {}, t)); }));
  const refs = []; const lr = el('span', { class: 'fraco' }), pick = bt('Anexar foto ou exemplo', tenta(async () => { refs.push(...await P('escolher')); lr.textContent = refs.length ? refs.map((r) => r.split(/[\\/]/).pop()).join(', ') : ''; }), '', 'foto');
  const urg = el('input', { type: 'checkbox', checked: v.urgente }), f = el('form', { class: 'formu', onsubmit: (e) => e.preventDefault() }, depSel ? rot('Departamento', depSel, 'todo') : null, el('div', { class: 'campo todo' }, 'O que você precisa? Pode marcar mais de um.', tipos),
    rot('Nome do evento ou da arte', c('titulo', v.titulo, { maxLength: 120 }), 'todo'), rot('Para quando precisa da arte', c('prazo', v.prazo, { type: 'date', min: ped ? undefined : hoje() })), rot('Data do evento', c('evento', v.evento, { type: 'date' })), rot('Horário', c('hora', v.hora, { type: 'time' })), rot('Tema', c('tema', v.tema, { maxLength: 200 })), rot('Referência bíblica', c('referencia', v.referencia, { maxLength: 200, placeholder: 'Salmo 125:1' }), 'dois'),
    rot('Texto que precisa aparecer na arte', area('texto', v.texto, 3, 'Pregador, cantor, local, valor…'), 'todo'), rot('Estilo e cores', area('estilo', v.estilo, 2)), rot('Observações', area('obs', v.obs, 2), 'dois'), el('div', { class: 'campo todo linha-op' }, el('label', { class: 'marcar' }, urg, 'É urgente'), ped ? null : pick, lr), er);
  const b = bt(ped ? 'Salvar' : 'Enviar o pedido', async () => {
    const d = Object.fromEntries([...f.elements].filter((x) => x.name).map((x) => [x.name, x.value.trim()])); d.tipos = [...tipos.querySelectorAll(':checked')].map((x) => x.value); d.urgente = urg.checked; er.textContent = '';
    if (depSel) { const p = pastaDe(depSel.value); if (!p) { er.textContent = 'Escolha a congregação e o departamento.'; return; } Object.assign(d, { pasta: p.id, igreja: p.igreja, dep_nome: p.nome }); }
    if (!d.tipos.length) { er.textContent = 'Marque o que você precisa.'; return; }
    b.disabled = true;
    try {
      if (ped) { await P('pedMudar', ped.id, 'editar', d); $('#caixa').close('ok'); recado('Pedido alterado'); return; }
      const id = await P('pedCriar', d); $('#caixa').close('ok');
      if (refs.length) { const ru = (await P('pedArquivos', id, 'referencia', refs)).map((x) => `${x.nome}: ${x.erro}`); if (ru.length) recado(ru[0], { ruim: true }); }
      recado('Pedido enviado. A mídia já foi avisada.', { botao: 'Abrir', fazer: () => abrirPedido(id) });
    } catch (e) { er.textContent = e.message; er.scrollIntoView({ block: 'nearest' }); } finally { b.disabled = false; }
  }, 'p');
  const volta = ped && aberto ? ped.id : null; if (volta) aberto = null;
  await caixa(ped ? 'Alterar o pedido' : 'Pedir arte', f, [['Cancelar', null], [b]], 'forma'); if (volta) abrirPedido(volta);
}

// ------------------------------------------------------------------ pedido aberto
async function abrirPedido(id) {
  const acha = () => S.pd.pedidos.find((x) => x.id === id); let p = acha();
  if (!p) { recado('Este pedido não está mais na lista.', { ruim: true }); return; } if (p.fechado) { recado('Só o departamento que pediu e a mídia abrem este pedido.'); return; }
  const esq = el('div', { class: 'pd-esq' }), falas = el('div', { class: 'pd-falas', role: 'log' }), t = el('textarea', { class: 'c', rows: 1, maxLength: 2000, placeholder: 'Escreva sobre este pedido', 'aria-label': 'Mensagem', onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); manda.click(); } } }), topoP = el('div', { class: 'pd-topo' });
  let cod = crypto.randomUUID(); const manda = bi('Enviar mensagem', 'manda', tenta(async () => { const x = t.value.trim(); if (!x || manda.disabled) return; manda.disabled = true; try { await P('pedFalar', id, x, cod); cod = crypto.randomUUID(); t.value = ''; await lerFalas(); } finally { manda.disabled = false; } }), 'p');
  const acoes = el('div', { class: 'pd-acoes' }); let links = {}, falasK = '', marcaK = '', pediu = '';
  const lerFalas = async () => { const l = await P('pedFalas', id); const k = JSON.stringify(l.map((x) => x.id)); if (k === falasK) return; falasK = k; falas.replaceChildren(...l.map((x) => x.tipo === 'passo' ? el('div', { class: 'passo' }, el('span', {}, x.texto), el('small', {}, `${x.quem} · ${dia(x.criado)}, ${hora(x.criado)}`)) : el('div', { class: 'fala' + (x.meu ? ' meu' : '') }, x.meu ? null : el('small', {}, x.quem), el('p', {}, comLinks(x.texto)), el('small', { class: 'h' }, `${dia(x.criado)}, ${hora(x.criado)}`)))); falas.scrollTop = 1e9; };
  const pedirLinks = async () => { const f = p.arquivos.map((a) => a.id).filter((x) => !links[x]); const k = f.join(); if (!f.length || k === pediu) return; pediu = k; try { Object.assign(links, await P('pedLinks', id, f)); marcaK = ''; pinta(); } catch (e) { recado(e.message, { ruim: true }); } };
  const dado = (n, v, c) => v ? el('div', { class: 'dado ' + (c || '') }, el('small', {}, n), el('span', {}, v)) : null;
  const faz = (f) => tenta(async (...a) => { await f(...a); });
  const arte = (a) => {
    const pode = !souLider() || a.uso === 'referencia' || a.estado === 'aprovado', l = links[a.id];
    const im = el('img', { alt: '', src: l ? l + '&capa=1' : undefined }); im.addEventListener('error', () => im.remove());
    return el('div', { class: 'arte' + (a.estado === 'recusado' ? ' velha' : '') }, el('button', { class: 'foto', 'aria-label': 'Ver ' + a.nome, onclick: () => l && verArte(a, l, p, pode) }, ic(icone(a.nome)), l && (ehVideo(a.nome) || ehFoto(a.nome) || /\.pdf$/i.test(a.nome)) ? im : null, ehVideo(a.nome) ? el('span', { class: 'toca' }, ic('toca')) : null), el('div', { class: 'inf' }, el('div', { title: a.nome }, el('b', {}, semTipo(a.nome)), el('small', {}, [tam(a.tamanho), a.estado === 'recusado' ? `versão ${a.versao}, devolvida` : ''].filter(Boolean).join(' · '))), pode ? bi('Baixar', 'baixar', tenta(() => P('pedBaixar', id, a.id))) : null, a.estado === 'rascunho' && (!souLider() || a.uso === 'referencia') ? bi('Tirar', 'lixo', tenta(() => P('pedTirar', id, a.id))) : null));
  };
  const zona = (uso, titulo, dica) => {
    const as = p.arquivos.filter((a) => a.uso === uso && a.estado !== 'recusado'), env = S.fila.filter((e) => e.pedido === id && e.uso === uso && e.estado !== 'pronto'), poe = uso === 'referencia' ? !['concluido', 'cancelado', 'publicar'].includes(p.etapa) : !souLider() && ['nova', 'producao', 'aguardando', 'revisao'].includes(p.etapa);
    if (!as.length && !env.length && !poe) return null;
    return el('section', { class: 'zona', 'data-solta': poe ? uso : null }, el('header', {}, el('b', {}, titulo), el('small', {}, dica), poe ? bt(uso === 'referencia' ? 'Anexar' : 'Colocar arte', tenta(async () => soltar(uso, await P('escolher', uso === 'redes'))), '', 'mais') : null), el('div', { class: 'artes' }, as.map(arte), env.map((e) => el('div', { class: 'arte sobe' }, el('div', { class: 'foto' }, e.estado === 'erro' ? ic('erro') : el('span', { class: 'girando' })), el('div', { class: 'inf' }, el('div', {}, el('b', {}, e.nome), el('small', { class: e.estado === 'erro' ? 'tarde' : '' }, e.erro || `${Math.floor(e.total ? e.enviado / e.total * 100 : 0)}%`)), bi('Cancelar', 'fechar', () => P('cancelar', e.id))))), !as.length && !env.length ? el('p', { class: 'fraco solta' }, uso === 'referencia' ? 'Nenhum exemplo anexado.' : 'Solte os arquivos aqui.') : null));
  };
  const soltar = async (uso, l) => { if (!l?.length) return; const r = await P('pedArquivos', id, uso, l); if (r.length) recado(`${r[0].nome}: ${r[0].erro}`, { ruim: true }); };
  const pinta = () => {
    const k = JSON.stringify([p, S.fila.filter((e) => e.pedido === id), S.pd.equipe, Object.keys(links).length, hoje()]); if (k === marcaK) return; marcaK = k;
    const ord = ETAPAS.map((e) => e[0]).filter((e) => !['aguardando', 'revisao'].includes(e) || e === p.etapa), onde = ord.indexOf(p.etapa);
    topoP.replaceChildren(el('div', { class: 'l1' }, el('h2', {}, p.titulo), p.urgente ? el('span', { class: 'urg' }, 'Urgente') : null, bi('Fechar', 'fechar', () => $('#caixa').close())), el('p', { class: 'fraco' }, `Pedido ${p.id} · ${nomeDepto(p.depto)}${p.autor_nome ? ' · ' + p.autor_nome : ''}`), p.etapa === 'cancelado' ? etiqueta('cancelado') : el('ol', { class: 'trilha' }, ord.map((e, i) => el('li', { class: i < onde ? 'foi' : i === onde ? 'aqui' : '', style: `--cor:${ETAPA[e].cor}` }, ETAPA[e].nome))));
    const pessoa = (n, campo, dica) => { const s = el('select', { class: 'c', 'aria-label': n, onchange: faz(() => mudar(p, campo, { quem: s.value || null })) }, el('option', { value: '' }, dica), S.pd.equipe.filter((x) => x.papel !== 'lider').map((x) => el('option', { value: x.id, selected: p[campo] === x.id }, x.nome + (campo === 'publicador' && x.posta ? ' (posta)' : '')))); return el('label', { class: 'campo' }, n, s); };
    const rol = esq.scrollTop, velhas = p.arquivos.filter((a) => a.estado === 'recusado');
    esq.replaceChildren(...[!souLider() && viva(p) ? el('div', { class: 'gentes' }, pessoa('Responsável', 'responsavel', 'Escolher'), pessoa('Quem posta nas redes', 'publicador', 'Escolher')) : null,
      el('div', { class: 'dados' }, dado('Precisa', p.tipos.map((x) => TIPO[x]).join(', '), 'todo'), p.tipos.includes('identidade') ? el('p', { class: 'nota todo', style: 'margin:0' }, souLider() ? 'Quando você aprovar, o material fica guardado em Identidade.' : `Aprovado, este material entra na Identidade da ${depto(p.depto).igreja}.`) : null, dado('Entrega', deIso(p.prazo).toLocaleDateString('pt-BR', { weekday: 'long' }) + ', ' + dm(p.prazo) + (fazendo(p) && faltam(p.prazo) <= 1 ? ` (${{ 0: 'hoje', 1: 'amanhã' }[faltam(p.prazo)] || prazoTexto(p)})` : ''), atrasado(p) ? 'tarde' : ''), dado('Evento', p.evento ? dm(p.evento) + (p.hora ? ' às ' + p.hora : '') : p.hora), dado('Tema', p.tema), dado('Referência bíblica', p.referencia), souLider() ? dado('Responsável', p.resp_nome) : null, dado('Texto na arte', p.texto, 'todo'), dado('Estilo e cores', p.estilo, 'todo'), dado('Observações', p.obs, 'todo')),
      p.tipos.includes('identidade') ? zona('redes', 'Material pronto', 'Aprovado, fica guardado na Identidade') : null, p.tipos.includes('identidade') ? null : zona('telao', 'Telão', p.etapa === 'concluido' || p.etapa === 'publicar' ? 'Já está na pasta da igreja' : 'Aprovou, vai sozinho para o Exibra da igreja'), p.tipos.includes('identidade') ? null : zona('redes', 'Redes sociais', 'Aprovou, abre para baixar e postar'), zona('referencia', 'Fotos e exemplos', 'Enviados com o pedido'), velhas.length && !souLider() ? el('details', { class: 'zona' }, el('summary', {}, `Versões devolvidas (${velhas.length})`), el('div', { class: 'artes' }, velhas.map(arte))) : null].filter(Boolean)); esq.scrollTop = rol;
    const A = [], add = (...x) => A.push(bt(...x)), rasc = p.arquivos.some((a) => a.uso !== 'referencia' && a.estado === 'rascunho');
    if (viva(p) && p.etapa !== 'publicar' && (souEquipe() || ['nova', 'aguardando'].includes(p.etapa))) add('Alterar', () => novoPedido(null, p), 'v', 'nome');
    if (viva(p) && p.etapa !== 'publicar') add('Cancelar o pedido', depoisDe(async () => { const x = p.etapa === 'nova' ? (await confirmar('Cancelar este pedido?', 'Ele sai do Kanban.', 'Cancelar o pedido') ? '' : null) : await motivo('Por que cancelar?', 'Os dois lados recebem este texto.', 'Cancelar o pedido'); if (x !== null && x !== false) await mudar(p, 'cancelar', { texto: x }); }), 'v perigo');
    if (souEquipe()) { const z = S.pd.equipe.filter((x) => p.etapa === 'publicar' ? x.id === p.publicador : x.papel === 'lider' && x.depto === p.depto).filter((x) => x.whats); if (z.length) add('Avisar no WhatsApp', () => P('whats', z[0].whats.length <= 11 ? '55' + z[0].whats : z[0].whats, textoZap(p)), '', 'zap'); }
    if (souEquipe()) {
      if (['nova', 'aguardando', 'revisao'].includes(p.etapa)) add(p.etapa === 'nova' ? 'Começar' : 'Voltar a produzir', faz(() => mudar(p, 'etapa', { etapa: 'producao' })), p.etapa === 'nova' ? 'p' : '');
      if (['nova', 'producao', 'revisao'].includes(p.etapa)) add('Falta informação', depoisDe(() => mudarEtapa(p, 'aguardando')));
      if (['producao', 'revisao', 'aguardando'].includes(p.etapa) || rasc && p.etapa === 'nova') { const b = bt('Mandar para aprovação', depoisDe(() => mandarAprovar(p)), 'p'); b.disabled = !rasc; b.title = rasc ? '' : 'Coloque a arte primeiro'; A.push(b); }
      if (p.etapa === 'publicar') add('Já publiquei', faz(() => mudar(p, 'publicado')), 'p', 'ok');
      if (!viva(p)) add('Reabrir', faz(() => mudar(p, 'etapa', { etapa: 'producao' })));
    }
    if (p.etapa === 'aprovacao' && (souLider() || souAdm())) {
      add('Pedir revisão', depoisDe(async () => { const x = await motivo('O que precisa mudar?', 'A arte volta para a mídia com este texto. O download fica fechado.', 'Pedir revisão'); if (x) { await mudar(p, 'revisao', { texto: x }); recado('Revisão solicitada'); } }));
      add('Aprovar', depoisDe(async () => { if (!await confirmar('Aprovar esta arte?', p.tipos.includes('identidade') ? 'O material fica guardado na Identidade da sua congregação.' : 'A do telão vai para o computador da igreja, e a das redes sociais abre para baixar.', 'Aprovar')) return; await P('pedAprovar', id, p.versao); recado('Aprovado!'); }), 'p bom', 'ok');
    }
    acoes.replaceChildren(...A); acoes.hidden = !A.length;
  };
  /** Ação que abre outra caixa: faz e volta para o pedido. */
  const depoisDe = (f) => tenta(async () => { try { await f(); } finally { abrirPedido(id); } });
  const meu = { soltar, atualizar: () => { const x = acha(); if (!x) return; p = x; pinta(); pedirLinks(); const u = (S.pd.avisos || []).find((a) => a.pedido === id && !a.lido); if (u && focada) P('avisosLidos', u.id, id).catch(() => {}); const m = `${p.mexido}`; if (m !== meu.m) { meu.m = m; lerFalas().catch(() => {}); } } };
  aberto = meu; meu.atualizar();
  await caixa('', el('div', { class: 'pd' }, topoP, el('div', { class: 'pd-corpo' }, esq, el('aside', {}, falas, el('div', { class: 'pd-escreve' }, t, manda))), acoes), [], 'pedido');
  if (aberto === meu) aberto = null;
}
const textoZap = (p) => ({ aprovacao: `A arte "${p.titulo}" está pronta. Abra o Exibra Mídias para aprovar ou pedir revisão.`, aguardando: `A mídia precisa de uma informação sobre "${p.titulo}". Abra o Exibra Mídias para responder.`, publicar: `A arte "${p.titulo}" foi aprovada e já pode subir nas redes sociais. Os arquivos estão no Exibra Mídias.`, concluido: `A arte "${p.titulo}" está concluída no Exibra Mídias.` })[p.etapa] || `Novidade no pedido "${p.titulo}", no Exibra Mídias.`;
function verArte(a, l, p, pode) {
  const m = ehVideo(a.nome) ? el('video', { controls: true, autoplay: true, loop: true, controlsList: 'nodownload noremoteplayback', disablePictureInPicture: true }) : ehFoto(a.nome) ? el('img', { alt: a.nome }) : ehSom(a.nome) ? el('audio', { controls: true, autoplay: true }) : el('img', { alt: a.nome }); m.src = ehVideo(a.nome) || ehFoto(a.nome) || ehSom(a.nome) ? l : l + '&capa=1'; if (!pode) m.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  const f = el('div', { class: 'tela-arte', role: 'dialog', 'aria-label': a.nome, onclick: (e) => { if (e.target === f) f.remove(); } }, el('div', { class: 'mol' }, m, pode ? null : el('span', { class: 'agua' }, 'Em aprovação')), el('div', { class: 'bs' }, el('b', {}, a.nome), pode ? bt('Baixar', tenta(() => P('pedBaixar', p.id, a.id)), '', 'baixar') : null, bt('Fechar', () => f.remove(), 'p')));
  $('#caixa').append(f); f.querySelector('.p').focus(); f.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); f.remove(); } });
}
/** Arquivo solto em cima de um pedido aberto. */
function soltaNoPedido(e, soltou) {
  const z = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-solta]'); document.querySelectorAll('.zona.alvo').forEach((x) => x !== z && x.classList.remove('alvo')); if (!z || !aberto) return false;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; z.classList.toggle('alvo', !soltou); if (soltou) tenta(aberto.soltar)(z.dataset.solta, [...e.dataTransfer.files].map((f) => X.caminho(f)).filter(Boolean)); return true;
}

// ------------------------------------------------------------------ calendário
function vCalendario(novo) {
  if (!cal.dia) cal.dia = hoje(); if (!cal.marcado) cal.marcado = hoje();
  if (novo) {
    const vai = (n) => { const d = deIso(cal.dia); if (cal.modo === 'mes') { d.setDate(1); d.setMonth(d.getMonth() + n); } else d.setDate(d.getDate() + 7 * n); cal.dia = iso(d); desenhar(); };
    $('#pagina').append(el('section', { class: 'cheia' }, cab('calendario', 'Calendário', 'Entregas e eventos de todos os pedidos.', el('div', { class: 'seg', role: 'group', 'aria-label': 'Período' }, [['mes', 'Mês'], ['semana', 'Semana'], ['lista', 'Lista']].map(([v, t]) => el('button', { 'data-m': v, onclick: () => { cal.modo = v; desenhar(); } }, t))), bt('Pedir arte', () => novoPedido(cal.marcado >= hoje() ? cal.marcado : ''), 'p gr', 'mais')),
      el('div', { class: 'cal-barra' }, bi('Anterior', 'voltar', () => vai(-1), ''), bi('Próximo', 'seta', () => vai(1), ''), bt('Hoje', () => { cal.dia = cal.marcado = hoje(); desenhar(); }), el('h2', {}), ...[['prazos', 'Entregas'], ['eventos', 'Eventos']].map(([k, t]) => { const i = el('input', { type: 'checkbox', checked: cal[k], onchange: () => { cal[k] = i.checked; desenhar(); } }); return el('label', { class: 'marcar ' + k }, i, t); })), el('div', { class: 'filtros2' }), el('div', { class: 'cal-corpo' }, el('div', { class: 'cal' }), el('aside', { class: 'cal-dia vidro' }))));
  }
  for (const b of document.querySelectorAll('.cab2 .seg button')) b.setAttribute('aria-pressed', String(b.dataset.m === cal.modo));
  barraFiltros($('.filtros2'));
  const ps = filtrados(), d0 = deIso(cal.dia), por = new Map(), poe = (d, x) => por.set(d, [...(por.get(d) || []), x]);
  for (const p of ps) { if (cal.prazos) poe(p.prazo, { p, t: 'prazo' }); if (cal.eventos && p.evento) poe(p.evento, { p, t: 'evento' }); }
  for (const l of por.values()) l.sort((a, b) => a.t.localeCompare(b.t) || String(a.p.hora || '').localeCompare(String(b.p.hora || '')) || a.p.id - b.p.id);
  const ini = new Date(d0); if (cal.modo === 'mes') ini.setDate(1); ini.setDate(ini.getDate() - ini.getDay()); const M = d0.getMonth(), i0 = iso(ini);
  const seg7 = somaDias(i0, 6); $('.cal-barra h2').textContent = cal.modo === 'semana' ? `${dm(i0)} a ${dm(seg7)}` : (() => { const x = d0.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return x[0].toUpperCase() + x.slice(1); })();
  const nome = (p) => p.fechado ? `${depto(p.depto).nome} · ${depto(p.depto).igreja}` : p.titulo;
  const ficha = ({ p, t }) => el('button', { class: `fic ${t}${p.fechado ? ' fechado' : ''}${t === 'prazo' && atrasado(p) ? ' atr' : ''}`, style: `--cor:${ETAPA[p.etapa].cor}`, title: `${t === 'prazo' ? 'Entrega' : 'Evento'}: ${nome(p)}\n${nomeDepto(p.depto)}\n${ETAPA[p.etapa].nome}`, draggable: t === 'prazo' && souEquipe() && fazendo(p), ondragstart: (e) => { arrastado = p; e.dataTransfer.effectAllowed = 'move'; }, ondragend: () => { arrastado = null; }, onclick: (e) => { e.stopPropagation(); abrirPedido(p.id); } }, t === 'evento' ? ic('estrela') : p.fechado ? ic('cadeado') : null, el('span', {}, (t === 'evento' && p.hora ? p.hora + ' ' : '') + nome(p)));
  const c = $('.cal'), k = JSON.stringify([S.pd.marca, filtro, cal, hoje(), innerHeight > 800]); $('.cal-dia').hidden = cal.modo === 'lista';
  if (c.dataset.k !== k) {
    c.dataset.k = k; c.className = 'cal ' + cal.modo;
    if (cal.modo === 'lista') {
      const a = cal.dia.slice(0, 7), ds = [...por.keys()].filter((d) => d.startsWith(a)).sort();
      c.replaceChildren(...(ds.length ? ds.map((d) => el('section', { class: 'vidro' + (d === hoje() ? ' hoje' : '') }, el('h3', {}, diaLongo(d)), por.get(d).map(({ p, t }) => el('button', { class: 'lp', onclick: () => abrirPedido(p.id) }, el('i', { style: `background:${ETAPA[p.etapa].cor}` }), el('span', {}, el('b', {}, nome(p)), el('small', {}, `${nomeDepto(p.depto)} · ${ETAPA[p.etapa].nome}`)), el('em', { class: t === 'prazo' && atrasado(p) ? 'tarde' : '' }, t === 'prazo' ? 'Entrega' : `Evento${p.hora ? ' às ' + p.hora : ''}`))))) : [el('p', { class: 'fraco', style: 'padding:30px' }, 'Nada marcado neste mês.')]));
    } else {
      const n = cal.modo === 'semana' ? 7 : Math.ceil((new Date(d0.getFullYear(), M + 1, 0).getDate() + new Date(d0.getFullYear(), M, 1).getDay()) / 7) * 7, cabem = cal.modo === 'semana' ? 40 : n > 35 || innerHeight < 800 ? 2 : 3;
      c.style.setProperty('--linhas', n / 7);
      c.replaceChildren(...['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((x) => el('div', { class: 'sem-n' }, x)), ...Array.from({ length: n }, (_, i) => { const d = somaDias(i0, i), l = por.get(d) || [];
        const q = el('div', { class: `dia-c${deIso(d).getMonth() !== M && cal.modo === 'mes' ? ' fora' : ''}${d === hoje() ? ' hoje' : ''}${d === cal.marcado ? ' marcado' : ''}`, onclick: () => { cal.marcado = d; desenhar(); }, ondblclick: () => { if (d >= hoje()) novoPedido(d); }, ondragover: (e) => { if (arrastado && d >= hoje()) { e.preventDefault(); q.classList.add('sobre'); } }, ondragleave: () => q.classList.remove('sobre'), ondrop: tenta(async (e) => { q.classList.remove('sobre'); if (!arrastado) return; e.preventDefault(); const p = arrastado; arrastado = null; if (p.prazo === d) return; if (await confirmar('Mudar a entrega?', `${p.titulo}: de ${dm(p.prazo)} para ${dm(d)}. O departamento é avisado.`, 'Mudar')) await P('pedMudar', p.id, 'editar', { ...p, prazo: d }); }) }, el('button', { class: 'nd', 'aria-label': diaLongo(d) + (l.length ? `, ${l.length} itens` : '') }, String(deIso(d).getDate())), l.slice(0, cabem).map(ficha), l.length > cabem ? el('span', { class: 'mais' }, `mais ${l.length - cabem}`) : null); return q; }));
    }
  }
  const l = por.get(cal.marcado) || [], as = $('.cal-dia'), ka = JSON.stringify([k, l.length]); if (as.dataset.k === ka) return; as.dataset.k = ka;
  as.replaceChildren(el('h3', {}, diaLongo(cal.marcado)), ...(l.length ? l.map(({ p, t }) => el('button', { class: 'lp', onclick: () => abrirPedido(p.id) }, el('i', { style: `background:${ETAPA[p.etapa].cor}` }), el('span', {}, el('b', {}, nome(p)), el('small', {}, `${t === 'prazo' ? 'Entrega' : 'Evento' + (p.hora ? ' às ' + p.hora : '')} · ${ETAPA[p.etapa].nome}`)))) : [el('p', { class: 'fraco' }, 'Nada marcado neste dia.')]), cal.marcado >= hoje() ? bt('Pedir arte para este dia', () => novoPedido(cal.marcado), '', 'mais') : '');
}

// ------------------------------------------------------------------ artes aprovadas do departamento
let linksArtes = {}, pedindoArtes = '';
function vArtes(novo) {
  if (novo) $('#pagina').append(el('section', { class: 'cheia' }, cab('artes', 'Minhas artes', 'Tudo que você já aprovou, pronto para baixar.'), el('div', { class: 'rolo' }, el('div', { class: 'grade' }), el('div', { class: 'vazio' }))));
  const l = S.pd.pedidos.filter((p) => !p.fechado).flatMap((p) => p.arquivos.filter((a) => a.estado === 'aprovado').map((a) => ({ a, p }))).sort((x, y) => y.a.criado.localeCompare(x.a.criado));
  $('.vazio').hidden = l.length > 0; if (!l.length) $('.vazio').replaceChildren(ic('foto'), el('b', {}, 'Nenhuma arte aprovada ainda'), el('span', {}, 'Quando você aprovar uma arte, ela fica guardada aqui.'));
  lista($('.grade'), l, (x) => x.a.id, (x) => JSON.stringify([x.a, linksArtes[x.a.id]]), ({ a, p }) => { const u = linksArtes[a.id], im = el('img', { alt: '', src: u ? u + '&capa=1' : undefined }); im.addEventListener('error', () => im.remove());
    return el('article', { class: 'mid' }, el('button', { class: 'foto', 'aria-label': 'Abrir o pedido ' + p.titulo, onclick: () => abrirPedido(p.id) }, ic(icone(a.nome)), u ? im : null, el('span', { class: 'tp' }, a.uso === 'telao' ? 'Telão' : 'Redes sociais')), el('div', { class: 'inf' }, el('div', { title: a.nome }, el('b', {}, semTipo(a.nome)), el('small', {}, p.titulo)), bi('Baixar', 'baixar', tenta(() => P('pedBaixar', p.id, a.id))))); });
  const falta = l.filter((x) => !linksArtes[x.a.id]).slice(0, 60), k = falta.map((x) => x.a.id).join(); if (!k || k === pedindoArtes) return; pedindoArtes = k;
  (async () => { const por = new Map(); for (const x of falta) por.set(x.p.id, [...(por.get(x.p.id) || []), x.a.id]); for (const [n, ids] of por) try { Object.assign(linksArtes, await P('pedLinks', n, ids)); } catch { /* sem a capa */ } if (montado === 'artes') desenhar(); })();
}
setInterval(() => { linksArtes = {}; pedindoArtes = ''; }, 2 * 3600000);

// ------------------------------------------------------------------ usuários (administrador)
const PAPEIS = { adm: 'Administrador', midia: 'Equipe de mídia', lider: 'Líder de departamento' };
const lerPessoas = async () => { try { pessoas = await P('pessoas'); } catch (e) { recado(e.message, { ruim: true }); pessoas = pessoas || []; } if (montado === 'usuarios') desenhar(); };
function vUsuarios(novo) {
  if (novo) { lerPessoas(); $('#pagina').append(el('div', { class: 'folha' }, el('div', {}, cab('usuarios', 'Usuários e departamentos', 'Cada líder entra com o próprio usuário e só abre o que é do departamento dele.', bt('Novo usuário', () => editarPessoa(), 'p gr', 'mais')), el('div', { id: 'gentes' })))); }
  if (!pessoas) return; const k = JSON.stringify(pessoas), g = $('#gentes'); if (g.dataset.k === k) return; g.dataset.k = k;
  g.replaceChildren(...Object.entries(PAPEIS).map(([pp, t]) => { const l = pessoas.filter((x) => x.papel === pp); return el('section', { class: 'bloco vidro' }, el('h2', {}, { adm: 'Administradores', midia: 'Equipe de mídia', lider: 'Líderes de departamento' }[pp]), l.length ? l.map((x) => el('button', { class: 'pes' + (x.ativo ? '' : ' off'), onclick: () => editarPessoa(x) }, inicial(x.nome), el('span', {}, el('b', {}, x.nome), el('small', {}, [x.login ? 'usuário ' + x.login : 'entra só neste computador', x.dep_nome ? `${x.dep_nome} · ${x.igreja}` : '', x.posta ? 'posta nas redes sociais' : ''].filter(Boolean).join('  ·  '))), el('em', {}, !x.ativo ? 'Desativado' : x.visto ? `visto ${dia(x.visto).toLowerCase()}, ${hora(x.visto)}` : 'ainda não entrou'))) : el('p', { class: 'fraco' }, pp === 'lider' ? 'Crie um usuário para cada líder. Ele só vai ver o departamento que você escolher.' : 'Ninguém ainda.')); }));
}
async function editarPessoa(x) {
  const senhaNova = () => { const v = 'abcdefghjkmnpqrstuvwxyz', n = '23456789', r = crypto.getRandomValues(new Uint32Array(8)); return [...r].map((q, i) => (i < 5 ? v : n)).map((a, i) => a[r[i] % a.length]).join(''); };
  const c = (v, a = {}) => el('input', { class: 'c', value: v || '', ...a }), rot = (t, i, cl) => el('label', { class: 'campo ' + (cl || '') }, t, i), er = el('p', { class: 'errado', role: 'alert' });
  const nm = c(x?.nome, { maxLength: 60 }), lg = c(x?.login, { maxLength: 40, autocapitalize: 'none', spellcheck: false, placeholder: 'jovens204' }), sn = c(x ? '' : senhaNova(), { maxLength: 72, spellcheck: false, placeholder: x ? 'Deixe vazio para não trocar' : '' }), wz = c(x?.whats, { type: 'tel', placeholder: '61 99999-9999' });
  const pp = el('select', { class: 'c' }, Object.entries(PAPEIS).map(([v, t]) => el('option', { value: v, selected: (x?.papel || 'lider') === v }, t)));
  const ig = el('select', { class: 'c' }, el('option', { value: '' }, 'Escolha'), igrejas().map((i) => el('option', { value: i.id }, i.nome))), dp = el('select', { class: 'c' }), posta = el('input', { type: 'checkbox', checked: x?.posta }), at = el('input', { type: 'checkbox', checked: x ? x.ativo : true });
  const deps = (m) => dp.replaceChildren(el('option', { value: '' }, 'Escolha'), ...partes(ig.value).filter((d) => !/^background/i.test(d.nome.replace(/ /g, ''))).map((d) => el('option', { value: d.id, selected: d.id === m }, d.nome))); if (x?.pasta) ig.value = pastaDe(x.pasta)?.igrejaId || ''; deps(x?.pasta); ig.onchange = () => deps();
  const so = el('div', { class: 'par todo' }, rot('Congregação', ig), rot('Departamento', dp)), po = el('label', { class: 'marcar todo' }, posta, 'Posta nas redes sociais (recebe o aviso de "pode subir")'), ajeita = () => { so.hidden = pp.value !== 'lider'; po.hidden = pp.value === 'lider'; }; pp.onchange = ajeita; ajeita();
  const b = bt('Salvar', async () => {
    er.textContent = ''; const p = pastaDe(dp.value), d = { id: x?.id, nome: nm.value, login: lg.value, senha: sn.value || null, papel: pp.value, whats: wz.value, posta: posta.checked && pp.value !== 'lider', ativo: at.checked, ...(pp.value === 'lider' && p ? { pasta: p.id, igreja: p.igreja, dep_nome: p.nome } : {}) };
    b.disabled = true; try { await P('pessoaSalvar', d); $('#caixa').close(); lerPessoas(); if (d.senha && x?.id !== eu().id) entregarAcesso(d); else recado('Salvo'); } catch (e) { er.textContent = e.message; } b.disabled = false;
  }, 'p');
  caixa(x ? x.nome : 'Novo usuário', el('div', { class: 'formu' }, rot('Nome', nm, 'dois'), rot('Tipo de acesso', pp), so, rot('Usuário para entrar', lg), rot(x ? 'Senha provisória nova' : 'Senha provisória', sn), rot('WhatsApp (opcional)', wz), po, x ? el('label', { class: 'marcar todo' }, at, 'Pode entrar no programa') : null, er), [['Cancelar', null], [b]], 'forma'); nm.focus();
}
async function entregarAcesso(d) {
  const t = `Paz! Seu acesso ao Exibra Mídias:\nUsuário: ${d.login.trim().toLowerCase()}\nSenha provisória: ${d.senha}\nNo primeiro acesso, o programa pede para você criar a sua senha.`, z = d.whats.replace(/\D/g, '');
  const r = await caixa('Acesso criado', [el('p', {}, `Passe estes dados para ${d.nome}. A senha não aparece de novo.`), el('pre', { class: 'acesso' }, t)], [['Fechar', null], ...(z ? [['Abrir no WhatsApp', 'zap']] : []), ['Copiar', 'copiar', 'p']]); if (r === 'copiar') { await P('copiar', t); recado('Copiado'); } else if (r === 'zap') P('whats', z.length <= 11 ? '55' + z : z, t);
}

// Identidade visual: a mídia guarda cada material uma vez, com o arquivo de cada congregação (muda a cor e o número). Cada congregação vê e baixa só o dela, e o que não achar pede daqui.
const CATS = [['logos', 'Logos'], ['timbrado', 'Papel timbrado'], ['modelos', 'Modelos de artes'], ['slides', 'Apresentações'], ['redes', 'Redes sociais'], ['campanhas', 'Campanhas do ano'], ['cores', 'Fontes e cores'], ['manual', 'Manual de uso']], CAT = Object.fromEntries(CATS);
let idEnviando = '', ident = null, idIgreja = '', idCat = '', idBusca = '';
const lerIdent = async () => { try { ident = await P('identidade'); } catch (e) { recado(e.message, { ruim: true }); ident = ident || { igrejas: [], materiais: [] }; } if (montado === 'identidade') desenhar(); };
const daIgreja = (m, ig) => m.arquivos.filter((a) => a.para === ig || a.para === '*');
const minhaIgreja = () => ident.minha || ident.igrejas.find((i) => String(eu().igreja).startsWith(i.nome))?.nome || '';
const imgM = (a, alt = '') => { const i = el('img', { src: a.capa, alt }); i.addEventListener('error', () => i.replaceWith(ic('doc'))); return i; };
function vIdentidade(novo) {
  if (novo) {
    lerIdent(); const b = el('input', { class: 'c', type: 'search', placeholder: 'Procurar material', 'aria-label': 'Procurar material', value: idBusca, oninput: () => { idBusca = b.value; desenhar(); } });
    $('#pagina').append(el('section', { class: 'cheia' }, cab('identidade', 'Identidade visual', souLider() ? 'Logos, papel timbrado e modelos da sua congregação, prontos para baixar.' : 'Guarde aqui uma vez. Cada congregação vê e baixa só a versão dela.', ...(souLider() ? [bt('Solicitar material', () => pedirMaterial(), 'p gr', 'mais')] : [souAdm() ? bt('Nova congregação', () => editarIgreja()) : null, bt('Adicionar material', () => editarMaterial(), 'p gr', 'mais')].filter(Boolean))), el('div', { class: 'filtros2' }, b, el('div', { class: 'cats' })), el('div', { class: 'igs' }), el('div', { class: 'rolo', style: 'padding:4px 0 20px' }, el('div', { class: 'matgrade' }), el('div', { class: 'vazio' }))));
  }
  if (!ident) return; const lider = souLider(), minha = lider ? minhaIgreja() : idIgreja, q = igual(idBusca.trim());
  lista($('.cats'), [['', 'Tudo'], ...CATS], (c) => c[0] || '-', (c) => idCat === c[0], ([v, t]) => el('button', { class: 'b' + (idCat === v ? ' p' : ''), 'aria-pressed': String(idCat === v), onclick: () => { idCat = v; desenhar(); } }, t));
  $('.igs').hidden = lider; if (!lider) lista($('.igs'), [{ nome: '', cor: '' }, ...ident.igrejas], (i) => i.nome || '-', (i) => JSON.stringify([i, idIgreja === i.nome]), (i) => el('button', { class: 'vidro', title: souAdm() && i.nome ? 'Botão direito: trocar a cor' : '', oncontextmenu: (e) => { if (!souAdm()) return; e.preventDefault(); editarIgreja(i.nome ? i : null); }, 'aria-pressed': String(idIgreja === i.nome), style: i.cor ? `--cor:${i.cor}` : '', onclick: () => { idIgreja = i.nome; desenhar(); } }, el('i', { style: i.cor ? `background:${i.cor}` : `background:conic-gradient(${ident.igrejas.map((x) => x.cor).join(',')})` }), i.nome || 'Todas juntas'));
  const subiu = S.fila.filter((e) => e.material && e.estado === 'pronto').map((e) => e.id).join(); if (subiu && idEnviando !== subiu) { idEnviando = subiu; lerIdent(); }
  let l = ident.materiais.filter((m) => (!idCat || m.cat === idCat) && (!q || igual([m.nome, CAT[m.cat]].join(' ')).includes(q)) && (!minha || daIgreja(m, minha).length || (!lider && m.arquivos.length))); if (lider) l = l.filter((m) => daIgreja(m, minha).length);
  lista($('.matgrade'), l, (m) => m.id, (m) => JSON.stringify([m, minha, lider]), (m) => cartaoMaterial(m, minha));
  const z = $('.vazio'); z.hidden = l.length > 0; if (!l.length) z.replaceChildren(ic('pasta'), el('b', {}, q ? 'Não achei esse material' : 'Nada nesta categoria ainda'), el('span', {}, lider ? 'Peça para a mídia. Quando ficar pronto, ele aparece aqui.' : 'Coloque o arquivo de cada congregação uma vez só.'), lider ? bt('Solicitar material', () => pedirMaterial(idBusca), 'p') : bt('Adicionar material', () => editarMaterial(), 'p'));
}
function cartaoMaterial(m, ig) {
  const fs = ig ? daIgreja(m, ig) : m.arquivos, capa = (fs[0] || m.arquivos[0])?.capa, tem = new Set(m.arquivos.flatMap((a) => a.para === '*' ? ident.igrejas.map((i) => i.nome) : [a.para])), falta = ident.igrejas.filter((i) => !tem.has(i.nome)), forma = [...new Set(fs.map((a) => a.nome.split('.').pop().toUpperCase()))].join(', ');
  const capas = !ig && new Set(fs.map((a) => a.para)).size > 1 ? ident.igrejas.map((i) => daIgreja(m, i.nome)[0]).filter(Boolean).slice(0, 4) : null;
  const baixa = tenta(async (e) => { if (!fs.length) return; if (fs.length === 1) return P('idBaixar', m.id, fs[0].id); abrirMenu(e, fs.map((a) => [`${a.para === '*' || ig ? '' : a.para + ' · '}${a.nome}`, 'baixar', tenta(() => P('idBaixar', m.id, a.id))])); });
  return el('article', { class: 'mat vidro' }, el('button', { class: 'cap' + (capas ? ' varias' : ''), 'aria-label': 'Ver ' + m.nome, onclick: () => verMaterial(m, ig) }, capas ? capas.map((a) => a.capa ? imgM(a, a.para) : ic('doc')) : capa ? imgM({ capa }) : ic('doc')),
    el('div', { class: 'mt' }, el('b', {}, m.nome), el('small', {}, `${CAT[m.cat]}${forma ? ' · ' + forma : ''}`), !souLider() && falta.length ? el('small', { class: 'perto' }, 'Falta ' + falta.map((i) => i.nome).join(', ')) : null, m.novo && souLider() ? el('small', { class: 'etq', style: '--cor:#4ADE9C' }, 'Versão nova') : null),
    el('div', { class: 'ma' }, fs.length ? el('button', { class: 'b p', onclick: (e) => baixa({ type: 'click', currentTarget: e.currentTarget }) }, ic('baixar'), 'Baixar') : bt('Colocar o arquivo', () => editarMaterial(m), '', 'mais'), souLider() ? bi('Mandar para a gráfica', 'zap', () => linkGrafica(m, fs)) : bi('Mais opções', 'pontos', (e) => abrirMenu(e, [['Alterar ou trocar arquivos', 'nome', () => editarMaterial(m)], ['Link para a gráfica', 'zap', () => linkGrafica(m, fs)], ['Quem baixou', 'chat', () => quemBaixou(m)], ['Tirar da Identidade', 'lixo', async () => { if (await confirmar('Tirar este material?', `${m.nome} deixa de aparecer para as congregações.`, 'Tirar')) { await tenta(() => P('idTirar', m.id))(); lerIdent(); } }, 'perigo']]))));
}
async function verMaterial(m, ig) {
  const fs = ig ? daIgreja(m, ig) : m.arquivos;
  await caixa(m.nome, [m.nota ? el('p', {}, m.nota) : null, el('div', { class: 'verid' }, fs.map((a) => el('div', { class: 'arte' }, el('div', { class: 'foto' }, a.capa ? imgM(a) : ic('doc')), el('div', { class: 'inf' }, el('div', {}, el('b', {}, a.nome), el('small', {}, `${a.para === '*' ? 'Todas as congregações' : a.para} · versão ${a.versao || 1}`)), bi('Baixar ' + a.nome, 'baixar', tenta(() => P('idBaixar', m.id, a.id)))))))].filter(Boolean), [['Fechar', null, 'p']], 'forma');
}
/** O líder pede o que não achou: vira um pedido normal no Kanban, já marcado como Identidade. */
async function pedirMaterial(nome) {
  const c = el('select', { class: 'c' }, CATS.map(([v, t]) => el('option', { value: v, selected: v === idCat }, t))), n = el('input', { class: 'c', maxLength: 100, value: nome || '' }), pz = el('input', { class: 'c', type: 'date', min: hoje(), value: somaDias(hoje(), 7) }), ob = el('textarea', { class: 'c', rows: 3, maxLength: 2000, placeholder: 'Medida, onde vai usar, o que precisa estar escrito…' }), er = el('p', { class: 'errado', role: 'alert' });
  const b = bt('Enviar o pedido', async () => { er.textContent = ''; if (!n.value.trim()) { er.textContent = 'Escreva o que você precisa.'; return; } b.disabled = true; try { await P('pedCriar', { titulo: n.value.trim(), tipos: ['identidade'], tema: CAT[c.value], prazo: pz.value, obs: ob.value.trim() }); $('#caixa').close(); recado('Pedido enviado. Quando a mídia entregar, o material aparece aqui.'); } catch (e) { er.textContent = e.message; } b.disabled = false; }, 'p');
  caixa('Solicitar material', el('div', { class: 'formu' }, el('label', { class: 'campo todo' }, 'O que você precisa?', n), el('label', { class: 'campo dois' }, 'Categoria', c), el('label', { class: 'campo' }, 'Para quando', pz), el('label', { class: 'campo todo' }, 'Detalhes', ob), er), [['Cancelar', null], [b]], 'forma'); n.focus();
}
/** A mídia cadastra: um material, com o arquivo de cada congregação (ou um só para todas). */
async function editarMaterial(m) {
  const n = el('input', { class: 'c', maxLength: 80, value: m?.nome || '' }), c = el('select', { class: 'c' }, CATS.map(([v, t]) => el('option', { value: v, selected: v === (m?.cat || idCat || 'logos') }, t))), nt = el('input', { class: 'c', maxLength: 200, value: m?.nota || '', placeholder: 'Ex.: use a branca sobre foto' }), av = el('input', { type: 'checkbox', checked: true }), er = el('p', { class: 'errado', role: 'alert' }), novos = {};
  const linha = (k, t, cor) => { const s = el('small', {}), q = () => { const a = novos[k] || (m?.arquivos || []).filter((x) => x.para === k).map((x) => x.nome); s.textContent = a.length ? a.map((x) => x.split(/[\\/]/).pop()).join(', ') : 'Sem arquivo'; s.className = novos[k] ? 'troca' : ''; }; q(); return el('div', { class: 'slot' }, el('i', { style: cor ? `background:${cor}` : `background:conic-gradient(${ident.igrejas.map((x) => x.cor).join(',')})` }), el('span', {}, el('b', {}, t), s), bt((m?.arquivos || []).some((x) => x.para === k) ? 'Trocar' : 'Escolher', tenta(async () => { const l = await P('escolher', true); if (l.length) { novos[k] = l; q(); } }))); };
  const b = bt(m ? 'Salvar' : 'Adicionar', async () => { er.textContent = ''; if (!n.value.trim()) { er.textContent = 'Escreva o nome do material.'; return; } if (!m && !Object.keys(novos).length) { er.textContent = 'Escolha pelo menos um arquivo.'; return; } b.disabled = true; try { const r = await P('idSalvar', { id: m?.id, nome: n.value.trim(), cat: c.value, nota: nt.value.trim(), avisar: av.checked, novos }); $('#caixa').close(); if (r?.ruins?.length) recado(r.ruins[0], { ruim: true }); else recado(Object.keys(novos).length ? 'Enviando os arquivos. Quando terminar, as congregações já podem baixar.' : 'Salvo'); lerIdent(); } catch (e) { er.textContent = e.message; } b.disabled = false; }, 'p');
  caixa(m ? 'Alterar material' : 'Adicionar material', el('div', { class: 'formu' }, el('label', { class: 'campo dois' }, 'Nome', n), el('label', { class: 'campo' }, 'Categoria', c), el('label', { class: 'campo todo' }, 'Como usar (opcional)', nt), el('div', { class: 'campo todo' }, 'Arquivo de cada congregação. Se for igual para todas, use só a primeira linha.', el('div', { class: 'slots' }, linha('*', 'Igual para todas'), ident.igrejas.map((i) => linha(i.nome, i.nome, i.cor)))), el('label', { class: 'marcar todo' }, av, 'Avisar as congregações que tem material novo'), er), [['Cancelar', null], [b]], 'forma'); n.focus();
}
async function editarIgreja(i) {
  const n = el('input', { class: 'c', value: i?.nome || '', maxLength: 30, placeholder: 'AD500', disabled: !!i }), c = el('input', { class: 'c', type: 'color', value: i?.cor || '#2A74FF', style: 'height:42px' });
  const r = await caixa(i ? 'Cor da ' + i.nome : 'Nova congregação', el('div', { class: 'formu' }, el('label', { class: 'campo dois' }, 'Nome, igual ao da pasta na nuvem', n), el('label', { class: 'campo' }, 'Cor', c)), [['Cancelar', null], ['Salvar', () => [n.value.trim(), c.value], 'p']], 'forma');
  if (r) tenta(async () => { await P('igrejaSalvar', r[0], r[1]); recado('Salvo'); lerIdent(); })();
}
async function linkGrafica(m, fs) {
  if (!fs.length) return; const r = await caixa('Mandar para a gráfica', el('p', {}, `Cria um link de ${m.nome} que abre sem senha e vence em 7 dias. Quem recebe baixa só este material.`), [['Cancelar', null], ['Copiar o link', 'copiar'], ['Abrir no WhatsApp', 'zap', 'p']]); if (!r) return;
  tenta(async () => { const u = await P('idLink', m.id, fs.map((a) => a.id)); if (r === 'copiar') { await P('copiar', u); recado('Link copiado. Vence em 7 dias.'); } else P('whats', '', `${m.nome}: ${u}`); })();
}
async function quemBaixou(m) { const l = await P('idHistorico', m.id).catch(() => []); caixa('Quem baixou', l.length ? el('ul', {}, l.map((x) => el('li', {}, `${x.quem} · ${x.lugar}`, el('div', { class: 'fraco' }, `${dia(x.quando)}, ${hora(x.quando)} · ${x.arquivo}`)))) : el('p', {}, 'Ninguém baixou ainda.'), [['Fechar', null, 'p']]); }

const $ = (s, e = document) => e.querySelector(s), X = window.exibra, P = (o, ...a) => X.pedir(o, ...a);
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const x of f.flat()) if (x !== null && x !== undefined && x !== false) e.append(x); return e; };
const D = { sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400', lua: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z', sino: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4', cadeado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', manda: 'M4 12l16-7-5 15-3.500-6z', voltar: 'M15 6l-6 6 6 6', zap: 'M12 4a8 8 0 0 0-6.900 12L4 20l4.200-1A8 8 0 1 0 12 4zM9 9c0 3 3 6 6 6l1-1.500-2-1-1 .8c-1-.4-1.800-1.200-2.200-2.200l.8-1-1-2z', doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4', som: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', midias: 'M4 5h16v14H4zM10 9l5 3-5 3z', envios: 'M12 16V5m0 0 4 4m-4-4L8 9M5 15v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3', chat: 'M4 5h12v8H9l-3 3v-3H4zM19 9h1v8h-2v3l-3-3h-5v-1', ajustes: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1.500-2-3.500-2.300.8-1.700-1L14.500 4h-5L9 6.800l-1.700 1L5 7 3 10.500 5 12l-2 1.500L5 17l2.300-.8 1.700 1 .5 2.800h5l.5-2.800 1.700-1 2.300.8 2-3.500z', seta: 'M9 6l6 6-6 6', pasta: 'M3 7V6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', mais: 'M12 5v14M5 12h14', pontos: 'M12 6v.01M12 12v.01M12 18v.01', foto: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01', video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3z', toca: 'M8 5l11 7-11 7z', ok: 'M5 12l5 5L19 7', erro: 'M12 8v5m0 3v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', pausa: 'M9 6v12M15 6v12', fechar: 'M6 6l12 12M18 6L6 18', denovo: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', nome: 'M4 20h4L19 9l-4-4L4 16z', mover: 'M3 7V6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 13h6m-2-2 2 2-2 2', baixar: 'M12 4v11m0 0 4-4m-4 4-4-4M5 19h14', estrela: 'M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z' };
const ic = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (n === 'pontos') s.setAttribute('stroke-width', '3'); p.setAttribute('d', D[n]); s.append(p); return s; };
const bt = (t, f, c = '', i) => el('button', { class: 'b ' + c, onclick: f, type: 'button' }, i && ic(i), t);
const bi = (t, i, f, c = 'v') => el('button', { class: 'b i ' + c, onclick: f, title: t, 'aria-label': t, type: 'button' }, ic(i));
const G = 1073741824, tam = (n) => n >= G ? (n / G).toFixed(1).replace('.', ',').replace(',0', '') + ' GB' : n >= 1048576 ? Math.round(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const igual = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ehVideo = (n) => /\.(mp4|mov|m4v|webm)$/i.test(n), ehSom = (n) => /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(n), ehFoto = (n) => /\.(jpe?g|png)$/i.test(n), icone = (n) => ehVideo(n) ? 'video' : ehFoto(n) ? 'foto' : ehSom(n) ? 'som' : 'doc', grupo = (n) => ehVideo(n) ? 'videos' : ehFoto(n) ? 'fotos' : 'arquivos', dur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const dia = (d) => { d = new Date(d); const h = new Date(), o = new Date(h); o.setDate(h.getDate() - 1); return d.toDateString() === h.toDateString() ? 'Hoje' : d.toDateString() === o.toDateString() ? 'Ontem' : d.toLocaleDateString('pt-BR'); };
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const semTipo = (n) => n.replace(/\.[^.]+$/, '');
const VIVO = ['fila', 'preparando', 'enviando', 'esperando'];

let S = null, pagina = 'painel', pasta = '', sala = 'todas', abertas = new Set(), busca = '', tipo = 'tudo', ordem = 'novos', focada = true, rascunho = {}, historico = null, montado = '';
try { const m = JSON.parse(localStorage.getItem('lugar') || '{}'); pasta = m.pasta || ''; abertas = new Set(m.abertas || []); ordem = m.ordem || 'novos'; } catch { /* primeira vez */ }
const lembrar = () => { try { localStorage.setItem('lugar', JSON.stringify({ pasta, abertas: [...abertas], ordem })); } catch { /* ok */ } };
if (X.mac) document.documentElement.classList.add('mac');

function recado(texto, o = {}) { const r = el('div', { class: 'recado' + (o.ruim ? ' ruim' : '') }, el('span', {}, texto), o.botao && el('button', { onclick: () => { r.remove(); o.fazer(); } }, o.botao)); $('#recados').append(r); if ($('#recados').matches(':popover-open')) $('#recados').hidePopover(); $('#recados').showPopover(); while ($('#recados').children.length > 2) $('#recados').firstChild.remove(); setTimeout(() => r.remove(), o.tempo || (o.botao || o.ruim ? 9000 : 4500)); }
const tenta = (f) => async (...a) => { try { return await f(...a); } catch (e) { recado(e.message, { ruim: true }); } };
function caixa(titulo, corpo, botoes, largo) {
  const c = $('#caixa'); c.className = largo === true ? 'largo' : largo || '';
  c._fim?.(); return new Promise((fim) => { let r = null; c._fim = () => { c._fim = null; fim(r); }; const f = (v) => { r = v; c.close(); }; c.replaceChildren(titulo ? el('h2', {}, titulo) : '', ...[corpo].flat(), botoes.length ? el('div', { class: 'bs' }, botoes.map(([t, v, k]) => typeof t === 'string' ? el('button', { class: 'b ' + (k || ''), type: 'button', onclick: () => f(typeof v === 'function' ? v() : v) }, t) : t)) : ''); c.onclose = () => { if (c.open) return; c.replaceChildren(); c._fim?.(); }; if (!c.open) c.showModal(); });
}
async function perguntar(titulo, valor, botao, dica) { const i = el('input', { class: 'c', value: valor, maxLength: 120, 'aria-label': titulo }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#caixa .p').click(); } }); const p = caixa(titulo, [dica && el('p', {}, dica), i].filter(Boolean), [['Cancelar', null], [botao, () => i.value.trim(), 'p']]); i.focus(); i.select(); return p; }
function abrirMenu(e, itens) {
  fecharMenu(); const m = el('div', { class: 'menu', role: 'menu' }, itens.filter(Boolean).map(([t, i, f, c]) => el('button', { role: 'menuitem', class: c || '', onclick: () => { fecharMenu(); f(); } }, ic(i), t)));
  document.body.append(m); const r = e.type === 'contextmenu' ? { left: e.clientX, bottom: e.clientY, top: e.clientY } : e.currentTarget.getBoundingClientRect(), b = m.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - b.width - 8) + 'px'; m.style.top = (r.bottom + b.height > innerHeight - 8 ? Math.max(8, r.top - b.height) : r.bottom + 2) + 'px'; m.firstChild.focus();
  m.addEventListener('keydown', (k) => { const bs = [...m.children], n = bs.indexOf(document.activeElement); if (k.key === 'ArrowDown') bs[(n + 1) % bs.length].focus(); else if (k.key === 'ArrowUp') bs[(n - 1 + bs.length) % bs.length].focus(); else if (k.key === 'Escape') { fecharMenu(); } else return; k.preventDefault(); k.stopPropagation(); });
}
const fecharMenu = () => $('.menu')?.remove();
addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) fecharMenu(); }, true); addEventListener('blur', fecharMenu);

// ------------------------------------------------------------------ quadro geral
const pastaDe = (id) => S.nuvem.pastas.find((p) => p.id === id), igrejas = () => S.nuvem.pastas.filter((p) => p.nivel === 1).sort((a, b) => /^todas/i.test(b.nome) - /^todas/i.test(a.nome) || a.nome.localeCompare(b.nome, 'pt', { numeric: true }));
const partes = (ig) => S.nuvem.pastas.filter((p) => p.nivel === 2 && p.igrejaId === ig).sort((a, b) => a.nome.localeCompare(b.nome, 'pt', { numeric: true }));
const nomeLugar = (id) => { const p = pastaDe(id); return !p ? 'Todas as congregações' : p.nivel === 1 ? p.nome : `${p.igreja} › ${p.nome}`; };

async function atualizar() {
  try { S = await P('retrato'); } catch { return; }
  document.documentElement.dataset.tema = S.ajustes.tema;
  if (S.nuvem.pastas.length && !pastaDe(pasta)) { pasta = igrejas()[0]?.id || ''; abertas.add(pasta); }
  topo(); menuLado(); desenhar(); depoisDeAtualizar();
}
function topo() {
  const vivos = S.fila.filter((e) => VIVO.includes(e.estado)), lote = S.fila.filter((e) => VIVO.includes(e.estado) || e.estado === 'pronto'), a = $('#andamento');
  a.hidden = !vivos.length || !S.eu?.aprovado;
  if (vivos.length) {
    const t = lote.reduce((s, e) => s + e.total, 0) || 1, d = lote.reduce((s, e) => s + e.enviado, 0), v = vivos.reduce((s, e) => s + e.veloz, 0), p = Math.min(99, Math.floor(d / t * 100)), falta = v > 0 ? (t - d) / v : 0;
    const parado = vivos.every((e) => e.estado === 'esperando');
    $('.t', a).textContent = parado ? 'Esperando a internet voltar' : `Enviando ${lote.length - vivos.length + 1} de ${lote.length}  ·  ${p}%` + (v > 0 ? `  ·  ${(v / 1e6).toFixed(1).replace('.', ',')} MB/s  ·  ${falta < 90 ? 'menos de 2 min' : falta < 5400 ? Math.round(falta / 60) + ' min' : (falta / 3600).toFixed(1).replace('.', ',') + ' h'}` : '');
    $('.barra i', a).style.width = d / t * 100 + '%'; a.title = 'Ver os envios';
  }
  const e = $('#estado'); e.className = S.problema ? 'ruim' : S.eu?.aprovado ? '' : 'espera';
  $('span', e).textContent = !S.dentro ? '' : S.problema ? 'Sem conexão' : S.eu?.aprovado ? 'Tudo certo' : 'Esperando autorização'; e.title = S.problema || ''; $('i', e).hidden = !S.dentro;
}
function menuLado() {
  const n = Object.values(S.naoLidas).reduce((a, b) => a + b, 0), er = S.fila.filter((e) => e.estado === 'erro').length, liberado = S.eu?.aprovado || (S.dentro && S.nuvem.pastas.length && S.problema);
  document.body.classList.toggle('semmenu', !liberado); $('#quem').textContent = liberado ? quemSou() : '';
  $('#menu').hidden = !liberado;
  const chave = JSON.stringify([pagina, itensDoMenu(n, er)]); if ($('#menu').dataset.k === chave) return; $('#menu').dataset.k = chave;
  $('#menu').replaceChildren(...itensDoMenu(n, er).map(([k, t, q, c]) => el('button', { class: c || '', 'aria-current': pagina === k ? 'page' : null, onclick: () => ir(k), 'aria-label': q ? `${t}, ${q}` : t }, el('img', { src: `img/m-${k}.png`, alt: '' }), el('span', { class: 'nm' }, t), q ? el('span', { class: 'num' }, q > 99 ? '99+' : q) : null)));
}
function ir(p) { if (pagina === 'chat' && p !== 'chat') P('olhando', false); pagina = p; if (p === 'chat') P('olhando', true); if (p === 'envios') verHistorico(); montado = ''; menuLado(); desenhar(); }
function desenhar() {
  const liberado = S.eu?.aprovado || (S.dentro && S.nuvem.pastas.length && S.problema), v = !S.dentro ? 'entrar' : !liberado ? 'esperar' : itensDoMenu(0, 0).some((i) => i[0] === pagina) ? pagina : (pagina = 'painel');
  const novo = montado !== v; montado = v;
  if (novo) $('#pagina').replaceChildren();
  ({ painel: vPainel, pedidos: vPedidos, calendario: vCalendario, artes: vArtes, usuarios: vUsuarios, identidade: vIdentidade, entrar: vEntrar, esperar: vEsperar, midias: vMidias, envios: vEnvios, chat: vChat, ajustes: vAjustes })[v](novo);
}
/** Troca só o que mudou de uma lista (guarda rolagem e foco). */
function lista(pai, itens, chave, assinatura, criar) {
  const antes = new Map([...pai.children].map((c) => [c.dataset.id, c])); let ant = null;
  for (const i of itens) { const k = String(chave(i)), a = String(assinatura(i)); let c = antes.get(k); antes.delete(k); if (!c || c.dataset.a !== a) { const n = criar(i); n.dataset.id = k; n.dataset.a = a; if (c) c.replaceWith(n); c = n; } if ((ant ? ant.nextSibling : pai.firstChild) !== c) pai.insertBefore(c, ant ? ant.nextSibling : pai.firstChild); ant = c; }
  for (const c of antes.values()) c.remove();
}

// ------------------------------------------------------------------ entrada
function vEntrar(novo) {
  if (!novo) return;
  if (!semUsuario) return entradaComSenha();
  const nome = el('input', { class: 'c', value: S.nome || '', maxLength: 60, placeholder: 'Diego', autocomplete: 'off' }), er = el('p', { class: 'errado' });
  const b = bt('Entrar', async () => { b.disabled = true; er.textContent = ''; try { await P('entrar', nome.value); await atualizar(); } catch (e) { er.textContent = e.message; } b.disabled = false; }, 'p');
  nome.addEventListener('keydown', (e) => { if (e.key === 'Enter') b.click(); });
  $('#pagina').append(el('div', { class: 'entrada' }, el('h1', {}, 'As mídias da igreja saem daqui'), el('p', { class: 'fraco' }, 'Solte os vídeos, as fotos e os documentos na pasta certa. Eles sobem para a nuvem e chegam sozinhos ao Exibra de cada congregação.'), el('label', {}, 'Seu nome (aparece no chat e nos envios)', nome), el('div', { class: 'lado' }, b, bt('Voltar', () => { semUsuario = false; montado = ''; desenhar(); }, 'v')), er)); nome.focus();
}
function vEsperar(novo) {
  if (novo) $('#pagina').append(el('div', { class: 'entrada', style: 'justify-items:start' }, el('div', { class: 'girando' }), el('h1', {}), el('p', { class: 'fraco' }), bt('Cancelar o pedido', () => P('sairDoChat'))));
  $('.entrada h1').textContent = S.problema ? 'Ainda não conectou' : S.eu ? `Pedido enviado, ${S.nome}` : 'Conectando…';
  $('.entrada p').textContent = S.problema || (S.eu ? 'Falta o dono do sistema autorizar este computador: no Exibra dele, em Chat › Computadores. Assim que ele autorizar, o programa abre aqui sozinho.' : 'Falando com o servidor.');
}

// ------------------------------------------------------------------ mídias
function escolherPasta(id) { pasta = id; const p = pastaDe(id); if (p) abertas.add(p.igrejaId); busca = ''; const b = $('#busca'); if (b) b.value = ''; lembrar(); const r = $('.rolo'); if (r) r.scrollTop = 0; desenhar(); }
function vMidias(novo) {
  if (novo) {
    const b = el('input', { id: 'busca', class: 'c', type: 'search', placeholder: 'Procurar em todas as pastas', 'aria-label': 'Procurar', value: busca, oninput: () => { busca = b.value; desenhar(); } });
    const o = el('select', { class: 'b', 'aria-label': 'Ordem', onchange: () => { ordem = o.value; lembrar(); desenhar(); } }, [['novos', 'Mais novos'], ['nome', 'Nome'], ['tamanho', 'Tamanho']].map(([v, t]) => el('option', { value: v, selected: ordem === v }, t)));
    $('#pagina').append(el('aside', { id: 'arvore' }, el('div', { class: 'lista' }), el('div', { class: 'espaco' })),
      el('section', { id: 'acervo' }, el('div', { class: 'cab' }, el('h1', {}), bi('Atualizar a lista', 'denovo', tenta(async () => { await P('listar'); recado('Lista atualizada'); }), ''), bt('Nova pasta', novaPasta, '', 'pasta'), bt('Enviar arquivos', tenta(async () => enviar(pasta, await P('escolher'))), 'p', 'envios')),
        el('div', { class: 'filtros' }, b, el('div', { class: 'seg', role: 'group', 'aria-label': 'Tipo' }, [['tudo', 'Tudo'], ['videos', 'Vídeos'], ['fotos', 'Fotos'], ['arquivos', 'Arquivos']].map(([v, t]) => el('button', { 'data-v': v, onclick: () => { tipo = v; desenhar(); } }, t))), o),
        el('div', { class: 'rolo' }, el('div', { class: 'pastas' }), el('div', { class: 'grade' }), el('div', { class: 'vazio' }))));
  }
  const conta = new Map(); for (const a of S.nuvem.arquivos) { conta.set(a.pasta, (conta.get(a.pasta) || 0) + 1); const p = pastaDe(a.pasta); if (p?.nivel === 2) conta.set(p.igrejaId, (conta.get(p.igrejaId) || 0) + 1); }
  const linhas = []; const fav = S.nuvem.pastas.filter((p) => S.ajustes.favoritas.includes(p.id));
  for (const p of fav) linhas.push({ k: 'f' + p.id, id: p.id, nome: p.nivel === 1 ? p.nome : `${p.nome} (${p.igreja})`, fav: 1 });
  for (const i of igrejas()) { linhas.push({ k: i.id, id: i.id, nome: i.nome, ig: 1, ab: abertas.has(i.id) }); if (abertas.has(i.id)) for (const d of partes(i.id)) linhas.push({ k: d.id, id: d.id, nome: d.nome }); }
  lista($('#arvore .lista'), linhas, (l) => l.k, (l) => JSON.stringify([l, conta.get(l.id), pasta === l.id && !busca]), (l) => {
    const e = el('button', { class: l.ig ? 'ig' : 'dp', style: l.fav ? 'padding-left:8px' : null, 'data-pasta': l.id, title: l.nome, 'aria-current': pasta === l.id && !busca ? 'true' : null, 'aria-expanded': l.ig ? String(l.ab) : null,
      onclick: () => { if (l.ig) { if (pasta === l.id && abertas.has(l.id) && !busca) { abertas.delete(l.id); lembrar(); desenhar(); } else escolherPasta(l.id); } else escolherPasta(l.id); },
      oncontextmenu: (ev) => { ev.preventDefault(); abrirMenu(ev, [[S.ajustes.favoritas.includes(l.id) ? 'Tirar dos favoritos' : 'Pôr nos favoritos', 'estrela', async () => { await P('ajustar', 'favorita', l.id); }]]); } }, l.fav ? ic('estrela') : l.ig ? ic('seta') : null, el('span', {}, l.nome), el('span', { class: 'qt' }, conta.get(l.id) || ''));
    return e;
  });
  const q = S.nuvem.espaco; $('.espaco').hidden = !q?.total;
  if (q?.total) $('.espaco').replaceChildren(el('span', {}, `${tam(q.usado)} usados de ${tam(q.total)}`), el('span', { class: 'barra' }, el('i', { style: `width:${Math.max(1, q.usado / q.total * 100)}%` })));
  const p = pastaDe(pasta), h = $('#acervo h1');
  h.replaceChildren(busca ? 'Resultado da procura' : p ? (p.nivel === 1 ? p.nome : p.nome) : 'Mídias', el('small', {}, busca ? 'Em todas as congregações' : !p ? '' : p.nivel === 1 ? (/^todas/i.test(p.nome) ? 'O que estiver aqui vai para todas as congregações' : 'Só esta congregação recebe') : /^todas/i.test(p.igreja) ? `${p.igreja} recebem` : `Só ${p.igreja} recebe`));
  for (const b of document.querySelectorAll('.seg button')) b.setAttribute('aria-pressed', String(b.dataset.v === tipo));
  let as = S.nuvem.arquivos.filter((a) => busca ? igual(a.nome + ' ' + nomeLugar(a.pasta)).includes(igual(busca.trim())) : a.pasta === pasta);
  const semFiltro = as.length; if (tipo !== 'tudo') as = as.filter((a) => grupo(a.nome) === tipo);
  as.sort(ordem === 'nome' ? (a, b) => a.nome.localeCompare(b.nome, 'pt', { numeric: true }) : ordem === 'tamanho' ? (a, b) => b.tamanho - a.tamanho : (a, b) => (b.criado || '').localeCompare(a.criado || ''));
  const ps = !busca && p?.nivel === 1 ? partes(p.id) : []; $('.pastas').hidden = !ps.length;
  lista($('.pastas'), ps, (d) => d.id, (d) => d.nome + conta.get(d.id), (d) => el('button', { class: 'pasta', 'data-pasta': d.id, onclick: () => escolherPasta(d.id) }, ic('pasta'), el('span', {}, d.nome), el('small', { class: 'qt' }, conta.get(d.id) || '')));
  lista($('.grade'), as.slice(0, 600), (a) => a.id, (a) => JSON.stringify([a, !!busca]), cartao);
  const z = $('.vazio'); z.hidden = as.length > 0 || (ps.length > 0 && !semFiltro);
  if (!z.hidden) z.replaceChildren(ic(busca ? 'midias' : 'envios'), el('b', {}, busca ? 'Nada com esse nome' : semFiltro ? (tipo === 'fotos' ? 'Nenhuma foto nesta pasta' : tipo === 'videos' ? 'Nenhum vídeo nesta pasta' : 'Nenhum arquivo nesta pasta') : 'Solte os arquivos aqui'), el('span', {}, busca ? 'Tente outra palavra.' : semFiltro ? '' : 'Vídeo, foto, PDF, PowerPoint, Word, Excel, texto e música, de até 600 MB cada. O Exibra das congregações baixa sozinho em até 15 minutos.'), !busca && !semFiltro ? bt('Escolher no computador', tenta(async () => enviar(pasta, await P('escolher'))), 'p') : '');
}
function cartao(a) {
  const v = ehVideo(a.nome), novo = a.criado && Date.now() - new Date(a.criado) < 86400000;
  const f = el('button', { class: 'foto', onclick: () => ver(a), 'aria-label': 'Ver ' + a.nome }, ic(icone(a.nome)), !v && !ehFoto(a.nome) ? el('span', { class: 'tp' }, a.nome.split('.').pop().toUpperCase()) : null, v && a.duracao ? el('span', { class: 'tp' }, dur(a.duracao)) : null, v ? el('span', { class: 'toca' }, ic('toca')) : null, novo ? el('span', { class: 'novo' }, 'Novo') : null);
  const im = el('img', { loading: 'lazy', alt: '', referrerpolicy: 'no-referrer', src: `https://drive.google.com/thumbnail?id=${a.id}&sz=w480` }); let vez = 0;
  im.addEventListener('error', () => { im.remove(); if (vez++ < 6 && novo) setTimeout(() => { im.src = `https://drive.google.com/thumbnail?id=${a.id}&sz=w480&v=${vez}`; f.prepend(im); }, 15000 * vez); }); if (ehSom(a.nome)) im.removeAttribute('src'); else f.prepend(im); f.prepend(f.querySelector('svg'));
  const itens = () => [[ehSom(a.nome) ? 'Ouvir' : 'Ver', v || ehSom(a.nome) ? 'toca' : icone(a.nome), () => ver(a)], ['Baixar', 'baixar', tenta(() => P('baixar', a.id))], ['Trocar o nome', 'nome', async () => { const n = await perguntar('Trocar o nome', semTipo(a.nome), 'Salvar'); if (n && n !== semTipo(a.nome)) tenta(() => P('renomear', a.id, n))(); }], ['Mover para outra pasta', 'mover', () => mover(a)], ['Apagar da nuvem', 'lixo', () => apagar(a), 'perigo']];
  return el('article', { class: 'mid', oncontextmenu: (e) => { e.preventDefault(); abrirMenu(e, itens()); } }, f, el('div', { class: 'inf' }, el('div', { title: a.nome }, el('b', {}, semTipo(a.nome)), el('small', {}, busca ? nomeLugar(a.pasta) : [tam(a.tamanho), a.largura ? `${a.largura}×${a.altura}` : '', a.criado ? dia(a.criado) : ''].filter(Boolean).join('  ·  '))), bi('Mais opções', 'pontos', (e) => abrirMenu(e, itens()))));
}
function ver(a) {
  const u = `https://drive.usercontent.google.com/download?id=${a.id}&export=download&confirm=t`; let m;
  if (ehVideo(a.nome)) { m = el('video', { controls: true, autoplay: true, loop: true, poster: `https://drive.google.com/thumbnail?id=${a.id}&sz=w1280` }); m.src = u; m.addEventListener('error', () => { const i = el('img', { src: `https://drive.google.com/thumbnail?id=${a.id}&sz=w1280`, alt: '' }); m.replaceWith(i); if ($('#caixa').open) recado('Este vídeo não toca aqui. Baixe para assistir.'); }); }
  else if (ehSom(a.nome)) { m = el('audio', { controls: true, autoplay: true, style: 'width:100%' }); m.src = u; m.addEventListener('error', () => { if ($('#caixa').open) recado('Esta música não toca aqui. Baixe para ouvir.'); }); }
  else m = el('img', { src: `https://drive.google.com/thumbnail?id=${a.id}&sz=w1600`, alt: a.nome, referrerpolicy: 'no-referrer' });
  caixa('', m, [[el('b', {}, a.nome)], ['Baixar', 'baixar'], ['Fechar', null, 'p']], true).then((r) => { if (r === 'baixar') tenta(() => P('baixar', a.id))(); });
}
async function apagar(a) {
  if (!await caixa('Apagar da nuvem?', el('p', {}, `${a.nome} sai da pasta ${nomeLugar(a.pasta)}. Os computadores que já baixaram continuam com ele. Fica 30 dias na lixeira do Drive.`), [['Cancelar', false], ['Apagar', true, 'p']])) return;
  try { const v = await P('apagar', a.id); recado('Apagado: ' + a.nome, { botao: 'Desfazer', fazer: tenta(() => P('restaurar', v || a)) }); } catch (e) { recado(e.message, { ruim: true }); }
}
async function mover(a) {
  const s = el('select', { class: 'c', 'aria-label': 'Pasta' }, igrejas().map((i) => el('optgroup', { label: i.nome }, [i, ...partes(i.id)].map((p) => el('option', { value: p.id, selected: p.id === a.pasta }, p.nivel === 1 ? `${p.nome} (fora das pastas)` : p.nome)))));
  const d = await caixa('Mover para', [el('p', {}, a.nome), s], [['Cancelar', null], ['Mover', () => s.value, 'p']]); if (d && d !== a.pasta) tenta(async () => { await P('mover', a.id, d); recado('Movido para ' + nomeLugar(d)); })();
}
async function novaPasta() { const p = pastaDe(pasta); if (!p) return; const n = await perguntar('Nova pasta', '', 'Criar', `Dentro de ${p.igreja}. Nas congregações ela aparece em Mídias.`); if (n) tenta(async () => { const r = await P('criarPasta', p.igrejaId, n); await atualizar(); escolherPasta(r.id); recado(r.ja ? 'Essa pasta já existia' : 'Pasta criada'); })(); }

async function enviar(onde, caminhos) {
  if (!caminhos?.length) return; if (!pastaDe(onde)) { recado('Escolha primeiro uma pasta.', { ruim: true }); return; }
  let l; try { l = await P('conferir', onde, caminhos); } catch (e) { recado(e.message, { ruim: true }); return; }
  const ruins = l.filter((x) => x.erro), bons = l.filter((x) => !x.erro), rep = bons.filter((x) => x.repetido); let jeito = 'manter';
  if (ruins.length && !(await caixa(bons.length ? `${ruins.length === 1 ? '1 arquivo não serve' : ruins.length + ' arquivos não servem'}` : ruins.length === 1 ? 'Este arquivo não serve' : 'Estes arquivos não servem', el('ul', {}, ruins.slice(0, 50).map((x) => el('li', {}, x.nome, el('small', {}, x.erro)))), bons.length ? [['Cancelar', false], [`Enviar ${bons.length === 1 ? 'o outro' : `os outros ${bons.length}`}`, true, 'p']] : [['Entendi', false, 'p']]))) return;
  if (!bons.length) { if (!ruins.length) recado('Não achei nenhum arquivo aí.', { ruim: true }); return; }
  if (rep.length) { jeito = await caixa(rep.length === 1 ? 'Já existe um arquivo com esse nome' : `${rep.length} arquivos já existem`, [el('p', {}, `Na pasta ${nomeLugar(onde)}:`), el('ul', {}, rep.slice(0, 30).map((x) => el('li', {}, x.nome)))], [['Pular', 'pular'], ['Manter os dois', 'manter'], ['Trocar pelo novo', 'trocar', 'p']]); if (!jeito) return; }
  try { const n = await P('enviar', onde, bons.map((x) => x.caminho), jeito); if (n) recado(`Enviando ${n === 1 ? '1 arquivo' : n + ' arquivos'} para ${nomeLugar(onde)}`, { tempo: 4500, botao: 'Ver envios', fazer: () => ir('envios') }); } catch (e) { recado(e.message, { ruim: true }); }
}
let sobre = 0; const temArquivo = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', (e) => { if (!temArquivo(e)) return; e.preventDefault(); sobre++; }); addEventListener('dragleave', () => { if (--sobre <= 0) { sobre = 0; $('#soltar').hidden = true; tirarAlvo(); } });
const tirarAlvo = () => document.querySelectorAll('.alvo').forEach((x) => x.classList.remove('alvo'));
let alvo = '', abreT; addEventListener('dragover', (e) => {
  if (!temArquivo(e) || soltaNoPedido(e, false)) return; e.preventDefault(); const pode = S?.eu?.aprovado && montado === 'midias' && !$('#caixa').open; e.dataTransfer.dropEffect = pode ? 'copy' : 'none'; if (!pode) return;
  const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-pasta]'), id = b?.dataset.pasta || pasta; if (b && !b.classList.contains('alvo') || !b && $('.alvo')) { tirarAlvo(); b?.classList.add('alvo'); clearTimeout(abreT); if (b?.classList.contains('ig') && !abertas.has(id)) abreT = setTimeout(() => { abertas.add(id); desenhar(); }, 700); } alvo = id;
  const s = $('#soltar'), naArvore = !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#arvore,.pastas'); s.hidden = naArvore; $('b', s).textContent = nomeLugar(id); $('span', s).textContent = 'Solte para enviar. Ou arraste até outra pasta, na esquerda.';
});
addEventListener('drop', (e) => { if (!temArquivo(e)) return; e.preventDefault(); if (soltaNoPedido(e, true)) { sobre = 0; return; } sobre = 0; clearTimeout(abreT); $('#soltar').hidden = true; tirarAlvo(); if (!S?.eu?.aprovado) return; if (montado !== 'midias') { recado('Abra a página Mídias para enviar.', { ruim: true }); return; } enviar(alvo || pasta, [...e.dataTransfer.files].map((f) => X.caminho(f)).filter(Boolean)); });

// ------------------------------------------------------------------ envios
const verHistorico = async () => { try { historico = await P('historico'); } catch { historico = historico || []; } if (montado === 'envios') desenhar(); };
function vEnvios(novo) {
  if (novo) $('#pagina').append(el('div', { class: 'folha' }, el('div', {}, el('div', { style: 'display:flex;gap:10px;align-items:center;min-height:36px' }, el('h1', { style: 'margin-right:auto' }, 'Envios'), bt('Limpar os prontos', () => P('limparProntos'))), el('div', { id: 'fila' }), el('p', { id: 'nada', class: 'fraco', style: 'margin-top:10px' }, 'Nada sendo enviado agora.'), el('h2', {}, 'Histórico da equipe'), el('div', { id: 'hist' }))));
  const T = { fila: 'Na fila', preparando: 'Preparando', enviando: 'Enviando', esperando: '', pausado: 'Pausado', pronto: 'Na nuvem', erro: '' }, peso = { enviando: 0, preparando: 0, esperando: 1, fila: 2, erro: 3, pausado: 4, pronto: 5 };
  const f = S.fila.map((e, i) => ({ ...e, i })).sort((a, b) => peso[a.estado] - peso[b.estado] || a.i - b.i);
  $('#nada').hidden = f.length > 0; $('.folha .b').hidden = !f.some((e) => e.estado === 'pronto' || (e.estado === 'erro' && e.fatal));
  lista($('#fila'), f, (e) => e.id, (e) => JSON.stringify([e.estado, e.erro, e.nome, e.lugar]), (e) => el('div', { class: `linha ${e.estado}` }, ic(e.estado === 'pronto' ? 'ok' : e.estado === 'erro' ? 'erro' : icone(e.nome)), el('div', {}, el('b', { title: e.nome }, e.nome), el('small', { class: 'st' }), ['pronto', 'erro'].includes(e.estado) ? null : el('span', { class: 'barra' }, el('i'))),
    ['fila', 'preparando', 'enviando', 'esperando'].includes(e.estado) ? bi('Pausar', 'pausa', () => P('pausar', e.id)) : null, e.estado === 'pausado' || (e.estado === 'erro' && !e.fatal) ? bi(e.estado === 'erro' ? 'Tentar de novo' : 'Continuar', e.estado === 'erro' ? 'denovo' : 'toca', () => P('continuar', e.id)) : null, bi(e.estado === 'pronto' || e.estado === 'erro' ? 'Tirar da lista' : 'Cancelar o envio', 'fechar', async () => { if (e.estado !== 'pronto' && e.estado !== 'erro' && !await caixa('Cancelar este envio?', el('p', {}, e.nome), [['Continuar enviando', false], ['Cancelar o envio', true, 'p']])) return; P('cancelar', e.id); })));
  for (const e of f) { const c = $(`#fila [data-id="${e.id}"]`), p = e.total ? e.enviado / e.total * 100 : 0; $('.st', c).textContent = [e.lugar, e.erro || T[e.estado], e.estado === 'enviando' ? `${Math.floor(p)}% de ${tam(e.total)}` + (e.veloz ? ` a ${(e.veloz / 1e6).toFixed(1).replace('.', ',')} MB/s` : '') : tam(e.total), e.daPasta ? 'da pasta do computador' : ''].filter(Boolean).join('  ·  '); const i = $('.barra i', c); if (i) i.style.width = p + '%'; }
  const h = historico || []; if (!historico) $('#hist').replaceChildren(el('p', { class: 'fraco' }, 'Carregando…')); else if (!h.length) $('#hist').replaceChildren(el('p', { class: 'fraco' }, 'O que a equipe enviar, apagar ou mover aparece aqui.')); else lista($('#hist'), h.slice(0, 100), (x) => x.id, () => 1, (x) => el('div', { class: 'linha' }, ic({ enviou: 'envios', apagou: 'lixo', renomeou: 'nome', moveu: 'mover' }[x.acao] || 'pasta'), el('div', {}, el('b', { title: x.nome }, x.nome), el('small', {}, `${x.autor} ${x.acao}  ·  ${x.lugar}  ·  ${dia(x.criado)} ${hora(x.criado)}`)), x.tamanho ? el('span', { class: 'fraco' }, tam(x.tamanho)) : null));
}

// ------------------------------------------------------------------ chat
function vChat(novo) {
  const salas = salasDoChat(); if (!salas.some((s) => s[0] === sala)) sala = salas[0]?.[0] || 'todas';
  if (novo) {
    P('olhando', true);
    const t = el('textarea', { class: 'c', rows: 1, maxLength: 2000, placeholder: 'Escreva uma mensagem', 'aria-label': 'Mensagem', oninput: () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; rascunho[sala] = t.value; }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); b.click(); } } }), av = el('small', { role: 'status' });
    let codigo = '', de = ''; const b = bt('Enviar', async () => { const x = t.value.trim(), s = sala; if (!x || b.disabled) return; if (de !== s + x) { codigo = crypto.randomUUID(); de = s + x; } b.disabled = true; av.textContent = ''; try { await P('falar', s, x, codigo); de = ''; if (t.value.trim() === x) { t.value = ''; t.style.height = 'auto'; } rascunho[s] = ''; $('#falas').scrollTop = 1e9; } catch (e) { av.textContent = 'Não enviou. ' + e.message; } b.disabled = false; t.focus(); }, 'p');
    $('#pagina').append(el('aside', { id: 'salas' }), el('section', { id: 'conversa' }, el('div', { class: 'cab' }, el('h1', {})), el('div', { id: 'falas', role: 'log' }), el('div', { class: 'escreve' }, t, b, av))); t.value = rascunho[sala] || ''; t.focus();
  }
  lista($('#salas'), salas, (s) => s[0], (s) => JSON.stringify([s, sala === s[0]]), ([k, n, d, q]) => el('button', { 'aria-current': sala === k ? 'true' : null, onclick: () => { if (sala === k) return; sala = k; $('#falas').replaceChildren(); $('.escreve textarea').value = rascunho[k] || ''; desenhar(); $('#falas').scrollTop = 1e9; $('.escreve textarea').focus(); } }, el('span', {}, n, el('small', {}, d)), q ? el('span', { class: 'num' }, q) : null));
  const at = salas.find((s) => s[0] === sala); $('#conversa h1').replaceChildren(at[1], el('small', {}, at[2]));
  const f = $('#falas'), noFim = !f.children.length || f.scrollTop + f.clientHeight >= f.scrollHeight - 60, ms = S.mensagens.filter((m) => m.sala === sala).slice(-400), itens = []; let ant = '';
  for (const m of ms) { const d = dia(m.criado); if (d !== ant) { itens.push({ dia: d, id: 'd' + d }); ant = d; } itens.push(m); }
  if (!ms.length) itens.push({ dia: 'Ninguém escreveu aqui ainda.', id: 'vazio' });
  lista(f, itens, (i) => i.id, (i) => i.dia || (i.apagada ? 'x' : 'm'), (m) => m.dia ? el('div', { class: 'dia' }, m.dia) : el('div', { class: 'fala' + (m.meu ? ' meu' : '') + (m.apagada ? ' ap' : ''), oncontextmenu: m.apagada ? null : (e) => { if (String(getSelection())) return; e.preventDefault(); e.stopPropagation(); abrirMenu(e, [['Copiar', 'nome', () => navigator.clipboard.writeText(m.texto)], m.meu && ['Apagar para todos', 'lixo', tenta(() => P('apagarMensagem', m.id)), 'perigo']]); } }, m.meu ? null : el('small', {}, `${m.autor} · ${m.papel === 'dono' ? 'Dono do sistema' : m.papel === 'sede' ? 'Sede' : m.papel === 'lider' ? 'Departamento' : m.igreja === 'MIDIA' ? 'Mídia' : m.igreja}`), el('p', {}, m.apagada ? 'Mensagem apagada' : comLinks(m.texto)), el('small', { class: 'h' }, hora(m.criado))));
  if (noFim) f.scrollTop = 1e9;
  if (focada && S.naoLidas[sala]) P('lida', sala);
}
const comLinks = (t) => { const f = document.createDocumentFragment(); let u = 0; for (const m of t.matchAll(/https:\/\/[^\s<>"]+/g)) { f.append(t.slice(u, m.index), el('a', { class: 'lk', href: m[0], target: '_blank', rel: 'noreferrer' }, m[0])); u = m.index + m[0].length; } f.append(t.slice(u)); return f; };

// ------------------------------------------------------------------ ajustes
function vAjustes(novo) {
  const a = S.ajustes, k = JSON.stringify([a, S.nome, S.novaVersao, S.versao]), f = $('.folha'); if (!novo && f?.dataset.k === k) return; const rol = f?.scrollTop || 0;
  const chave = (nome, v, faz) => { const i = el('input', { type: 'checkbox', checked: v, 'aria-label': nome }); i.addEventListener('change', async () => { try { await faz(i.checked); } catch (e) { i.checked = !i.checked; recado(e.message, { ruim: true }); } }); return el('label', { class: 'chave' }, i, el('i')); };
  const lin = (t, d, ...c) => el('div', { class: 'linha' }, el('div', {}, el('b', {}, t), d ? el('small', { class: 'quebra' }, d) : null), ...c);
  const n = el('div', { class: 'folha' }, el('div', {}, el('h1', {}, 'Ajustes'),
    S.novaVersao ? el('div', {}, el('h2', {}, 'Versão nova'), lin(`Exibra Mídias ${S.novaVersao.versao} está pronto`, S.novaVersao.novidades.join(' '), bt('Reabrir e atualizar', () => P('reabrir'), 'p'))) : null,
    S.eu?.papel === 'lider' || X.web ? null : el('h2', {}, 'Pasta do computador'), S.eu?.papel === 'lider' || X.web ? null : lin('Subir sozinho o que eu puser na pasta', 'Cria no computador as mesmas pastas da nuvem. O arquivo que você guardar nelas sobe sozinho. Apagar no computador não apaga na nuvem.', chave('Subir sozinho', a.pastaLigada, (v) => P('ligarPasta', v))), a.pastaLigada && S.eu?.papel !== 'lider' ? lin('Onde fica', a.pasta, bt('Abrir', tenta(() => P('abrirPasta'))), bt('Trocar', tenta(() => P('trocarPasta')))) : null,
    el('h2', {}, 'Programa'), S.comLogin ? lin('Sua senha', `Usuário: ${S.pd.pessoa?.login || ''}`, bt('Trocar a senha', () => trocarSenha())) : lin('Seu nome', S.nome, bt('Trocar', async () => { const x = await perguntar('Seu nome', S.nome, 'Salvar'); if (x) tenta(() => P('ajustar', 'nome', x))(); })), S.eu?.papel === 'lider' || X.web ? null : lin('Avisar no chat quando terminar um envio', 'Escreve em Todas as congregações o que chegou e em qual pasta.', chave('Avisar no chat', a.avisarChat, (v) => P('ajustar', 'avisarChat', v))), X.web ? lin('Avisos neste aparelho', a.avisos === 'granted' ? 'Ligados. Chegam enquanto o aplicativo está aberto, mesmo em outra janela.' : 'Mostra um aviso quando chegar pedido, arte para aprovar ou mensagem.', a.avisos === 'granted' ? null : bt('Ligar', tenta(() => P('ajustar', 'avisos')))) : lin('Abrir junto com o computador', 'Fica escondido, pronto para enviar e receber mensagens.', chave('Abrir junto com o computador', a.iniciar, (v) => P('ajustar', 'iniciar', v))),
    lin('Cores', '', el('div', { class: 'seg' }, [['vidro', 'Vidro azul'], ['grafite', 'Vidro escuro'], ['claro', 'Vidro claro']].map(([v, t]) => el('button', { 'aria-pressed': String(a.tema === v), onclick: () => P('ajustar', 'tema', v).then(atualizar) }, t)))),
    el('h2', {}, 'Sobre'), lin('Exibra Mídias ' + S.versao, 'As versões novas chegam sozinhas.', X.web ? null : bt('Procurar atualização', tenta(async (e) => { const b = e.currentTarget; b.disabled = true; try { const v = await P('procurarVersao'); recado(v ? `A versão ${v.versao} está pronta.` : 'Você já tem a versão mais nova.'); } finally { b.disabled = false; } }))), X.web ? null : lin('Registro do programa', 'Se algo der errado, mande este arquivo para o suporte.', bt('Mostrar', tenta(() => P('registro')))), lin('Sair desta conta', (X.web ? 'Este aparelho' : 'Este computador') + ' para de enviar e de receber mensagens.', bt('Sair', async () => { if (await caixa('Sair desta conta?', el('p', {}, 'Os envios que faltam ficam parados até você entrar de novo.'), [['Cancelar', false], ['Sair', true, 'p']])) P('sairDoChat'); }))));
  n.dataset.k = k; if (f) f.replaceWith(n); else $('#pagina').append(n); n.scrollTop = rol;
}

// ------------------------------------------------------------------ começo
let t; X.ouvir((tp, v) => {
  if (tp === 'mudou') { if (!t) t = setTimeout(() => { t = null; atualizar(); }, 80); } else if (tp === 'ir') { if (v.startsWith('pedido:')) { ir('pedidos'); abrirPedido(Number(v.slice(7))); } else ir(v); } else if (tp === 'avisou') recado(v.titulo, v.pedido ? { botao: 'Abrir', fazer: () => abrirPedido(v.pedido) } : {}); else if (tp === 'foco') { focada = v; if (v && montado === 'chat') desenhar(); }
  else if (tp === 'recado') recado(v.texto, { ruim: v.ruim, botao: v.abrir ? 'Mostrar' : '', fazer: () => P('mostrarArquivo', v.abrir) }); else if (tp === 'terminou') { recado(v === 1 ? 'Pronto: o arquivo está na nuvem' : `Pronto: ${v} arquivos na nuvem`); if (montado === 'envios') verHistorico(); }
  else if (tp === 'versao') { atualizar(); recado(`Versão ${v.versao} pronta`, { botao: 'Atualizar', fazer: () => P('reabrir') }); }
});
$('#andamento').addEventListener('click', () => ir('envios'));
atualizar().then(() => { P('pronta'); if (S?.dentro && S.nuvem.pastas.length && !S.eu) { S.problema = S.problema || ''; } X.abriu?.(); });
