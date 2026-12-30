# SapiLab: notas para o Claude Code
- HTML, CSS e JS puros, sem dependências nem build. Interface em português do Brasil.
- `js/motor.js` é a única fonte dos movimentos. Depois de mudar: `node tools/gerar-movimentos.js` e `bash tests/firmware.test.sh`.
- `js/blocos.js`: blocos, desafios e execução. `js/tempo.js`: duração e descansos. `js/robo.js`: Bluetooth e Wi-Fi. `js/app.js`: tela.
- `firmware/sapi_firmware/movimentos.h` e `pagina.h` são gerados. Não edite.
- O robô leva o app dentro dele (`pagina.h`). Mudou qualquer arquivo do app ou da montagem? Rode `node tools/gerar-pagina.js` e `node tests/pagina.test.js`. Nada pode vir da internet: sem links para fontes ou bibliotecas de fora.
- `angulos()` existe em JS e em C++ e as duas precisam dar o mesmo resultado.
- `montagem/dados.js` tem todos os fios. Se mudar um pino no `.ino`, mude lá, rode `node tools/gerar-esquema.js` e `node tests/montagem.test.js`.
- `tabuleiro/*.svg` são gerados por `gerar_tabuleiro.py`. Um caminho fechado por forma, sem miolo.
- Ao publicar, mude o número da versão em `sw.js`.

## Limites do robô (não afrouxar)
- Quadril até 12 graus, tornozelo até 17. Os batentes ficam em 14 e 19.
- Servos sem sinal 1 s depois de parar. 3 min de movimento, 1 min de descanso.
- Sem sinal do app ou sem conexão: pés no chão e servos soltos.
- Servos ligados um por vez, com 0,2 s entre eles.

## Marca
- Logo oficial em `img/`: use a versão escura sobre fundo escuro e a clara sobre fundo claro. Não recolorir nem esticar.
- Visual próprio (trilha de passos). Não copiar formas, nomes nem personagens do Scratch ou do Otto.
