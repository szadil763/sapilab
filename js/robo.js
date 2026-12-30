/* Conversa com o Sapi por Bluetooth (BLE) ou, quando a página vem do próprio robô, pelo Wi-Fi dele. O protocolo está em docs/protocolo.md. */
(function (raiz) {
  const SVC = '6e400001-b5a3-f393-e0a9-e50e24dcca9e', RX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e', TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
  const ERROS = { DESCANSO: 'O Sapi precisa descansar 1 minuto para os motores esfriarem.', OBSTACULO: 'O sensor viu algo muito perto e o Sapi parou.', PARADO: 'Parado.', OCUPADO: 'Outro aparelho já está comandando este Sapi.' };
  const noRobo = !!raiz.SAPI_NO_ROBO; // marcado por tools/gerar-pagina.js
  let dev, rx, ws, buf = '', espera = null, fila = Promise.resolve(), vivo, aoMudar = () => {};
  const pode = () => noRobo || !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  const manda = (t) => ws ? ws.send(t + '\n') : rx.writeValueWithoutResponse ? rx.writeValueWithoutResponse(new TextEncoder().encode(t + '\n')) : rx.writeValue(new TextEncoder().encode(t + '\n'));
  function linha(l) {
    if (!espera || !/^(OK|ERR|S|I|W)\b/.test(l)) return;
    const e = espera; espera = null; clearTimeout(e.t);
    if (l.startsWith('ERR')) { const c = l.slice(4).trim(); e.nao(Object.assign(new Error(ERROS[c] || 'O robô respondeu: ' + c), { codigo: c })); } else e.sim(l);
  }
  function fim() { clearInterval(vivo); rx = ws = null; if (espera) { clearTimeout(espera.t); espera.nao(new Error('A conexão com o Sapi caiu.')); espera = null; } aoMudar(false); }
  const chega = (t) => { buf += t; let i; while ((i = buf.indexOf('\n')) >= 0) { linha(buf.slice(0, i).trim()); buf = buf.slice(i + 1); } };
  const comeca = (nome) => { vivo = setInterval(() => { if (rx) Promise.resolve().then(() => manda('K')).catch(() => {}); }, 1500); aoMudar(true, nome); }; // sem este sinal, o robô para sozinho
  // Wi-Fi: o robô responde ao primeiro sinal com o nome dele, ou avisa que já tem alguém no comando.
  const conectarWifi = () => new Promise((sim, nao) => {
    const w = new WebSocket('ws://' + location.host + '/ws'); let dentro = false; buf = '';
    const desiste = (m) => { clearTimeout(t); w.onclose = w.onmessage = null; w.close(); nao(Object.assign(new Error(m), { doRobo: true })); };
    const t = setTimeout(() => desiste('O Sapi não respondeu. Veja se este aparelho ainda está na rede Wi-Fi dele.'), 6000);
    w.onopen = () => w.send('K\n');
    w.onclose = () => { if (dentro) fim(); else desiste('Não consegui falar com o Sapi. Veja se este aparelho ainda está na rede Wi-Fi dele.'); };
    w.onmessage = (ev) => {
      if (dentro) return chega(ev.data);
      if (ev.data.startsWith('ERR OCUPADO')) return desiste(ERROS.OCUPADO);
      if (ev.data.startsWith('N ')) { clearTimeout(t); dentro = true; ws = rx = w; comeca(ev.data.slice(2).trim()); sim(); }
    };
  });
  async function conectar() {
    if (noRobo) return conectarWifi();
    dev = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Sapi' }], optionalServices: [SVC] });
    dev.addEventListener('gattserverdisconnected', fim, { once: true });
    const s = await (await dev.gatt.connect()).getPrimaryService(SVC), tx = await s.getCharacteristic(TX);
    rx = await s.getCharacteristic(RX); buf = '';
    tx.addEventListener('characteristicvaluechanged', (ev) => chega(new TextDecoder().decode(ev.target.value)));
    await tx.startNotifications(); comeca(dev.name);
  }
  const envia = (t, ms = 60000) => {
    const r = fila.then(() => new Promise((sim, nao) => {
      if (!rx) return nao(new Error('O Sapi não está conectado.'));
      espera = { sim, nao, t: setTimeout(() => { espera = null; nao(new Error('O Sapi não respondeu.')); }, ms) };
      Promise.resolve().then(() => manda(t)).catch((e) => { clearTimeout(espera && espera.t); espera = null; nao(e); });
    }));
    fila = r.catch(() => {}); return r;
  };
  raiz.SapiRobo = { pode, noRobo, conectar, envia, ligado: () => !!rx, parar: () => rx && Promise.resolve().then(() => manda('P')).catch(() => {}),
    desligar: () => ws ? ws.close() : dev && dev.gatt.disconnect(), quando: (f) => { aoMudar = f; } };
})(this);
