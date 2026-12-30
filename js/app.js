/* Tela do SapiLab: trilha de blocos, tabuleiro, palco e painéis. */
{
  const B = SapiBlocos, M = SapiMotor, R = SapiRobo, H = SapiTempo, $ = (i) => document.getElementById(i);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let des = B.DESAFIOS[0], prog = des.ini(), cat = 'mov', cursor = 'raiz', hist = [], salvos = {}, obstLivre = [[4, 2]], m, rodando = false, pare = false, agora = '', luz = 0, audio;

  // ---------- guardar ----------
  const estado = () => ({ d: des.id, prog, obstLivre, salvos: { ...salvos, [des.id]: prog } });
  const guarda = () => { salvos[des.id] = prog; try { localStorage.setItem('sapilab', JSON.stringify(estado())); } catch {} };
  const abre = (e) => {
    if (!e || typeof e !== 'object') return;
    if (Array.isArray(e.obstLivre)) obstLivre = e.obstLivre.filter((o) => Array.isArray(o) && o.length === 2 && o.every((v) => Number.isInteger(v) && v >= 0 && v <= 5)).slice(0, 40);
    for (const d of B.DESAFIOS) if (e.salvos && e.salvos[d.id]) salvos[d.id] = B.limpar(e.salvos[d.id]);
    des = B.DESAFIOS.find((d) => d.id === e.d) || B.DESAFIOS[0]; prog = salvos[des.id] || des.ini();
  };
  const muda = () => { hist.push(JSON.stringify(prog)); if (hist.length > 60) hist.shift(); };
  const pronto = () => { guarda(); desenha(); };

  // ---------- trilha ----------
  const acha = (id, l = prog) => { for (let i = 0; i < l.length; i++) { if (l[i].id === id) return { l, i, b: l[i] }; for (const k of ['c', 's']) if (l[i][k]) { const r = acha(id, l[i][k]); if (r) return r; } } };
  const lista = (n) => { if (n === 'raiz') return prog; const [id, k] = n.split(':'), a = acha(id); return a && a.b[k]; };
  const campo = (b, k) => {
    const d = B.DEF[b.t].p[k], at = `data-b="${b.id}" data-k="${k}" id="${b.id}-${k}"`;
    return d.k === 'sel' ? `<select ${at} aria-label="opção">${d.o.map((o) => `<option value="${o[0]}"${o[0] === b.p[k] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`
      : `<input ${at} aria-label="número ou conta" value="${esc(b.p[k])}" maxlength="12" autocomplete="off" autocapitalize="off" ${/n/.test(b.p[k]) || b.t === 'irn' ? '' : 'inputmode="text"'}>`;
  };
  // Encaixe: cada peça tem um pino redondo embaixo e uma cavidade em cima. "Repetir" e "se" abraçam as peças de dentro.
  const vVaga = (n, vazia) => cursor === n || vazia ? `<button class="vaga${cursor === n ? ' aqui' : ''}" data-vaga="${n}">${n === 'raiz' ? 'Encaixe o próximo bloco aqui' : 'Encaixe aqui dentro'}</button>` : '';
  const vLista = (l, n) => `<div class="lista" data-l="${n}">${l.map((b, i) => vBloco(b, l.length - i)).join('')}${vVaga(n, !l.length || n === 'raiz')}</div>`;
  const PONTOS = '<svg viewBox="0 0 14 24"><circle cx="3" cy="4" r="2.200"/><circle cx="11" cy="4" r="2.200"/><circle cx="3" cy="12" r="2.200"/><circle cx="11" cy="12" r="2.200"/><circle cx="3" cy="20" r="2.200"/><circle cx="11" cy="20" r="2.200"/></svg>';
  const vBloco = (b, z) => { const d = B.DEF[b.t];
    return `<div class="bloco ${d.cat}${d.c ? ' abraca' : ''}${agora === b.id ? ' agora' : ''}" data-id="${b.id}" style="z-index:${z}"><div class="faixa peca"><button class="alca" data-alca="${b.id}" aria-label="Mover: arraste ou use as setas">${PONTOS}</button><div class="frase">${d.txt.split(/(\{\w+\})/).map((t) => t[0] === '{' ? campo(b, t.slice(1, -1)) : t.trim() ? `<span>${t.trim()}</span>` : '').join('')}</div><button class="tira" data-tira="${b.id}" aria-label="Tirar bloco">×</button></div>${d.c ? `<div class="dentro">${vLista(b.c, b.id + ':c')}</div>` : ''}${d.s ? `<div class="senao peca">senão</div><div class="dentro">${vLista(b.s, b.id + ':s')}</div>` : ''}${d.c ? '<div class="pe peca"></div>' : ''}</div>`; };
  function desenha() {
    if (!lista(cursor)) cursor = 'raiz';
    estima();
    $('trilha').innerHTML = '<div class="inicio peca">Quando tocar em Rodar</div>' + vLista(prog, 'raiz');
    const t = B.contar(prog); $('total').textContent = t === 1 ? '1 bloco' : t + ' blocos'; $('desfazer').disabled = !hist.length;
    $('cats').innerHTML = B.CATS.map(([c, n]) => `<button role="tab" class="${c}" aria-selected="${c === cat}" data-cat="${c}">${n}</button>`).join('');
    const pecas = cat === 'dan' ? B.DANCAS.map(([v, n]) => ['dancar', n, v]) : Object.entries(B.DEF).filter(([, d]) => d.cat === cat).map(([t, d]) => [t, d.txt.replace(/\{(\w+)\}/g, (_, k) => d.p[k].k === 'sel' ? d.p[k].o.find((o) => o[0] === d.ini[k])[1] : d.ini[k]), '']);
    $('pecas').innerHTML = pecas.map(([t, n, v]) => `<button class="peca ${cat}" data-peca="${t}" data-v="${v}">${esc(n)}</button>`).join('');
  }
  let pedido = 0;
  async function estima() { const n = ++pedido, e = await H.estima(prog, criaMundo()); if (n === pedido) $('tempo').textContent = H.escreve(e); }
  $('cats').onclick = (e) => { const c = e.target.dataset.cat; if (c) { cat = c; desenha(); $('pecas').scrollLeft = 0; } };
  $('pecas').onclick = (e) => { const b = e.target.closest('[data-peca]'); if (!b || rodando || performance.now() - soltou < 60) return; muda();
    const n = criaPeca(b.dataset);
    (lista(cursor) || prog).push(n); if (n.c) cursor = n.id + ':c'; pronto();
    document.querySelector(`[data-id="${n.id}"]`).scrollIntoView({ block: 'nearest', behavior: calma ? 'auto' : 'smooth' }); };
  $('trilha').onclick = (e) => {
    if (performance.now() - soltou < 60) return;
    const t = e.target.closest('[data-tira]'), v = e.target.closest('[data-vaga]');
    if (t) { if (!rodando) { muda(); const a = acha(t.dataset.tira); a.l.splice(a.i, 1); pronto(); } return; }
    if (e.target.closest('input,select')) return;
    // tocar numa peça escolhe a pilha dela; tocar no pé do "repetir" sai de dentro dele
    const l = v ? v.dataset.vaga : (e.target.closest('.dentro,.pe') || e.target.closest('.bloco')) && (e.target.classList.contains('dentro') ? e.target.firstChild : e.target.closest('.lista')).dataset.l;
    if (l && l !== cursor) { cursor = l; desenha(); } };
  $('trilha').oninput = (e) => { const { b, k } = e.target.dataset; if (!b) return; const a = acha(b); if (!e.target.dataset.h) { muda(); e.target.dataset.h = 1; $('desfazer').disabled = false; } a.b.p[k] = e.target.value; guarda(); estima(); };
  $('trilha').onkeydown = (e) => { const id = e.target.dataset.alca; if (!id || rodando || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const a = acha(id), j = a.i + (e.key === 'ArrowUp' ? -1 : 1);
    if (j < 0 || j >= a.l.length) return; muda(); a.l.splice(a.i, 1); a.l.splice(j, 0, a.b); pronto(); document.querySelector(`[data-alca="${id}"]`).focus(); };
  // ---------- arrastar e encaixar ----------
  // Como numa pilha: a peça leva junto as que estão encaixadas embaixo dela. Soltar na gaveta apaga.
  let soltou = -1e9, levando = false;
  function arrasta(ev, blocos, els, dx, dy, origem) {
    levando = true; const base = $('trilha'), fantasma = document.createElement('div'), sombra = document.createElement('div');
    fantasma.className = 'fantasma'; fantasma.innerHTML = blocos.map((b, i) => vBloco(b, blocos.length - i)).join(''); document.body.append(fantasma);
    const prim = fantasma.querySelector('.bloco'); sombra.className = 'sombra peca'; sombra.style.cssText = `width:${prim.offsetWidth}px;height:${Math.min(fantasma.offsetHeight, 110)}px`;
    els.forEach((e) => { e.style.display = 'none'; }); document.body.classList.add('levando'); $('gaveta').classList.toggle('lixo', !!origem);
    const r0 = base.getBoundingClientRect(), pontos = [];
    for (const l of base.querySelectorAll('.lista')) { if (els.some((e) => e.contains(l))) continue;
      const f = [...l.children].filter((c) => c.classList.contains('bloco') && !els.includes(c)), r = l.getBoundingClientRect();
      for (let i = 0; i <= f.length; i++) pontos.push({ l, f, i, x: r.left - r0.left, y: (f[i] ? f[i].getBoundingClientRect().top : f.length ? f[f.length - 1].getBoundingClientRect().bottom : r.top) - r0.top }); }
    let alvo = null, ult = ev;
    const anda = (e) => { ult = e; const x = e.clientX - dx, y = e.clientY - dy; fantasma.style.transform = `translate(${x}px,${y}px)`;
      const g = $('gaveta').getBoundingClientRect(), o = $('oficina').getBoundingClientRect(), r = base.getBoundingClientRect(), naGaveta = e.clientY > g.top && e.clientX > g.left;
      $('gaveta').classList.toggle('sobre', naGaveta && !!origem); let novo = null;
      if (!naGaveta && e.clientX > o.left - 30 && e.clientY > o.top - 30) { let menor = Infinity;
        for (const p of pontos) { const d = Math.abs(p.y - (y - r.top)) + Math.abs(p.x - (x - r.left)) * 0.6; if (d < menor) { menor = d; novo = p; } } }
      if (novo !== alvo) { alvo = novo; if (alvo) alvo.l.insertBefore(sombra, alvo.f[alvo.i] || alvo.l.querySelector(':scope>.vaga')); else sombra.remove(); }
      return naGaveta; };
    const rola = setInterval(() => { const o = $('oficina'), alto = o.scrollHeight > o.clientHeight + 2 && innerWidth >= 900, g = $('gaveta').getBoundingClientRect().top, topo = Math.max(0, o.getBoundingClientRect().top);
      const v = ult.clientY < topo + 50 ? -10 : ult.clientY > g - 40 && ult.clientY < g ? 10 : 0; if (v) { (alto ? o : window).scrollBy(0, v); anda(ult); } }, 16);
    const fim = (e) => { clearInterval(rola); const naGaveta = e.type === 'pointerup' && anda(e); removeEventListener('pointermove', anda); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim);
      fantasma.remove(); sombra.remove(); document.body.classList.remove('levando'); $('gaveta').classList.remove('lixo', 'sobre'); levando = false; soltou = performance.now();
      if (e.type !== 'pointerup' || (!alvo && !(naGaveta && origem))) return desenha();
      muda(); if (origem) origem.l.splice(origem.i, blocos.length);
      if (alvo) { const n = alvo.l.dataset.l; lista(n).splice(alvo.i, 0, ...blocos); cursor = blocos.length === 1 && blocos[0].c && !blocos[0].c.length ? blocos[0].id + ':c' : n; bip(880, 45); }
      pronto(); if (alvo) for (const b of blocos) { const el = document.querySelector(`[data-id="${b.id}"]`); if (el) el.classList.add('encaixou'); } };
    addEventListener('pointermove', anda); addEventListener('pointerup', fim); addEventListener('pointercancel', fim); anda(ev);
  }
  // Começa a arrastar depois de um pequeno movimento; no toque sobre o corpo da peça, depois de segurar um instante.
  function espreita(e, segura, comeca) {
    let t = 0; const x = e.clientX, y = e.clientY;
    const sai = () => { clearTimeout(t); removeEventListener('pointermove', mexeu); removeEventListener('pointerup', sai); removeEventListener('pointercancel', sai); };
    const mexeu = (v) => { if (Math.hypot(v.clientX - x, v.clientY - y) < 6) return; sai(); if (!segura) comeca(v); };
    addEventListener('pointermove', mexeu); addEventListener('pointerup', sai); addEventListener('pointercancel', sai);
    if (segura) t = setTimeout(() => { sai(); comeca(e); }, 260);
  }
  addEventListener('touchmove', (e) => { if (levando) e.preventDefault(); }, { passive: false });
  $('trilha').oncontextmenu = (e) => { if (!e.target.closest('input')) e.preventDefault(); };
  $('trilha').onpointerdown = (e) => {
    const alca = e.target.closest('[data-alca]'), el = e.target.closest('.bloco'); if (!el || rodando || levando || e.button || e.target.closest('input,select,.tira,.vaga')) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    espreita(e, e.pointerType !== 'mouse' && !alca, (v) => { if (!el.isConnected || rodando) return; const a = acha(el.dataset.id), els = [...el.parentNode.children].filter((c) => c.classList.contains('bloco')).slice(a.i); arrasta(v, a.l.slice(a.i), els, dx, dy, { l: a.l, i: a.i }); });
  };
  const criaPeca = (d) => B.novo(d.peca, d.v ? { m: d.v, v: d.v === 'jamal' ? '2' : '4' } : {});
  $('pecas').onpointerdown = (e) => { const b = e.target.closest('[data-peca]'); if (!b || rodando || levando || e.button) return;
    espreita(e, false, (v) => arrasta(v, [criaPeca(b.dataset)], [], 30, 24, null)); };
  $('desfazer').onclick = () => { if (hist.length && !rodando) { prog = B.limpar(JSON.parse(hist.pop())); pronto(); } };
  $('limpar').onclick = () => { if (!rodando && prog.length) { muda(); prog = []; cursor = 'raiz'; pronto(); } };

  // ---------- tabuleiro ----------
  let pos = { x: 0, y: 0, a: 0 };
  const criaMundo = () => B.mundo({ ...des.m, obst: des.id === 'livre' ? obstLivre.map((o) => [...o]) : (des.m.obst || []) });
  const novoMundo = () => { m = criaMundo(); pos = { x: m.x, y: m.y, a: 0 }; };
  const T = () => 270 / (m.max - m.min), px = (x) => 30 + (x - m.min) * T(), py = (y) => 290 - (y - m.min) * T();
  function mapa() {
    let h = '', t = T(), z = Math.min(1, t / 45);
    for (let i = m.min; i <= m.max; i++) { const eixo = i === 0;
      h += `<path d="M${px(i)} 14V${py(m.min) + 6}M${px(m.min) - 6} ${py(i)}H306" stroke="${eixo ? '#1f4fa3' : '#cfc7b1'}" stroke-width="${eixo ? 3 : 1.5}"/>`; }
    for (let i = m.min; i <= m.max; i++) h += `<text x="${px(i)}" y="${m.min < 0 ? py(0) + 16 : 312}" text-anchor="${m.min < 0 ? 'end' : 'middle'}">${i}</text>` + (i || m.min === 0 ? `<text x="${m.min < 0 ? px(0) - 5 : 17}" y="${py(i) + (m.min < 0 ? -4 : 5)}" text-anchor="end">${i}</text>` : '');
    h += `<text x="311" y="${py(0) - 8}" fill="#1f4fa3" text-anchor="end">x</text><text x="${px(0) + 8}" y="14" fill="#1f4fa3">y</text>`;
    for (const [x, y] of des.dado || []) h += `<circle cx="${px(x)}" cy="${py(y)}" r="${8 * z + 2}" fill="#2b62c4"/>`;
    for (const [x, y, n] of des.alvo || []) h += n ? `<path d="M${px(x) - 15 * z} ${py(y) + 13 * z}v${-16 * z}l${15 * z} ${-13 * z}l${15 * z} ${13 * z}v${16 * z}z" fill="#c4432a"/>` : `<circle cx="${px(x)}" cy="${py(y)}" r="${11 * z}" fill="none" stroke="#6a3d9c" stroke-width="2.500" stroke-dasharray="4 4"/>`;
    for (const [x, y] of m.obst) h += `<rect x="${px(x) - 13 * z}" y="${py(y) - 13 * z}" width="${26 * z}" height="${26 * z}" rx="4" fill="#0f7368"/><path d="M${px(x) - 7 * z} ${py(y)}h${14 * z}" stroke="#fff" stroke-width="3"/>`;
    for (let i = 1; i < m.trilha.length; i++) if (m.trilha[i][2]) h += `<path d="M${px(m.trilha[i - 1][0])} ${py(m.trilha[i - 1][1])}L${px(m.trilha[i][0])} ${py(m.trilha[i][1])}" stroke="#f5b81f" stroke-width="7" stroke-linecap="round"/>`;
    for (const [x, y] of m.marcas) h += `<circle cx="${px(x)}" cy="${py(y)}" r="${7 * z}" fill="#6a3d9c"/><text x="${px(x) + 10}" y="${py(y) - 9}" fill="#6a3d9c">(${x}, ${y})</text>`;
    h += `<g id="bicho" transform="translate(${px(pos.x)} ${py(pos.y)}) rotate(${pos.a}) scale(${z})"><rect x="-15" y="-17" width="12" height="32" rx="5" fill="#f5b81f"/><rect x="3" y="-17" width="12" height="32" rx="5" fill="#f5b81f"/><rect x="-18" y="-13" width="36" height="25" rx="11" fill="#1f4fa3"/><path d="M-12-12h24l-3 6h-18z" fill="#fff"/><circle r="5.500" fill="${luz ? '#ffe89a' : '#f5b81f'}" stroke="#163a7d" stroke-width="1.500"/></g>`;
    $('mapa').innerHTML = `<g font-family="Fredoka,sans-serif" font-size="14" font-weight="500" fill="#3a4a68">${h}</g>`;
  }
  const mexe = () => { const g = $('bicho'); if (g) g.setAttribute('transform', `translate(${px(pos.x)} ${py(pos.y)}) rotate(${pos.a}) scale(${Math.min(1, T() / 45)})`); };
  $('mapa').onclick = (e) => { if (des.id !== 'livre' || rodando) return; const r = $('mapa').getBoundingClientRect(), k = 320 / r.width;
    const x = Math.round(((e.clientX - r.left) * k - 30) / T()) + m.min, y = Math.round((290 - (e.clientY - r.top) * k) / T()) + m.min;
    if (x < m.min || y < m.min || x > m.max || y > m.max || (!x && !y)) return;
    const i = obstLivre.findIndex((o) => o[0] === x && o[1] === y); if (i < 0) obstLivre.push([x, y]); else obstLivre.splice(i, 1); guarda(); novoMundo(); mapa(); estima(); };

  // ---------- palco: Sapi de frente, com os mesmos ângulos que vão para os motores ----------
  $('sapi').innerHTML = `<g id="pe0"></g><g id="pe1"></g><g id="corpo"><circle id="halo" cx="0" cy="16" r="34" fill="#ffe27a" opacity="0"/><rect x="-18" y="28" width="36" height="12" rx="3" fill="#d99c10"/><circle id="bulbo" cx="0" cy="16" r="14" fill="#f5b81f"/><rect x="-73" y="83" width="18" height="38" rx="8" fill="#f5b81f"/><rect x="55" y="83" width="18" height="38" rx="8" fill="#f5b81f"/><path d="M-60 150V66Q-58 58-34 39H34Q58 58 60 66V150z" fill="#1f4fa3" stroke="#12346f" stroke-width="1.500"/><path d="M-60 136H60v17q0 5-6 5H-54q-6 0-6-5z" fill="#f3efe4"/><path d="M-51 72l7-7H44l7 7v13l-7 7H-44l-7-7z" fill="#f3efe4"/><g id="olhos" fill="#163a7d"><rect x="-21" y="69" width="10" height="19" rx="5"/><rect x="11" y="69" width="10" height="19" rx="5"/></g><rect x="-37" y="95" width="74" height="25" rx="12" fill="#f5b81f"/><circle cx="-15" cy="107" r="9" fill="#2c6fb0" stroke="#dfe4ea" stroke-width="2"/><circle cx="15" cy="107" r="9" fill="#2c6fb0" stroke="#dfe4ea" stroke-width="2"/><text x="0" y="151" text-anchor="middle" font-family="Fredoka,sans-serif" font-size="10" letter-spacing="1.500" fill="#1f4fa3">SAPIENZA</text></g>`;
  const LADO = [1, -1]; // junta 0/2 fica à direita de quem olha de frente
  for (const i of [0, 1]) $('pe' + i).innerHTML = `<rect x="${LADO[i] * 28 - 19}" y="150" width="38" height="46" fill="#1a4490"/><g class="bota"><path d="M${LADO[i] * 28 - 22} 218v-24q2-20 22-21q20 1 22 21v24z" fill="#f5b81f" stroke="#b98508" stroke-width="1.500"/><circle cx="${LADO[i] * 28}" cy="196" r="4" fill="#fff"/></g>`;
  function posa(a) {
    const inc = -(a[2] + a[3]) * 0.16, alto = Math.max(0, a[3] - a[2]) > 14 ? (a[3] - a[2]) * 0.16 : 0;
    $('corpo').setAttribute('transform', `rotate(${inc} 0 218) translate(0 ${-alto})`);
    for (const i of [0, 1]) { const g = $('pe' + i), h = a[i] * 1.1, solta = LADO[i] * inc < 0 ? Math.abs(inc) * 1.2 : 0;
      g.setAttribute('transform', `translate(${inc * -0.5} ${-solta - alto})`);
      g.querySelector('.bota').setAttribute('transform', `translate(${h * 0.7} 0) rotate(${a[2 + i] + inc} ${LADO[i] * 28} 196) translate(${LADO[i] * 28} 0) scale(${1 + Math.abs(h) / 90} 1) translate(${-LADO[i] * 28} 0)`); }
  }
  const acende = (v) => { luz = v; $('halo').setAttribute('opacity', v / 160); $('bulbo').setAttribute('fill', v ? '#ffe27a' : '#f5b81f'); mapa(); };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  function anima(ms, f) { return new Promise((r) => { const t0 = performance.now(); const q = (t) => { const k = Math.min(1, (t - t0) / ms); f(k); if (k < 1 && !pare) requestAnimationFrame(q); else r(); }; requestAnimationFrame(q); }); }
  function bip(f, ms) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.16, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + ms / 1000); } catch {} }

  // ---------- executar ----------
  const diz = (t, c = '') => { $('fala').textContent = t; $('fala').className = c; };
  // O robô anda no máximo 3 minutos seguidos. O app espera o descanso antes do passo que não cabe, e depois continua do mesmo ponto.
  const motor = H.relogio(); let ultimo = 0;
  async function descansa() {
    for (let s = Math.ceil(H.DESCANSO / 1000); s > 0; s--) { if (pare) throw new B.Aviso('Parado.'); if (!R.ligado()) throw new B.Aviso('A conexão com o Sapi caiu.'); diz(`O Sapi está descansando para os motores esfriarem. Continua em ${s} s.`); await espera(1000); }
    motor.zera(); diz('O Sapi está executando.');
  }
  const corpo = {
    passo: async (t, d) => {
      const ms = R.ligado() ? H.movendo(t, d) : 0; if (!ms) return faz(t, d);
      if (Date.now() - ultimo > H.DESCANSO) motor.zera();
      if (!motor.cabe(ms)) await descansa();
      for (let v = 0; ; v++) try { await faz(t, d); break; } catch (e) { if (e.codigo !== 'DESCANSO' || v > 1) throw e; await descansa(); }
      motor.soma(ms); ultimo = Date.now();
    },
    ativo: async (id) => { agora = id; document.querySelectorAll('.agora').forEach((e) => e.classList.remove('agora')); const e = document.querySelector(`[data-id="${id}"]`); if (e) { e.classList.add('agora'); if (innerWidth >= 900) e.scrollIntoView({ block: 'nearest' }); } await espera(120); },
    sensor: async () => { const cm = R.ligado() ? +(await R.envia('S')).split(' ')[1] : B.distancia(m); diz(cm >= 200 ? 'Sensor: caminho livre' : `Sensor: ${cm} cm`); return cm; } };
  async function faz(t, d) {
      const lento = R.ligado() || $('real').checked, c = [];
      if (t === 'andar') { const nome = d.tras ? 'tras' : 'frente', cic = M.PADRAO.ciclosCasa, real = cic * M.MOV[nome].t, dur = lento ? real : 900; if (R.ligado()) c.push(R.envia(d.tras ? 'R 1' : 'A 1'));
        c.push(anima(dur, (k) => { pos.x = d.de[0] + (d.para[0] - d.de[0]) * k; pos.y = d.de[1] + (d.para[1] - d.de[1]) * k; mexe(); posa(M.angulos(nome, lento ? k * real : k * 2 * M.MOV[nome].t, lento ? cic : 2)); })); }
      if (t === 'girar') { const nome = d.lado === 'E' ? 'giroA' : 'giroB', cic = M.PADRAO[d.lado === 'E' ? 'ciclosGiroE' : 'ciclosGiroD'], real = cic * M.MOV[nome].t, s = d.lado === 'D' ? 90 : -90, a0 = d.a0 === undefined ? (d.a0 = pos.a) : d.a0; if (R.ligado()) c.push(R.envia('G ' + d.lado));
        c.push(anima(lento ? real : 550, (k) => { pos.a = a0 + s * k; mexe(); posa(M.angulos(nome, k * (lento ? real : M.MOV[nome].t), lento ? cic : 1)); })); }
      if (t === 'dancar') { const T1 = M.MOV[d.m].t * d.vel * d.vezes; diz('Dançando: ' + B.DANCAS.find((x) => x[0] === d.m)[1]); if (R.ligado()) c.push(R.envia(`D ${d.m} ${d.vezes} ${Math.round(d.vel * 100)}`)); c.push(anima(T1, (k) => posa(M.angulos(d.m, k * T1, d.vezes, d.vel)))); }
      if (t === 'nota') { if (R.ligado()) c.push(R.envia(`T ${d.f} ${d.ms}`)); else bip(d.f, d.ms * 0.95); c.push(espera(d.ms)); }
      if (t === 'luz') { acende(d.v); if (R.ligado()) c.push(R.envia('L ' + d.v)); else c.push(espera(200)); }
      if (t === 'esperar') c.push(anima(d.ms, () => {}));
      if (t === 'marcar') { bip(660, 90); c.push(espera(150)); }
      await Promise.all(c); if (t === 'andar') setTimeout(mapa, 0); else if (t === 'marcar') mapa(); posa([0, 0, 0, 0]);
  }
  async function roda() {
    if (rodando) { pare = true; R.parar(); return; }
    if (!prog.length) return diz('A trilha está vazia. Encaixe um bloco.', 'ruim');
    rodando = true; pare = false; $('rodar').textContent = 'Parar'; $('rodar').className = 'vai'; novoMundo(); acende(0); diz(R.ligado() ? 'O Sapi está executando.' : 'Simulando.');
    let ok = false;
    try { await B.executar(prog, m, corpo, () => pare); ok = true; } catch (e) { diz(e.message, 'ruim'); }
    agora = ''; document.querySelectorAll('.agora').forEach((e) => e.classList.remove('agora')); rodando = false; $('rodar').textContent = 'Rodar'; $('rodar').className = ''; posa([0, 0, 0, 0]); mapa();
    if (ok) { if (!des.ok) diz(`Pronto. O Sapi parou em (${m.x}, ${m.y}).`); else if (des.ok(m, prog)) { diz('Desafio cumprido!', 'bom'); [523, 659, 784].forEach((f, i) => setTimeout(() => bip(f, 180), i * 130)); } else diz(`O Sapi parou em (${m.x}, ${m.y}). O desafio ainda não foi cumprido.`, 'ruim'); }
  }
  $('rodar').onclick = roda;
  $('zerar').onclick = () => { if (!rodando) { novoMundo(); acende(0); diz(''); } };

  // ---------- desafios ----------
  $('desafio').innerHTML = B.DESAFIOS.map((d) => `<option value="${d.id}">${d.nome}</option>`).join('');
  const troca = () => { $('desafio').value = des.id; $('oque').textContent = des.oque; hist = []; cursor = 'raiz'; novoMundo(); acende(0); diz(''); desenha(); };
  $('desafio').onchange = (e) => { if (rodando) { e.target.value = des.id; return; } guarda(); des = B.DESAFIOS.find((d) => d.id === e.target.value); prog = salvos[des.id] || des.ini(); guarda(); troca(); };

  // ---------- painéis ----------
  const painel = (h) => { $('conteudo').innerHTML = h + '<div class="linha"><button class="sim" data-fecha>Fechar</button></div>'; if (!$('painel').open) $('painel').showModal(); };
  $('painel').onclick = (e) => { if (e.target === $('painel') || e.target.closest('[data-fecha]')) $('painel').close(); };
  const copia = async (t, b) => { try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; } catch { b.textContent = 'Selecione e copie'; } };
  const paineis = {
    texto() { painel('<h2>Programa em texto</h2><pre id="ptexto"></pre>'); $('ptexto').textContent = B.texto(prog) || '(vazio)'; },
    codigo() { painel('<h2>Guardar ou abrir um projeto</h2><p>Copie este código e guarde onde quiser. Para abrir um projeto, cole o código dele aqui.</p><textarea id="pcod" aria-label="Código do projeto"></textarea><div class="linha"><button id="pcopia">Copiar</button><button id="pabre" class="sim">Abrir o código colado</button><span id="pmsg" role="status"></span></div>');
      $('pcod').value = JSON.stringify({ sapilab: 1, desafio: des.id, trilha: prog.map(function t(b) { return { t: b.t, p: b.p, ...(b.c && { c: b.c.map(t) }), ...(b.s && { s: b.s.map(t) }) }; }) });
      $('pcopia').onclick = (e) => copia($('pcod').value, e.target);
      $('pabre').onclick = () => { try { const j = JSON.parse($('pcod').value); if (!Array.isArray(j.trilha)) throw 0; guarda(); des = B.DESAFIOS.find((d) => d.id === j.desafio) || B.DESAFIOS[0]; prog = B.limpar(j.trilha); guarda(); troca(); $('painel').close(); } catch { $('pmsg').textContent = 'Este código não é de um projeto do SapiLab.'; } }; },
    prof() { painel('<h2>Para o professor</h2>' + B.DESAFIOS.filter((d) => d.prof).map((d) => `<h3>${d.nome}</h3><p>${d.oque}</p><p>${d.prof}</p>`).join('') + '<h3>Dica de aula</h3><p>Repitam o mesmo trajeto no robô real 10 vezes e meçam a distância até o ponto certo. A média e o erro viram conteúdo da aula.</p><p>O Passinho do Jamal nasceu no Recife, com os dançarinos Jamal e Eo Chapa. Esta é uma versão simplificada para um robô sem braços.</p>'); },
    calibrar() {
      if (!R.ligado()) return painel('<h2>Calibrar o Sapi</h2><p>Conecte o robô primeiro. A calibração fica guardada nele.</p>');
      const J = ['Perna direita', 'Perna esquerda', 'Bota direita', 'Bota esquerda'];
      painel(`<h2>Calibrar o Sapi</h2><p>Trabalho de adulto. Deixe o robô em pé, de frente para você. Direita e esquerda são as suas.</p><h3>1. Sentido e centro dos motores</h3><p>Toque em Testar. A ponta da <b>perna</b> deve ir para a sua direita. Na <b>bota</b>, o lado direito deve descer. Se fizer o contrário, toque em Inverter.</p>${J.map((n, i) => `<div class="linha"><label for="cz${i}">${n}: centro</label><input type="number" id="cz${i}" min="-15" max="15" value="0"><button data-j="${i}">Testar</button><button class="sim" data-v="${i}">Inverter</button></div>`).join('')}<h3>2. Distância e giro</h3><p>Uma casa tem 15 cm. Se ele andar menos, aumente os passos.</p><div class="linha"><label for="cc">Passos por casa</label><input type="number" id="cc" min="1" max="60"><button data-t="A 1">Testar</button></div><div class="linha"><label for="ce">Passos por giro à esquerda</label><input type="number" id="ce" min="1" max="40"><button data-t="G E">Testar</button></div><div class="linha"><label for="cd">Passos por giro à direita</label><input type="number" id="cd" min="1" max="40"><button data-t="G D">Testar</button></div><p id="cmsg" role="status"></p>`);
      const msg = (t) => { if ($('cmsg')) $('cmsg').textContent = t; }, tenta = (c) => R.envia(c).then((r) => { msg('Guardado no robô.'); return r; }, (e) => msg(e.message));
      R.envia('I').then((r) => { const v = r.split(' ').slice(1).map(Number); [0, 1, 2, 3].forEach((i) => { $('cz' + i).value = v[i]; }); $('cc').value = v[8]; $('ce').value = v[9]; $('cd').value = v[10]; }, (e) => msg(e.message));
      $('conteudo').onchange = (e) => { const i = e.target.id, v = Math.round(+e.target.value) || 0; if (/^cz\d$/.test(i)) tenta(`C z${i[2]} ${v}`); else if (['cc', 'ce', 'cd'].includes(i)) tenta(`C ${i[1]} ${v}`).then(() => R.envia('I')).then(leCiclos, () => {}); };
      $('conteudo').onclick = (e) => { const d = e.target.dataset; if (d.j) tenta(`J ${d.j} 8`); if (d.v) tenta(`C v${d.v} 0`); if (d.t) tenta(d.t); }; },
    wifi() {
      const passos = (rede, senha) => `<ol><li>No celular, tablet ou computador, abra as configurações de Wi-Fi e entre na rede <b>${rede}</b>${senha ? `, com a senha <b>${senha}</b>` : ', com a senha da etiqueta do robô'}.</li><li>Se aparecer o aviso “sem internet”, escolha continuar conectado. É normal.</li><li>Abra o navegador e digite <b>http://192.168.4.1</b></li><li>Toque em Conectar.</li></ol>`;
      if (!R.ligado()) return painel('<h2>Wi-Fi do robô</h2><p>No modo Wi-Fi, o Sapi cria a própria rede e já traz o SapiLab dentro dele. Funciona também no iPhone e no iPad, sem internet.</p><h3>Trocar de modo sem o app</h3><p>Ligue o Sapi com a mão parada a 5 cm do sensor, por uns 4 segundos, até ouvir 3 bipes. Depois ele avisa o modo: 1 bipe é Bluetooth, 2 bipes é Wi-Fi.</p><h3>Entrar na rede</h3>' + passos('Sapi-...', ''));
      painel('<h2>Wi-Fi do robô</h2><div id="wcaixa">Perguntando ao Sapi.</div><p id="wmsg" role="status"></p>');
      const msg = (t) => { if ($('wmsg')) $('wmsg').textContent = t; };
      const mostra = (l) => { const [, modo, rede, senha] = l.split(' '), on = modo === '1'; if (!$('wcaixa')) return;
        $('wcaixa').innerHTML = `<p>Agora ele está no modo <b>${on ? 'Wi-Fi' : 'Bluetooth'}</b>.</p><p>Rede: <b>${esc(rede)}</b><br>Senha: <b>${esc(senha)}</b></p><p>Anote a senha numa etiqueta do robô.</p>${on ? '' : '<h3>Depois de trocar para o Wi-Fi</h3>' + passos(esc(rede), esc(senha))}<div class="linha"><button class="sim" data-w="${on ? 0 : 1}">Trocar para ${on ? 'Bluetooth' : 'Wi-Fi'}</button><button data-w="2">Sortear outra senha</button></div>`; };
      const falhou = (e) => msg(/COMANDO/.test(e.codigo) ? 'Este Sapi está com um programa antigo. Grave a versão nova para usar o Wi-Fi.' : e.message);
      R.envia('W', 4000).then(mostra, falhou);
      $('conteudo').onclick = (e) => { const w = e.target.dataset.w; if (!w || rodando) return; e.target.disabled = true;
        R.envia('W ' + w, 4000).then((l) => { if (w === '2') { mostra(l); msg('Senha nova. Ela passa a valer quando o Sapi for desligado e ligado.'); } else msg(w === '1' ? 'O Sapi vai reiniciar e abrir a rede dele. Espere 2 bipes e siga os passos.' : 'O Sapi vai reiniciar no Bluetooth. Espere 1 bipe e abra o SapiLab da internet, no Chrome.'); }, falhou); };
    },
    sobre() { painel('<h2>Usar com o robô</h2><h3>Bluetooth</h3><p>Abra o SapiLab no Chrome, num celular Android ou computador com Bluetooth, e toque em Conectar.</p><h3>Wi-Fi</h3><p>Serve para qualquer aparelho, até iPhone e iPad. O Sapi cria a própria rede e entrega o app. Veja como em Mais, Wi-Fi do robô.</p><h3>Cuidados</h3><p>Deixe o Sapi no chão, longe de escadas. Ele para sozinho se a conexão cair e descansa 1 minuto a cada 3 de movimento.</p><p>SapiLab é um projeto da Sapienza Tecnologia Educacional.</p>'); },
  };
  $('menu').onclick = () => { $('conteudo').onclick = null; $('conteudo').onchange = null; painel('<h2>Mais opções</h2><div class="itens"><button data-p="codigo">Guardar ou abrir projeto</button><button data-p="texto">Ver o programa em texto</button><button data-p="prof">Para o professor</button><button data-p="calibrar">Calibrar o Sapi</button><button data-p="wifi">Wi-Fi do robô</button><a class="botao" href="montagem/">Montagem eletrônica</a><button data-p="sobre">Usar com o robô</button></div>'); $('conteudo').onclick = (e) => { const p = e.target.dataset.p; if (p) { $('conteudo').onclick = null; paineis[p](); } }; };
  R.quando((on, nome) => { $('conectar').textContent = on ? nome || 'Conectado' : 'Conectar'; $('conectar').classList.toggle('on', !!on); diz(on ? 'Sapi conectado. Rodar agora move o robô de verdade.' : 'O Sapi foi desconectado.'); });
  // Passos por casa e por giro guardados na calibração do robô.
  const leCiclos = (l) => { const v = l.split(' ').slice(1).map(Number); ['ciclosCasa', 'ciclosGiroE', 'ciclosGiroD'].forEach((k, i) => { if (v[8 + i] >= 1 && v[8 + i] <= 60) M.PADRAO[k] = v[8 + i]; }); estima(); };
  $('conectar').onclick = async () => { if (R.ligado()) return R.desligar(); if (!R.pode()) return paineis.sobre();
    try { diz('Procurando o Sapi.'); await R.conectar(); leCiclos(await R.envia('I', 4000).catch(() => '')); } catch (e) { diz(e.doRobo ? e.message : e.name === 'NotFoundError' ? 'Nenhum robô foi escolhido.' : 'Não consegui conectar aqui. Veja se o Sapi está ligado e perto, e se o app está aberto no Chrome.', 'ruim'); } };

  // ---------- início ----------
  const comeca = (d) => { let e = d && d.prog ? d : null; if (!e) try { e = JSON.parse(localStorage.getItem('sapilab')); } catch {} abre(e); posa([0, 0, 0, 0]); troca(); };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(estado);
  if (hot && hot.ready) hot.ready(comeca); else comeca(null);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
