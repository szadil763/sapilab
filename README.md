# SapiLab

App de programação em blocos do **Sapi**, o robô bípede da Sapienza Tecnologia Educacional. O aluno monta uma trilha de blocos, vê o resultado no plano cartesiano e no Sapi da tela, e depois envia para o robô por Bluetooth ou pela rede Wi-Fi que o próprio robô cria.

## O que tem
- Blocos de movimento, coordenadas `ir para (x, y)`, dança, som, luz, repetição e sensor.
- Blocos que se encaixam: pino embaixo, cavidade em cima. Arraste da gaveta, solte na pilha; solte na gaveta para apagar.
- Letra `n` dentro do "repetir": `ir para (n, 2n+1)` anda sobre uma reta.
- Danças: gingado, torção, pontinha, moonwalk, deslize, passinho do Jamal, onda e tremidinha.
- Tempo do programa no robô, com os descansos. O app espera o descanso e continua do mesmo ponto.
- Modo Wi-Fi: o app vem de dentro do robô e funciona até no iPhone, sem internet. Veja `docs/wifi.md`.
- 7 desafios com nota para o professor.

## Abrir no computador
```
python3 -m http.server 8000
```
Abra `http://localhost:8000` no Chrome.

## Pôr na internet (GitHub Pages)
1. O repositório é `szadil763/sapilab`.
2. Em Settings, Pages, escolha o ramo `main` e a pasta raiz.
3. Abra o endereço `https://...` no **Chrome do Android ou do computador**. O Bluetooth não funciona no Safari do iPhone: nele, use o modo Wi-Fi do robô.

## Gravar o robô
1. Instale a Arduino IDE e o pacote de placas "esp32" da Espressif.
2. Abra `firmware/sapi_firmware/sapi_firmware.ino`.
3. Placa: **ESP32 Dev Module**. Em Tools, Partition Scheme, escolha **Huge APP**. Sem isso o programa não cabe.
4. Grave com as pilhas desligadas e siga `docs/calibracao.md` antes de andar.

## Hardware e aulas
- `montagem/`: simulador da montagem eletrônica, com esquema elétrico e tabela de fios. No site: `/sapilab/montagem/`.
- `tabuleiro/`: tabuleiro de coordenadas em MDF para a laser, com réguas, casa, escola e obstáculos.
- LED e buzzer têm um resistor de 220 ohms cada um.

## Testes
```
node tests/app.test.js
node tests/tempo.test.js
node tests/montagem.test.js
node tests/aulas.test.js
node tests/pagina.test.js
bash tests/firmware.test.sh
```
O último usa um Arduino de mentira. O programa compila para o ESP32 Dev Module (pacote esp32 3.0.7, 1,82 MB), mas **ainda não foi testado no robô real**. As danças foram conferidas só em simulação de física.

## Créditos
O passinho do Jamal é uma adaptação simplificada, só com pernas e pés, do passo popularizado no Recife pelos dançarinos Jamal e Eo Chapa. Peça autorização antes de usar o nome deles em embalagem ou propaganda.
As músicas do app são originais. O logo é da Sapienza. Fonte Fredoka, licença OFL (`fontes/`).
