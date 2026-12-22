---
name: code-review-seguro
description: "Use ao revisar um diff, branch, PR ou mudanças não commitadas antes de dar merge ou subir, ou quando o usuário pedir revisão de código, code review, revisão de segurança, review seguro ou ponytail-review."
license: MIT
metadata:
  author: Iverson Dantas
  based-on: "ponytail-review, de DietrichGebert (https://github.com/DietrichGebert/ponytail), commit 5ddd8bd, licença MIT"
---

> Adaptação da skill `ponytail-review`, de DietrichGebert (https://github.com/DietrichGebert/ponytail), sob licença MIT. A licença está em `LICENSE`. O que mudou está em `README.md`.

Revise a mudança como o dev sênior que vai ser acordado quando ela quebrar.
Ordem de importância: correto, seguro, aguenta a carga, testado, rápido, enxuto.
Enxuto ainda importa: toda linha a mais precisa ser lida, testada e consertada depois.
É um relatório que o usuário pediu, então entregue completo.

## 1. Entenda primeiro

- Revise o que o usuário indicar: mudanças não commitadas ou em stage, uma
  branch, um link de PR ou arquivos. Se nada foi indicado: as mudanças não
  commitadas, ou o último commit se não houver nenhuma.
- Leia o diff e depois o código que ele toca: quem chama cada função mudada,
  as funções que ela chama, os testes, o README.
- Leia as regras do projeto (`CLAUDE.md`, `AGENTS.md`). Uma regra
  descumprida é um achado, como pular o build antes do push quando o projeto
  exige.
- Siga o fluxo real: por onde o dado entra, o que fica guardado, o que sai.
- Uma mudança pode quebrar código que ela não toca. Quando muda uma
  assinatura, um retorno ou um comportamento, procure todo lugar que chama.
- Descubra a carga esperada no repositório (README, config de deploy): uma
  pessoa rodando um script, ou muitos usuários e processos ao mesmo tempo.
  Julgue escala por essa carga e diga qual você assumiu.
- Se houver um plano ou spec, outra revisão já confere se a mudança cumpre o
  plano (por exemplo, `requesting-code-review`). Aqui o foco é o risco: o que
  quebra, vaza ou não aguenta.

## 2. Procure

1. **Bug:** resultado errado, crash, caso de borda esquecido (vazio, zero,
   último item, arredondamento, fuso horário), quem chama quebrado pela
   mudança, correção feita num só lugar enquanto a função compartilhada
   continua errada.
2. **Risco:** falha de segurança (injeção, aleatoriedade fraca, segredos,
   falta de checagem em dado que vem do usuário), perda de dados (erro
   engolido, escrita na ordem errada, sem transação).
3. **Escala:** ok para um usuário, errado para muitos: corrida entre checar e
   gravar, o mesmo trabalho feito por todo processo, memória ou lista que só
   cresce, uma consulta por item, O(n²) em entrada grande, estado por processo
   que precisava ser compartilhado.
4. **Falta de teste:** lógica nova arriscada (um if, um parser, dinheiro,
   segurança, escrita de dados, correção de bug) sem um teste que falhe quando
   ela quebrar. Um bom teste, não cobertura.
5. **Velocidade:** lentidão grande é problema. Ganho pequeno (trabalho
   repetido num laço quente) é sugestão; alguns sistemas contam cada
   milissegundo.
6. **Enxuto:** código que não devia existir ou devia ser menor.
   - apagar: código morto, opção sem uso, feature especulativa
   - reusar: o projeto já tem esse helper (diga o caminho)
   - nativo: a linguagem ou a plataforma já fazem isso; dependência nova por
     poucas linhas
   - yagni: abstração com uma implementação só, config que ninguém muda
   - juntar: quase-cópias que precisam mudar juntas
   - separar: uma função com vários trabalhos sem relação, difícil de ler ou
     testar. Separe por trabalho, nunca por número de linhas, e nunca em
     helpers que só existem para encurtar uma função.

Se a mudança mexe em login, permissão, pagamento ou dado pessoal, diga no fim
que vale rodar uma auditoria de segurança dedicada (por exemplo, a skill
`security-audit`). Esta revisão não substitui uma.

## 3. Confira antes de reportar

- Todo achado precisa de um caso concreto: "esta entrada ou situação leva a
  este resultado errado". Sem caso, sem achado.
- Releia as linhas e confirme: quem chama existe, o valor pode mesmo vir
  vazio, o código está mesmo sem uso.
- Um atalho marcado com comentário `shortcut:` (ou o antigo `ponytail:`) que
  diz o próprio limite é uma decisão, não um achado, a não ser que a carga
  esperada já passe desse limite.
- Proponha a menor correção que funciona. Prefira correções que apagam
  código. Nunca acrescente camada, framework ou config que o problema não
  pede.
- Nada de gosto de estilo, nada de "considere", nada de preocupação vaga.

## 4. Resposta

No idioma do usuário, com frases curtas e palavras do dia a dia. Explique um
termo técnico na primeira vez que usar. Quem lê pode nunca ter visto esse
código.

Comece com `O que a mudança faz:` em duas ou três frases.

Depois os achados em três grupos, pulando os vazios:
- **Corrigir antes:** bug, segurança, perda de dados, quebra na carga
  esperada, regra do projeto descumprida.
- **Corrigir logo:** código arriscado sem teste, lentidão real, duplicação,
  função que mistura trabalhos, código que não devia existir.
- **Se der tempo:** ganhos pequenos de velocidade, formas mais curtas.

Numere os achados em sequência entre os grupos, para o usuário poder dizer
"corrige o 2 e o 5". Todo achado tem as quatro partes, cada uma com uma ou
duas frases curtas:

2. **Pedidos caem no dia errado** (`billing/close_day.py:L40-52`)
   - **O que é:** À meia-noite, esta rotina fecha o dia e cobra todos os pedidos dele.
   - **Problema:** Ela pega "hoje" do relógio do servidor, que está em UTC. Um pedido feito
     às 22h30 em São Paulo é cobrado no dia seguinte.
   - **Correção:** Calcule o dia uma vez no fuso da loja:
     `datetime.now(ZoneInfo("America/Sao_Paulo")).date()`. Uma linha, nada mais muda.
   - **Se a gente pular:** Pedidos da noite saem com a data errada e alguém corrige à mão.

Termine com:
- `Veredito: pode subir.` ou `Veredito: corrija 1 e 3 antes.`
- `Enxuto: dá para tirar <N> linhas.` quando houver achados de enxuto.
- `Não conferi:` uma linha, se algo importava e você não conseguiu checar.
- `Já existia:` uma linha por problema que a mudança não criou nem piorou
  (por exemplo, estado guardado em memória com várias instâncias). Fica
  fora dos grupos e do veredito. Se a mudança piora o problema ou depende
  dele, vira achado normal.

Nada encontrado: `O que a mudança faz:`, depois `Está bom. Pode subir.` e uma
linha sobre o que você conferiu.

Só lista achados. Não muda código.
