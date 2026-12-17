# Life-Counter-MTG

Contador de vida mobile para Magic: The Gathering, para 1 ou 2 jogadores.

https://jorgemaiconfaria.github.io/Life-Counter-MTG/

Projeto em HTML, CSS e JavaScript puros, sem dependências e sem etapa de build.

## Funcionalidades

### Modo de 1 jogador

- Vida com botões de -5, -1, +1 e +5. Segurar um botão repete a ação.
- Contadores de veneno (0 a 10), energia e dano de comandante (0 a 21), ligados e desligados pelo menu.
- Coroa de monarca. Tocar nela alterna entre ativa e apagada.
- Fundo escolhido pelas cores de mana (veja [Temas](#temas)).

### Modo de 2 jogadores

- Tela dividida, com o jogador de cima girado 180° para quem está do outro lado da mesa.
- Cada jogador tem sua vida, com botões grandes de - e + nas laterais e -5 e +5 abaixo do número.
- Painel por jogador (botão `⋯`): cores do tema, veneno, energia e dano de comandante. Os dois painéis podem ficar abertos ao mesmo tempo e fecham pelo ×.
- Veneno, energia e dano de comandante aparecem como ícones pequenos na área do jogador quando passam de 0.
- Monarca: ao ligar a coroa no menu, uma coroa aparece acima da vida de cada jogador. A do monarca fica acesa e a do outro apagada. Tocar na coroa apagada passa o monarca.

### Nos dois modos

- **Modo comandante:** começa todos com 40 de vida e liga o contador de dano de comandante. Desligar volta para 20.
- **Dia e noite:** indicador que alterna entre dia e noite.
- **Moeda e dados:** moeda, d6 e d20 com animação. O resultado fica na tela até rolar de novo ou fechar.
- **Resetar tudo:** volta a vida ao valor inicial do modo ativo, zera veneno, energia e dano de comandante, e esconde os indicadores e a coroa. O modo comandante, a quantidade de jogadores e as cores escolhidas são mantidos.
- **Persistência:** o estado é salvo no `localStorage` do navegador e restaurado ao reabrir a página.

## Temas

O fundo vem das cores de mana selecionadas (branco, azul, preto, vermelho e verde). Dá para marcar várias cores:

| Cores marcadas | Tema |
| --- | --- |
| Nenhuma | Incolor (tema padrão): faixa cinza com o símbolo de mana incolor |
| 1 | Uma faixa de cor cheia com o símbolo de mana da cor |
| 2 | Guilda: duas faixas de cor com o símbolo da guilda |
| 3 | Clã ou fragmento: três faixas de cor com o símbolo |
| 4 | Quatro faixas de cor, cada uma com o símbolo de mana da sua cor |
| 5 | Pentagrama com os cinco símbolos de mana em fundo preto |

Nos temas de 1, 2 e 3 cores (`img/minimal/`), o símbolo atravessa as faixas e cada trecho usa um tom da cor da faixa onde está. Os temas de 4 cores não têm símbolo oficial, então usam os 4 símbolos de mana, um por faixa. As faixas de 4 cores são desenhadas pela área que aparece em celulares altos, onde o fundo é cortado nas laterais. Se alguma combinação de cores não tiver imagem, o app usa um gradiente com as cores marcadas.
### Adicionar uma imagem de tema

1. Salve a imagem em `img/` (ou em `img/minimal/`), de preferência em WebP, com cerca de 1080 px de largura.
2. Adicione uma linha ao objeto `THEMES` em `script/script.js`. A chave é a combinação de cores na ordem W, U, B, R, G.

```js
WUBR: { image: "yore-tiller.webp" },
```

## Como rodar

Não precisa instalar nada. Abra o `index.html` no navegador, ou sirva a pasta com qualquer servidor estático.

## Estrutura

```
index.html          Página única, com o modelo (template) da área de cada jogador
css/estilo.css      Estilos
script/script.js    Toda a lógica
img/                Fundos dos temas, ícones e SVGs
```

### Organização do `script.js`

- Um único objeto `state` guarda tudo o que é salvo. Cada ação altera o `state` e chama `update()`, que redesenha a tela (`renderAll()`) e grava no `localStorage`.
- Os botões usam `data-action` e um único ouvinte de eventos por área, que também trata o toque longo.
- O estado salvo é validado ao carregar (`loadState()`), então dados antigos ou inválidos voltam ao padrão sem quebrar a página.
- Para adicionar um campo novo, declare-o no `state` com o valor padrão e desenhe-o em `renderAll()`. A leitura dos dados salvos usa a estrutura do `state`.

## Limpar os dados salvos

No menu, o botão "Limpar dados" apaga tudo o que foi salvo no navegador e volta o app ao estado inicial (1 jogador, 20 de vida, sem modo comandante e com o fundo padrão). É diferente do "Resetar tudo", que só reinicia a partida. Por segurança, o botão pede um segundo toque em até 3 segundos para confirmar.