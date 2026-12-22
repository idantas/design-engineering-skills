---
name: next
description: "Use quando o usuário chamar /next ou perguntar qual é a próxima fase, onde o projeto parou ou o que falta fazer nele."
argument-hint: "[foco opcional, ex.: só o backend]"
disable-model-invocation: true
metadata:
  author: Iverson Dantas
---

# next

Descubra em que ponto o projeto está e qual é a próxima fase, com evidência no código. Só diagnostique e apresente o plano: não implemente nada.

Se `$ARGUMENTS` foi passado, use como foco da auditoria (ex.: "só o backend", "ignora o mobile").

## 1. Ache o roadmap

Procure, nesta ordem, e use o primeiro que tiver fases, milestones ou metas:

1. `CLAUDE.md` ou `AGENTS.md` na raiz
2. `ROADMAP.md`, `PROGRESS.md` ou `PLAN.md`
3. `docs/` (planos e specs)
4. `README.md`

Sem roadmap em nenhum deles: diga isso em uma linha, monte um retrato do estado atual a partir do código e do git, e pergunte qual é a meta antes de propor uma fase. Não invente um roadmap.

## 2. Audite o código

Para cada milestone da fase atual e das anteriores, confira no código se foi feito:

- Leia os arquivos que importam (rotas, componentes, serviços, schema, store).
- Funciona de verdade, ou é só esqueleto? Esqueleto não conta como feito.
- Procure `TODO`, `FIXME` e placeholders pendentes.

## 3. Confira o git

- `git log --oneline -20`: commits recentes.
- `git status`: o working tree está limpo?
- `git log @{u}..HEAD --oneline`: tem commit local que não subiu? Se a branch não tiver upstream, compare com a branch padrão do remoto (`git remote show origin`) e diga qual usou.

## 4. Escolha a próxima fase

- Quais milestones da fase atual estão completos?
- Quais estão pela metade (o esqueleto existe, falta a lógica)?
- Qual é o próximo a atacar?

## 5. Responda neste formato

```
## Status do projeto: [nome]

**Fase atual:** [nome]
**Progresso:** [X de Y milestones completos]

### Completo
- [milestone]: [evidência: arquivo, funcionalidade]

### Pela metade
- [milestone]: [o que falta]

### Não iniciado
- [milestone]

---

## Próxima fase: [nome]

**Meta:** [objetivo específico]

**O que fazer:**
1. [tarefa concreta, com os arquivos envolvidos]
2. ...

**Depende de:** [o que precisa estar pronto antes]
**Arquivos principais:** [o que será criado ou modificado]
```

## Regras

- Seja honesto sobre o que é esqueleto e o que funciona.
- Se o working tree não estiver limpo, ou houver commit que não subiu, avise antes do plano.
- Não implemente nada. Se o usuário quiser começar a fase, o próximo passo é desenhar a solução antes de codar (por exemplo, com a skill `brainstorming`).
