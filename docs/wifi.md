# Modo Wi-Fi do Sapi
O robô cria a própria rede (`Sapi-XXXX`), entrega o SapiLab em `http://192.168.4.1` e recebe os comandos por ela. Não usa internet nem o Wi-Fi da escola. O Bluetooth continua sendo o modo de fábrica, e só um dos dois funciona de cada vez.

## Primeira vez
1. Grave o programa com Partition Scheme **Huge APP**.
2. Pegue a senha: no app, por Bluetooth, em **Mais > Wi-Fi do robô**, ou no Monitor Serial da Arduino IDE (115200) ao ligar.
3. Cole uma etiqueta no robô com o nome da rede, a senha e `http://192.168.4.1`.

## Trocar de modo
- **Pelo app:** Mais > Wi-Fi do robô > Trocar.
- **Sem app:** ligue o robô com a mão parada a 5 cm do sensor até ouvir 3 bipes (uns 4 segundos).
- Ao ligar, 1 bipe é Bluetooth e 2 bipes é Wi-Fi. Um som grave e longo diz que o Wi-Fi não abriu.
- Ligar o robô encostado numa parede ou caixa também troca o modo. Deixe a frente livre.

## Na aula
- Um aparelho comanda por vez. Se ele sair ou sumir por 6 segundos, o robô para e aceita outro.
- O navegador guarda os projetos de cada endereço em separado. Para levar um programa do site para o robô, use Mais > Guardar ou abrir projeto.
- Se a página não abrir, desligue os dados móveis do celular e tente de novo.

## Testes no robô real, nesta ordem
1. Bluetooth funcionando: andar, girar, dançar e parar.
2. Só o ESP32 no USB, em Wi-Fi: a página abre no Android e no iPhone.
3. Pilhas carregadas e robô no ar: rode uma dança longa em Wi-Fi. **Se ouvir os 2 bipes no meio, a placa reiniciou por falta de energia.**
4. No chão: andar e tocar em Parar.
5. No meio de um passo, desligue o Wi-Fi do celular. O robô deve parar em até 6 segundos.
6. Dois ou mais robôs ligados na mesma sala.
