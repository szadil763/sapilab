# Tabuleiro do Sapi

Plano cartesiano em MDF de 3 mm, com pontos a 15 cm um do outro. O tabuleiro básico tem 9 placas e mede 90 x 90 cm: 6 x 6 pontos. Os números ficam em réguas soltas, então o mesmo tabuleiro vai de 0 a 5 ou de −2 a 3.

| Arquivo | Quantas vezes | Material |
|---|---|---|
| `1-placa.svg` | 8 | chapa de MDF já cortada em 300 x 300 mm |
| `2-placa-com-logo.svg` | 1 | chapa de MDF já cortada em 300 x 300 mm |
| `3-conectores-e-pinos.svg` | 1 | MDF 300 x 400 mm |
| `4-reguas-eixo-x.svg` | 1 | MDF 300 x 400 mm |
| `5-reguas-eixo-y.svg` | 1 | MDF 300 x 400 mm |
| `6-casa-escola-obstaculos.svg` | 1 | MDF 300 x 400 mm |

## Antes de cortar tudo
1. Grave **uma** placa e meça: os pontos precisam ficar a 150 mm, e a 75 mm das bordas.
2. Corte um pino de teste. Ele deve entrar no furo com o dedo. Se ficar apertado, mude `PINO` no script.
3. Encoste a chapa de 300 x 300 na origem da mesa, no canto de baixo à esquerda.

## Montagem
1. Cole os pinos nos discos grandes, usando as próprias placas como gabarito: ponha o disco embaixo do encontro das placas, pingue cola e desça o pino pelo furo. Não cole o pino na placa.
2. São 16 discos nos encontros e bordas e 9 no centro das placas, só como apoio.
3. Encoste as réguas por fora, com o traço na direção das linhas.
4. Encaixe os pés nos painéis. Não precisa de cola.

## Uso
- Tabuleiro sempre no chão ou numa mesa grande com alguém por perto. O Sapi não vê a borda.
- Calibre a casa de 15 cm neste tabuleiro (`docs/calibracao.md`).
- Para o desafio "Espelho", monte 12 placas (4 x 3), com x de −4 a 3.

Para gerar de novo: `pip install shapely fonttools` e `python3 gerar_tabuleiro.py`.
As letras usam a fonte Poppins (licença SIL OFL).
