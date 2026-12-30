/* Conversa com o Sapi por Bluetooth (BLE). O protocolo está em docs/protocolo.md. */
(function (raiz) {
  const SVC = '6e400001-b5a3-f393-e0a9-e50e24dcca9e', RX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e', TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
  const ERROS = { DESCANSO: 'O Sapi precisa descansar 1 minuto para os motores esfriarem.', OBSTACULO: 'O sensor viu algo muito perto e o Sapi parou.', PARADO: 'Parado.' };
  let dev, rx, buf = '', espera = null, fila = Promise.resolve(), vivo, aoMudar = () => {};
  const pode = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  const manda = (t) => rx.writeValueWithoutResponse ? rx.writeValueWithoutResponse(new TextEncoder().encode(t + '\n')) : rx.writeValue(new TextEncoder().encode(t + '\n'));
  function linha(l) {
    if (!espera || !/^(OK|ERR|S|I)\b/.test(l)) return;
    const e = espera; espera = null; clearTimeout(e.t);
    if (l.startsWith('ERR')) { const c = l.slice(4).trim(); e.nao(Object.assign(new Error(ERROS[c] || 'O robô respondeu: ' + c), { codigo: c })); } else e.sim(l);
  }
  function fim() { clearInterval(vivo); rx = null; if (espera) { clearTimeout(espera.t); espera.nao(new Error('A conexão com o Sapi caiu.')); espera = null; } aoMudar(false); }
  async function conectar() {
    dev = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Sapi' }], optionalServices: [SVC] });
    dev.addEventListener('gattserverdisconnected', fim, { once: true });
    const s = await (await dev.gatt.connect()).getPrimaryService(SVC), tx = await s.getCharacteristic(TX);
    rx = await s.getCharacteristic(RX); buf = '';
    tx.addEventListener('characteristicvaluechanged', (ev) => {
      buf += new TextDecoder().decode(ev.target.value); let i;
      while ((i = buf.indexOf('\n')) >= 0) { linha(buf.slice(0, i).trim()); buf = buf.slice(i + 1); }
    });
    await tx.startNotifications();
    vivo = setInterval(() => { if (rx) Promise.resolve(manda('K')).catch(() => {}); }, 1500); // sem este sinal, o robô para sozinho
    aoMudar(true, dev.name);
  }
  const envia = (t, ms = 60000) => {
    const r = fila.then(() => new Promise((sim, nao) => {
      if (!rx) return nao(new Error('O Sapi não está conectado.'));
      espera = { sim, nao, t: setTimeout(() => { espera = null; nao(new Error('O Sapi não respondeu.')); }, ms) };
      Promise.resolve(manda(t)).catch((e) => { clearTimeout(espera && espera.t); espera = null; nao(e); });
    }));
    fila = r.catch(() => {}); return r;
  };
  raiz.SapiRobo = { pode, conectar, envia, ligado: () => !!rx, parar: () => rx && Promise.resolve(manda('P')).catch(() => {}),
    desligar: () => dev && dev.gatt.disconnect(), quando: (f) => { aoMudar = f; } };
})(this);
