# Calibração do Sapi
Faça uma vez por robô, antes de andar, no painel **Mais > Calibrar** do app. Segure o robô no ar nos passos 1 e 2.

1. **Centro.** Com o robô parado, as pernas devem ficar retas e os pés planos. Se uma junta estiver mais de 5 graus fora, tire o braço do servo e recoloque no dente mais próximo. Acerte o resto pelo app.
2. **Sentido.** Teste cada junta. O pé deve ir para o lado que o app mostra. Se for ao contrário, use Inverter.
3. **Casa de 15 cm.** No chão, mande andar uma casa e meça. Conta: ciclos novos = ciclos atuais x 15 / distância medida em cm.
4. **Giro de 90°.** Faça o mesmo para cada lado: ciclos novos = ciclos atuais x 90 / ângulo medido.

Os valores de fábrica (11 ciclos por casa, 5 por giro) vieram de simulação. O piso muda o resultado, então refaça os passos 3 e 4 no tabuleiro da aula.

Se um servo zumbir, travar ou esquentar, desligue as pilhas e confira o centro.
