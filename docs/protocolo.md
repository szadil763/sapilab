# Protocolo do Sapi
Os comandos são os mesmos no Bluetooth e no Wi-Fi.

Bluetooth BLE, serviço Nordic UART (`6e400001-b5a3-f393-e0a9-e50e24dcca9e`). Uma linha de texto por comando, terminada em `\n`. O nome do robô começa com `Sapi`.

Wi-Fi: WebSocket em `ws://192.168.4.1/ws`, texto, até 64 bytes por mensagem. Mande `K` ao conectar: o robô responde `N nome` e aceita os comandos, ou `ERR OCUPADO` se outro aparelho já comanda.

| Comando | O que faz |
|---|---|
| `A n` / `R n` | anda n casas (1 a 12) para a frente / para trás |
| `G E` / `G D` | gira 90° à esquerda / à direita do robô |
| `D nome vezes vel` | dança; vezes 1 a 12; vel 100 (normal) a 200 (metade da velocidade) |
| `T hz ms` | toca uma nota |
| `L v` | luz, 0 a 100 |
| `S` | mede a distância; responde `S cm` (200 = nada à frente) |
| `J i graus` | testa uma junta, até 10 graus |
| `C zi n` / `C vi 0` | ajusta o centro / inverte o sentido da junta i |
| `C c n`, `C e n`, `C d n` | ciclos por casa, por giro à esquerda, por giro à direita |
| `I` | responde `I` + 4 centros + 4 sentidos + ciclos de casa, esquerda e direita |
| `W` | modo de conexão; responde `W modo rede senha` (modo 0 Bluetooth, 1 Wi-Fi) |
| `W 0` / `W 1` | passa para Bluetooth / Wi-Fi e reinicia |
| `W 2` | sorteia outra senha, que vale quando ligar de novo; responde como `W` |
| `P` | para agora, sem resposta |
| `K` | sinal de vida, a cada 1,5 s, sem resposta |

Juntas: 0 e 1 são os quadris (pinos 26 e 27), 2 e 3 os tornozelos (32 e 33). 0 e 2 ficam à direita de quem olha o robô de frente.

`ERR DESCANSO` vem antes de o robô sair do lugar. Espere 60 s e mande o mesmo comando de novo.

Respostas: `OK` ou `ERR` + `OBSTACULO`, `DESCANSO`, `PARADO`, `VALOR`, `MOVIMENTO`, `OCUPADO` ou `COMANDO`.
