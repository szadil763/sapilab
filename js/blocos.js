/* Blocos do SapiLab: definição, leitura das contas e execução. Não usa a tela, então dá para testar no Node. */
(function (raiz) {
  const DIR = ['norte', 'leste', 'sul', 'oeste'], VET = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const DANCAS = [
    ['lua', 'Moonwalk'], ['jamal', 'Passinho do Jamal'], ['gingar', 'Ginga'], ['torcer', 'Torção'],
    ['pontinha', 'Ponta dos pés'], ['deslizeE', 'Deslize à esquerda'], ['deslizeD', 'Deslize à direita'],
    ['onda', 'Onda'], ['tremer', 'Tremidinha']];
  const NOTAS = [['262', 'dó'], ['294', 'ré'], ['330', 'mi'], ['349', 'fá'], ['392', 'sol'], ['440', 'lá'], ['494', 'si']];
  // Músicas próprias da Sapienza: [frequência, duração em ms]
  const MUSICAS = {
    alegre: [[392, 150], [523, 150], [440, 150], [659, 300], [523, 150], [784, 350]],
    vitoria: [[523, 120], [587, 120], [784, 240], [698, 120], [880, 420]],
    curiosa: [[330, 180], [349, 180], [311, 180], [466, 360]] };
  const sel = (o) => ({ k: 'sel', o }), num = { k: 'num' };
  const DEF = {
    andar:   { cat: 'mov', txt: 'andar {n} casa(s) para {d}', p: { n: num, d: sel([['frente', 'frente'], ['tras', 'trás']]) }, ini: { n: '1', d: 'frente' } },
    girar:   { cat: 'mov', txt: 'girar {g} à {l}', p: { g: sel([['1', '90°'], ['2', '180°'], ['3', '270°']]), l: sel([['D', 'direita'], ['E', 'esquerda']]) }, ini: { g: '1', l: 'D' } },
    ir:      { cat: 'mov', txt: 'ir para ( {x} , {y} )', p: { x: num, y: num }, ini: { x: '2', y: '3' } },
    olhar:   { cat: 'mov', txt: 'olhar para o {d}', p: { d: sel(DIR.map((d) => [d, d])) }, ini: { d: 'leste' } },
    dancar:  { cat: 'dan', txt: 'dançar {m} {v} vez(es), {r}', p: { m: sel(DANCAS), v: num, r: sel([['1', 'normal'], ['1.5', 'devagar']]) }, ini: { m: 'lua', v: '4', r: '1' } },
    nota:    { cat: 'som', txt: 'tocar {f} por {s} s', p: { f: sel(NOTAS), s: sel([['0.25', '¼'], ['0.5', '½'], ['1', '1']]) }, ini: { f: '262', s: '0.5' } },
    musica:  { cat: 'som', txt: 'tocar a música {m}', p: { m: sel([['alegre', 'alegre'], ['vitoria', 'da vitória'], ['curiosa', 'curiosa']]) }, ini: { m: 'alegre' } },
    luz:     { cat: 'som', txt: 'lâmpada {e}', p: { e: sel([['100', 'acesa'], ['30', 'fraquinha'], ['0', 'apagada']]) }, ini: { e: '100' } },
    repetir: { cat: 'con', txt: 'repetir {n} vez(es)', p: { n: num }, ini: { n: '4' }, c: 1 },
    seObst:  { cat: 'con', txt: 'se houver algo a menos de {cm} cm', p: { cm: num }, ini: { cm: '15' }, c: 1, s: 1 },
    esperar: { cat: 'con', txt: 'esperar {s} s', p: { s: num }, ini: { s: '1' } },
    marcar:  { cat: 'mat', txt: 'marcar este ponto', p: {}, ini: {} },
    irn:     { cat: 'mat', txt: 'ir para ( {x} , {y} )', p: { x: num, y: num }, ini: { x: 'n', y: 'n+1' }, dica: 'n é o número da volta do repetir' },
    caneta:  { cat: 'mat', txt: 'traço {e}', p: { e: sel([['1', 'ligado'], ['0', 'desligado']]) }, ini: { e: '1' } },
  };
  const CATS = [['mov', 'Mover'], ['dan', 'Dançar'], ['som', 'Som e luz'], ['con', 'Controle'], ['mat', 'Matemática']];
  class Aviso extends Error {}

  // Contas permitidas: números, n, +, -, * e parênteses. Também aceita 2n.
  function conta(txt, n) {
    const t = String(txt).toLowerCase().replace(/\s/g, '').replace(/[×x]/g, '*').replace(/−/g, '-');
    if (!t || !/^[\dn+\-*()]+$/.test(t)) throw new Aviso(`Não entendi a conta "${txt}". Use números, n, +, - e *.`);
    if (t.includes('n') && n == null) throw new Aviso('O n só existe dentro de um bloco "repetir".');
    let i = 0;
    const atom = () => {
      if (t[i] === '-') { i++; return -atom(); }
      if (t[i] === '(') { i++; const v = soma(); if (t[i++] !== ')') throw new Aviso(`Falta fechar parênteses em "${txt}".`); return v; }
      if (t[i] === 'n') { i++; return n; }
      const m = /^\d+/.exec(t.slice(i)); if (!m) throw new Aviso(`A conta "${txt}" está incompleta.`);
      i += m[0].length; return +m[0];
    };
    const prod = () => { let v = atom(); while (i < t.length && /[*n(]/.test(t[i])) { if (t[i] === '*') i++; v *= atom(); } return v; };
    const soma = () => { let v = prod(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = prod(); v = o === '+' ? v + b : v - b; } return v; };
    const v = soma(); if (i < t.length) throw new Aviso(`Não entendi a conta "${txt}".`);
    return v;
  }

  let seq = 1;
  const novo = (t, p, c, s) => { const d = DEF[t], b = { id: 'b' + seq++, t, p: Object.assign({}, d.ini, p) }; if (d.c) b.c = c || []; if (d.s) b.s = s || []; return b; };
  // Confere um programa vindo de fora (código colado ou rascunho salvo).
  function limpar(lista, nivel = 0) {
    if (!Array.isArray(lista) || nivel > 8) return [];
    return lista.slice(0, 200).filter((b) => b && Object.hasOwn(DEF, b.t)).map((b) => {
      const d = DEF[b.t], p = {};
      for (const k in d.p) { const v = String((b.p || {})[k] ?? d.ini[k]).slice(0, 12); p[k] = d.p[k].k === 'sel' ? (d.p[k].o.some((o) => o[0] === v) ? v : d.ini[k]) : v; }
      return novo(b.t, p, d.c && limpar(b.c, nivel + 1), d.s && limpar(b.s, nivel + 1));
    });
  }
  const rotulo = (d, k, v) => d.p[k].k === 'sel' ? d.p[k].o.find((o) => o[0] === v)[1] : v;
  function texto(lista, rec = '') {
    return lista.map((b) => {
      const d = DEF[b.t]; let r = rec + d.txt.replace(/\{(\w+)\}/g, (_, k) => rotulo(d, k, b.p[k]));
      if (d.c) r += ':\n' + (texto(b.c, rec + '    ') || rec + '    (vazio)');
      if (d.s && b.s.length) r += '\n' + rec + 'senão:\n' + texto(b.s, rec + '    ');
      return r;
    }).join('\n');
  }
  const contar = (l) => l.reduce((a, b) => a + 1 + contar(b.c || []) + contar(b.s || []), 0);

  // De 0 a 5, como o tabuleiro de 9 placas. O desafio do espelho usa o de 12 placas, de -4 a 3.
  function mundo(o = {}) {
    return { x: 0, y: 0, dir: 0, min: 0, max: 5, caneta: true, obst: [], ...o,
      trilha: [[o.x || 0, o.y || 0, true]], marcas: [], dancas: [], sensor: 0 };
  }
  const tem = (m, x, y) => m.obst.some((o) => o[0] === x && o[1] === y);
  // Do centro do Sapi até a face do obstáculo no ponto seguinte: 15 cm por casa, menos meio corpo e meio cubo.
  function distancia(m) {
    const [a, b] = VET[m.dir];
    for (let k = 1; k <= 20; k++) if (tem(m, m.x + a * k, m.y + b * k)) return k * 15 - 9;
    return 200;
  }

  /* corpo: { passo(tipo, dados), sensor() , ativo(id) }, todos assíncronos. parar() devolve true para interromper. */
  async function executar(prog, m, corpo, parar) {
    let acoes = 0;
    const inteiro = (t, n, min, max, nome) => {
      const v = conta(t, n);
      if (!Number.isInteger(v) || v < min || v > max) throw new Aviso(`${nome} deu ${v}. Use um valor de ${min} a ${max}.`);
      return v;
    };
    const virar = async (alvo) => {
      const q = (alvo - m.dir + 4) % 4; if (!q) return;
      const lado = q === 3 ? 'E' : 'D', vezes = q === 3 ? 1 : q;
      for (let i = 0; i < vezes; i++) await girar(lado);
    };
    const girar = async (lado) => { if (parar()) throw new Aviso('Parado.'); const de = m.dir; m.dir = (m.dir + (lado === 'D' ? 1 : 3)) % 4; await corpo.passo('girar', { lado, de }); };
    const andar = async (n, tras) => {
      const s = tras ? -1 : 1;
      for (let i = 0; i < n; i++) {
        if (parar()) throw new Aviso('Parado.');
        const [a, b] = VET[m.dir], nx = m.x + a * s, ny = m.y + b * s;
        if (nx < m.min || ny < m.min || nx > m.max || ny > m.max) throw new Aviso(`O ponto (${nx}, ${ny}) fica fora do tabuleiro.`);
        if (tem(m, nx, ny)) throw new Aviso(`Há um obstáculo em (${nx}, ${ny}). O Sapi parou antes.`);
        const de = [m.x, m.y]; await corpo.passo('andar', { tras, de, para: [nx, ny] });
        m.x = nx; m.y = ny; m.trilha.push([nx, ny, m.caneta]);
      }
    };
    const roda = async (lista, n) => {
      for (const b of lista) {
        if (parar()) throw new Aviso('Parado.');
        if (++acoes > 600) throw new Aviso('O programa ficou longo demais. Diminua as repetições.');
        await corpo.ativo(b.id);
        const p = b.p;
        switch (b.t) {
          case 'andar': await andar(inteiro(p.n, n, 0, 12, 'O número de casas'), p.d === 'tras'); break;
          case 'girar': for (let i = 0; i < +p.g; i++) await girar(p.l); break;
          case 'olhar': await virar(DIR.indexOf(p.d)); break;
          case 'ir': case 'irn': {
            const x = inteiro(p.x, n, m.min, m.max, 'O x'), y = inteiro(p.y, n, m.min, m.max, 'O y');
            if (x !== m.x) { await virar(x > m.x ? 1 : 3); await andar(Math.abs(x - m.x)); }
            if (y !== m.y) { await virar(y > m.y ? 0 : 2); await andar(Math.abs(y - m.y)); }
            break; }
          case 'dancar': m.dancas.push(p.m); await corpo.passo('dancar', { m: p.m, vezes: inteiro(p.v, n, 1, 12, 'O número de vezes'), vel: +p.r }); break;
          case 'nota': await corpo.passo('nota', { f: +p.f, ms: p.s * 1000 }); break;
          case 'musica': for (const [f, ms] of MUSICAS[p.m]) { if (parar()) break; await corpo.passo('nota', { f, ms }); } break;
          case 'luz': await corpo.passo('luz', { v: +p.e }); break;
          case 'esperar': await corpo.passo('esperar', { ms: inteiro(p.s, n, 0, 30, 'O tempo') * 1000 }); break;
          case 'marcar': m.marcas.push([m.x, m.y]); await corpo.passo('marcar', {}); break;
          case 'caneta': m.caneta = p.e === '1'; break;
          case 'repetir': { const v = inteiro(p.n, n, 0, 50, 'O número de voltas'); for (let i = 1; i <= v; i++) await roda(b.c, i); break; }
          case 'seObst': { m.sensor++; const cm = await corpo.sensor(); await roda(cm < inteiro(p.cm, n, 1, 200, 'A distância') ? b.c : b.s, n); break; }
        }
      }
    };
    await roda(prog, null);
  }

  const mesmo = (a, b) => a[0] === b[0] && a[1] === b[1];
  const todos = (m, l) => l.every((q) => m.marcas.some((k) => mesmo(q, k)));
  const N = novo;
  const DESAFIOS = [
    { id: 'livre', nome: 'Livre', oque: 'Invente o seu programa. Toque no tabuleiro para pôr ou tirar obstáculos.', m: {}, ini: () => [N('ir', { x: '2', y: '1' }), N('dancar', { m: 'lua', v: '4' }), N('musica')] },
    { id: 'escola', nome: 'Da casa à escola', oque: 'Leve o Sapi até a escola, em (4, 3), usando no máximo 5 blocos e sem o bloco "ir para".', m: { obst: [[2, 0], [2, 3]] }, alvo: [[4, 3, 'escola']],
      ini: () => [N('andar', { n: '1' })], ok: (m, p) => mesmo([m.x, m.y], [4, 3]) && contar(p) <= 5 && !/"ir/.test(JSON.stringify(p)),
      prof: 'Robótica: sequência e trajeto. Peça que a turma compare caminhos e conte os blocos.' },
    { id: 'quadrado', nome: 'Vértices do quadrado', oque: 'Marque os quatro vértices do quadrado: (1, 1), (4, 1), (4, 4) e (1, 4).', m: {}, alvo: [[1, 1], [4, 1], [4, 4], [1, 4]],
      ini: () => [N('ir', { x: '1', y: '1' }), N('marcar')], ok: (m) => todos(m, [[1, 1], [4, 1], [4, 4], [1, 4]]),
      prof: 'Matemática, 6º ano (EF06MA16): pares ordenados e vértices de um polígono. Depois, peçam um retângulo de área 12.' },
    { id: 'espelho', nome: 'Espelho', oque: 'Os pontos azuis têm um reflexo do outro lado do eixo y. Marque os três reflexos.', m: { min: -4, max: 3 }, dado: [[1, 1], [3, 2], [2, 3]],
      ini: () => [], ok: (m) => todos(m, [[-1, 1], [-3, 2], [-2, 3]]) && m.marcas.length === 3,
      prof: 'Matemática, 7º ano: simetria em relação a um eixo. Pergunte o que acontece com o sinal do x.' },
    { id: 'reta', nome: 'A regra escondida', oque: 'Use "repetir" e a letra n para marcar (1, 2), (2, 3), (3, 4) e (4, 5) com só 3 blocos.', m: {}, alvo: [[1, 2], [2, 3], [3, 4], [4, 5]],
      ini: () => [N('repetir', { n: '2' })], ok: (m, p) => todos(m, [[1, 2], [2, 3], [3, 4], [4, 5]]) && contar(p) <= 3,
      prof: 'Matemática: a regra y = x + 1. Troquem por 2n e comparem os pontos.' },
    { id: 'desvio', nome: 'Caminho bloqueado', oque: 'O caminho até (0, 5) tem um obstáculo. Use o sensor para decidir quando desviar e chegue lá.', m: { obst: [[0, 3]] }, alvo: [[0, 5, 'chegada']],
      ini: () => [N('andar', { n: '2' }), N('seObst')], ok: (m) => mesmo([m.x, m.y], [0, 5]) && m.sensor > 0,
      prof: 'Robótica: decisão com sensor. Depois mude o obstáculo de lugar e veja se o programa ainda funciona.' },
    { id: 'show', nome: 'Show de dança', oque: 'Monte uma coreografia com 3 passos diferentes dentro de um "repetir".', m: {}, alvo: [],
      ini: () => [N('repetir', { n: '2' }, [N('dancar', { m: 'jamal', v: '1' })])],
      ok: (m, p) => p.some((b) => b.t === 'repetir' && new Set(b.c.filter((c) => c.t === 'dancar').map((c) => c.p.m)).size >= 3) && new Set(m.dancas).size >= 3,
      prof: 'Robótica: repetição e padrões. Peça que a turma dance junto e preveja o próximo passo.' },
  ];
  const api = { DEF, CATS, DANCAS, DIR, VET, MUSICAS, DESAFIOS, Aviso, conta, novo, limpar, texto, contar, mundo, distancia, tem, executar };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SapiBlocos = api;
})(this);
