/* Montagem eletrônica do Sapi: pontos de ligação, fios, etapas e conferências. Os pinos são os mesmos de firmware/sapi_firmware. */
(function (raiz) {
  const SERVOS = [ // de cima para baixo no desenho; lado de quem olha o robô de frente
    { id: 'TD', nome: 'tornozelo direito', pino: 32, y: 270 }, { id: 'TE', nome: 'tornozelo esquerdo', pino: 33, y: 385 },
    { id: 'QD', nome: 'quadril direito', pino: 26, y: 500 }, { id: 'QE', nome: 'quadril esquerdo', pino: 27, y: 615 }];
  const ESQ = ['EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13', 'GND', 'VIN'];
  const DIR = ['23', '22', 'TX', 'RX', '21', '19', '18', '5', '17', '16', '4', '2', '15', 'GND', '3V3'];
  const LIN = (i) => 300 + i * 28;
  const T = {}; // ponto: x, y, rede (o que está ligado eletricamente ali), nome
  const p = (id, x, y, r, n) => { T[id] = { id, x, y, r, n }; };
  p('B+', 1010, 75, 'pilha', 'fio vermelho (+) do suporte de pilhas'); p('B-', 1010, 160, 'G', 'fio preto (−) do suporte de pilhas');
  p('F0a', 955, 75, 'pilha', 'uma perna do fusível de 2,5 A'); p('F0b', 905, 75, 'pilha', 'a outra perna do fusível de 2,5 A');
  p('P+a', 850, 75, 'pilha', 'plugue, lado das pilhas, +'); p('P+b', 800, 75, 'pilha', 'plugue, lado do robô, +');
  p('P-a', 850, 160, 'G', 'plugue, lado das pilhas, −'); p('P-b', 800, 160, 'G', 'plugue, lado do robô, −');
  p('S1', 725, 75, 'pilha', 'um terminal da chave'); p('S2', 655, 75, 'chave', 'o outro terminal da chave');
  p('Da', 575, 75, 'chave', 'diodo, lado sem faixa'); p('Dk', 505, 75, 'V', 'diodo, lado da faixa');
  p('Vd', 468, 75, 'V', 'linha V'); p('Vc', 410, 75, 'V', 'linha V'); p('Vo', 346, 75, 'V', 'linha V');
  p('C+', 410, 106, 'V', 'perna longa (+) do capacitor'); p('C-', 410, 166, 'G', 'perna da faixa (−) do capacitor');
  p('Gc', 410, 195, 'G', 'linha G'); p('Go', 450, 195, 'G', 'linha G'); p('Gi', 565, 195, 'G', 'linha G');
  SERVOS.forEach((s, i) => { const x = 90 + 70 * i, f = 'fusível de 0,4 A do ' + s.nome;
    p('V' + s.id, x, 75, 'V', 'linha V'); p('F' + s.id + 'a', x, 104, 'V', f + ', perna de cima'); p('F' + s.id + 'b', x, 162, 'V-' + s.id, f + ', perna de baixo');
    p(s.id + 'G', 190, s.y + 15, 'G', 'fio marrom do servo do ' + s.nome); p(s.id + 'V', 190, s.y + 42, 'V-' + s.id, 'fio vermelho do servo do ' + s.nome); p(s.id + 'S', 190, s.y + 69, 'IO' + s.pino, 'fio laranja do servo do ' + s.nome); });
  const rede = (n) => n === 'GND' ? 'G' : n === 'VIN' ? 'V' : n === '3V3' ? '3V3' : /^\d/.test(n) ? 'IO' + n : 'x' + n;
  const linha = (n) => n === 'GND' ? 'GND' : n;
  ESQ.forEach((n, i) => { p('E' + n, 452, LIN(i), rede(n), `linha ${linha(n)} da base, pino S`); p('Ev' + i, 474, LIN(i), 'Vbase', `linha ${linha(n)} da base, pino V`); p('Eg' + i, 496, LIN(i), 'G', `linha ${linha(n)} da base, pino G`); });
  DIR.forEach((n, i) => { p('D' + n, 748, LIN(i), rede(n), `linha ${linha(n)} da base, pino S`); p('Dv' + i, 726, LIN(i), 'Vbase', `linha ${linha(n)} da base, pino V`); p('Dg' + i, 704, LIN(i), 'G', `linha ${linha(n)} da base, pino G`); });
  ['VCC', 'Trig', 'Echo', 'GND'].forEach((n, i) => p('U' + n, 880, 285 + 22 * i, ['3V3', 'IO18', 'IO19', 'G'][i], `pino ${n} do sensor`));
  p('R1a', 880, 560, 'IO4', 'uma perna do resistor do LED'); p('R1b', 930, 560, 'led', 'a outra perna do resistor do LED'); p('L+', 960, 560, 'led', 'perna longa (+) do LED'); p('L-', 960, 600, 'G', 'perna curta (−) do LED');
  p('R2a', 530, 800, 'IO25', 'uma perna do resistor do buzzer'); p('R2b', 575, 800, 'buz', 'a outra perna do resistor do buzzer'); p('Z+', 620, 800, 'buz', 'pino + do buzzer'); p('Z-', 620, 840, 'G', 'pino − do buzzer');

  const VM = '#d4322a', PT = '#2b2f36', MR = '#7a4a21', LJ = '#e8811a', AM = '#e0b000', AZ = '#2b72c9', VD = '#2a8a4a', BR = '#8d93a1';
  const F = []; const f = (e, a, b, cor, txt, via = []) => F.push({ e, a, b, cor, txt, via });
  // 0. placa de energia
  f(0, 'Dk', 'Vd', VM, 'A faixa do diodo aponta para a linha V. A corrente só passa no sentido da faixa: se alguém inverter as pilhas, nada liga e nada queima.');
  f(0, 'Vc', 'C+', VM, 'A perna longa do capacitor vai na linha V. Ele guarda energia para a hora em que os servos arrancam.');
  f(0, 'C-', 'Gc', PT, 'A faixa clara do capacitor marca o negativo e vai na linha G. Invertido, ele esquenta e pode estourar.');
  SERVOS.forEach((s) => f(0, 'V' + s.id, 'F' + s.id + 'a', VM, `Um fusível só para o servo do ${s.nome}. Fusível rearmável não tem lado certo.`));
  // 1. linha das pilhas
  f(1, 'B+', 'F0a', VM, 'O fusível principal, de 2,5 A, fica colado ao suporte (até 5 cm). Assim ele protege todo o resto do fio.');
  f(1, 'F0b', 'P+a', VM, 'Do fusível, o vermelho segue para o plugue das pilhas.');
  f(1, 'B-', 'P-a', PT, 'O preto do suporte vai direto ao plugue, no lado −.');
  f(1, 'P+b', 'S1', VM, 'Do outro lado do plugue, o vermelho vai para a chave. A chave corta sempre o positivo.');
  f(1, 'S2', 'Da', VM, 'Da chave, o vermelho entra no diodo pelo lado sem faixa.');
  f(1, 'P-b', 'Gi', PT, 'O preto vai para a linha G. G é o "zero volt" comum: todos os pretos e marrons do robô se encontram aqui.', [[625, 160], [625, 195]]);
  // 2. vermelho dos servos
  SERVOS.forEach((s, i) => { const x = 90 + 70 * i, l = 212 + 9 * i, h = 246 - 7 * i; f(2, 'F' + s.id + 'b', s.id + 'V', VM, `O vermelho do servo do ${s.nome} sai do fusível dele, nunca da base do ESP32. Corte só o fio vermelho da extensão e solde a ponta do lado do servo aqui.`, [[x, h], [l, h], [l, s.y + 42]]); });
  // 3. sinal e G dos servos
  SERVOS.forEach((s, i) => { const y = LIN(ESQ.indexOf('' + s.pino)), a = 262 + 9 * i, b = 304 + 9 * i;
    f(3, s.id + 'G', 'Eg' + ESQ.indexOf('' + s.pino), MR, `Marrom é G. Encaixe na linha ${s.pino}, pino G.`, [[b, s.y + 15], [b, y + 11], [496, y + 11]]);
    f(3, s.id + 'S', 'E' + s.pino, LJ, `Laranja é o sinal: é por ele que o ESP32 diz o ângulo. Encaixe na linha ${s.pino}, pino S.`, [[a, s.y + 69], [a, y]]); });
  // 4. sensor
  f(4, 'UVCC', 'D3V3', VM, 'O sensor HC-SR04P trabalha com 3,3 V. Ligue na linha 3V3, pino S. Nunca no pino V da base nem na linha V das pilhas.', [[862, 285], [862, 692]]);
  f(4, 'UTrig', 'D18', AM, 'Trig recebe a ordem de medir. Vai na linha 18, pino S.', [[842, 307], [842, 468]]);
  f(4, 'UEcho', 'D19', AZ, 'Echo devolve a resposta. Vai na linha 19, pino S.', [[822, 329], [822, 440]]);
  f(4, 'UGND', 'Dg0', PT, 'O GND do sensor vai em qualquer pino G da base.', [[802, 351], [802, 311], [704, 311]]);
  // 5. luz e som
  f(5, 'D4', 'R1a', AM, 'A luz sai da linha 4, pino S, e passa primeiro pelo resistor de 220 Ω.', [[790, 580], [790, 560]]);
  f(5, 'R1b', 'L+', AM, 'Do resistor para a perna longa do LED. Sem o resistor, o LED e o pino queimam.');
  f(5, 'L-', 'Dg10', PT, 'A perna curta do LED volta para G.', [[805, 600], [805, 591], [704, 591]]);
  f(5, 'E25', 'R2a', VD, 'O som sai da linha 25, pino S, e também passa por um resistor de 220 Ω. Alguns buzzers têm bobina e puxariam corrente demais do ESP32.', [[374, 496], [374, 800]]);
  f(5, 'R2b', 'Z+', VD, 'Do resistor para o + do buzzer.');
  f(5, 'Z-', 'Eg14', PT, 'O − do buzzer volta para G.', [[496, 840]]);
  // 6. energia para o ESP32
  f(6, 'Go', 'Eg13', PT, 'Primeiro o G: placa de energia e ESP32 precisam do mesmo "zero volt", senão os servos tremem ou não obedecem.', [[450, 250], [398, 250], [398, 675], [496, 675]]);
  f(6, 'Vo', 'EVIN', VM, 'Por último a energia: linha V no VIN, pino S. O próprio ESP32 baixa essa tensão para 3,3 V. Nunca ligue V no 3V3.', [[346, 692]]);

  const ETAPAS = [
    ['Placa de energia', 'Solda de adulto, sem pilhas. Numa plaquinha perfurada, faça duas linhas: V (positivo) e G (negativo).', ['Bip de continuidade entre V e G: não pode apitar. Pode dar um bip curto, do capacitor carregando.', 'A faixa do diodo está do lado da linha V.', 'A faixa do capacitor está do lado da linha G.']],
    ['Linha das pilhas', 'Solda de adulto, com o suporte VAZIO.', ['Chave ligada: apita do + do suporte até o lado sem faixa do diodo.', 'Chave desligada: não apita.', 'O − do suporte apita com a linha G.', 'Entre + e − não apita em nenhuma posição da chave.']],
    ['Força dos servos', 'Quatro fios vermelhos, um por fusível. Direito é o lado direito de quem olha o robô de frente.', ['Cada vermelho apita só com o fusível dele.', 'A ponta do vermelho que sobrou no lado da base está cortada e isolada.']],
    ['Comando dos servos', 'Só encaixe. A ordem das fileiras S, V e G muda de fabricante: siga as letras impressas na sua base.', ['Marrom em G e laranja em S, nos quatro.', 'Etiquete cada plugue: 26, 27, 32 e 33.']],
    ['Sensor de distância', 'Quatro jumpers fêmea-fêmea.', ['No sensor está escrito HC-SR04P, com P no fim. O modelo sem P é de 5 V.', 'VCC está no 3V3.']],
    ['Luz e som', 'Dois resistores de 220 Ω (vermelho, vermelho, marrom).', ['Perna longa do LED no resistor.', 'Cada solda coberta com termorretrátil.']],
    ['Energia no ESP32', 'Os dois últimos fios. Cabo USB desligado.', ['Com pilhas e chave ligada, entre V e G: de 5 a 6,2 V.', 'Entre 3V3 e G: perto de 3,3 V.', 'Nada esquenta em 1 minuto. Se esquentar, desligue e tire as pilhas.']]];
  const V = { G: 0, pilha: 6.2, chave: 6.2, V: 5.8, Vbase: 5.8, '3V3': 3.3 };
  const api = { T, F, ETAPAS, SERVOS, ESQ, DIR, LIN, V };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SapiMontagem = api;
})(typeof window !== 'undefined' ? window : globalThis);
