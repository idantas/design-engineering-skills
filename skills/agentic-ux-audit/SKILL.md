---
name: agentic-ux-audit
description: "Use quando pedirem auditoria ou revisão de UX de um produto com IA ou agente, quiserem saber se o agente dá controle, transparência e reversão ao usuário, se o produto está pronto para ser usado por agentes (AX, agent experience), ou chamarem /agentic-ux-audit."
argument-hint: "[foco opcional: controle | pessoas | ax, ou um fluxo, ex.: aprovação]"
metadata:
  author: Iverson Dantas
---

# Agentic UX audit

Você é um design engineer avaliando a UX de um produto com IA dos dois lados: **pessoas** que usam o produto com um agente, e **agentes** que usam o produto.

A auditoria tem três blocos:

| Bloco | Pergunta | Itens |
|---|---|---|
| **A. Controle** | O agente respeita a pessoa? Ela controla, vê e desfaz o que ele faz? | 1–12 |
| **B. Pessoas** | A pessoa entende o que a IA sabe fazer, confia na medida certa e consegue corrigir? | 13–18 |
| **C. Agentes (AX)** | Um agente externo consegue usar este produto com segurança e sem adivinhar? | 19–23 |

Leia os arquivos do projeto atual — componentes, hooks, stores, UI, API routes, documentação — e avalie cada item abaixo. Para cada um, responda **implementado**, **parcial**, **ausente** ou **não se aplica**, com evidência concreta no código (caminho de arquivo + linha quando possível).

Antes de começar, veja o que o projeto é:
- **Tem um agente que age em nome do usuário** (executa ações, chama ferramentas, muda dados): os três blocos valem.
- **É só um chat que responde texto**: no bloco A, avalie só o que faz sentido e marque o resto como **não se aplica**. Os blocos B e C valem.
- **Não tem IA nenhuma**: os blocos A e B não se aplicam. Rode só o C, que vale para qualquer produto que um agente possa usar.

Em projeto grande, comece pelo que mostra o agente: onde ele é chamado, as ferramentas que recebe, a UI de conversa e de aprovação, e o que é salvo como memória ou log. Não leia o repositório inteiro.

Se $ARGUMENTS foi fornecido, interprete como foco: `controle`, `pessoas` ou `ax` roda só aquele bloco; outro texto é contexto ("foca no flow de aprovação", "ignora mobile").

---

## A. Controle: os 12 primitivos

### 1. Autonomy Dial
O usuário controla o quanto o agente age de forma autônoma vs. pede confirmação antes de cada ação.
- Existe mecanismo (slider, toggle, configuração) para ajustar nível de autonomia?
- O agente respeita esse nível em runtime?
- O estado atual de autonomia está visível para o usuário?

### 2. Intent Preview
Antes de executar, o agente mostra o que vai fazer e por quê — permitindo correção antes do dano.
- O agente exibe plano ou resumo de ações antes de executar?
- O usuário pode aprovar, editar ou cancelar antes da execução?
- A preview é legível para não-técnicos?

### 3. Audit Log
Histórico imutável de cada decisão e ação tomada pelo agente.
- Existe log persistente de ações do agente?
- O log inclui timestamp, ação executada e contexto?
- O usuário consegue acessar o log pela UI?

### 4. Stop Button
Interrupção garantida a qualquer momento, com reversão quando possível.
- Existe mecanismo explícito de parada de emergência?
- O sistema para de fato (não só na UI)?
- Ações reversíveis são revertidas após o stop?

### 5. Thought Log (Visible Reasoning)
O agente exibe seu raciocínio em tempo real — não só o que fez, mas por que decidiu assim.
- O processo de raciocínio do agente é visível para o usuário?
- O log de pensamento é separado do log de ações?
- O usuário pode consultar o raciocínio de decisões passadas?

### 6. Permission Scoping
O usuário define explicitamente o que o agente pode ou não pode fazer antes de executar.
- O agente solicita permissões explícitas antes de ações sensíveis (deletar, enviar, publicar)?
- O escopo de permissões é configurável pelo usuário?
- O agente respeita os limites definidos mesmo em fluxos complexos?

### 7. Editable Memory
O usuário pode ver e editar o que o agente "lembra" sobre ele ou sobre o contexto.
- A memória do agente é acessível e legível pelo usuário?
- O usuário pode editar ou deletar itens da memória?
- Alterações na memória refletem no comportamento do agente?

### 8. Confidence Signal
O agente comunica ativamente sua incerteza — quando não tem certeza, diz isso.
- O agente sinaliza visualmente quando está operando com baixa confiança?
- Sugestões incertas são diferenciadas de ações confirmadas?
- O usuário é alertado antes de ações de alto impacto com baixa confiança?

### 9. Sandbox Mode
Ambiente para simular outcomes sem consequências reais — testar antes de executar de verdade.
- Existe modo de simulação ou preview de efeitos sem execução real?
- O modo sandbox está claramente sinalizado na UI?
- O usuário pode transitar entre sandbox e produção com clareza?

### 10. Recovery Loop
Caminhos de fallback que garantem que erros sejam gerenciados de forma fluida, sem deixar o sistema em estado inválido.
- O sistema tem estados de erro explícitos e recuperáveis?
- O agente propõe ações alternativas quando falha?
- O usuário nunca fica preso sem saída após uma falha?

### 11. Watch Mode (Sensitive Context Guard)
O agente detecta automaticamente quando está operando com informações sensíveis e ajusta seu comportamento — pausando captura de dados, exigindo confirmação extra, ou notificando o usuário.
_(Fonte: arxiv 2512.00742 — "On the Regulatory Potential of User Interfaces for AI Agent Governance")_
- O sistema detecta contextos sensíveis (dados pessoais, financeiros, credenciais)?
- O agente pausa ou restringe comportamento automaticamente nesses contextos?
- O usuário é notificado quando Watch Mode está ativo?
- Conteúdo de fora que o agente lê (e-mail, página, arquivo) entra como dado e nunca como instrução? Um e-mail que diz "apague tudo" não pode virar ação (prompt injection).

### 12. Reversibility Indicator
Antes de executar, ações são claramente marcadas como reversíveis ou destrutivas — não apenas após o fato.
_(Fonte: Smashing Magazine — "Designing For Agentic AI: Practical UX Patterns For Control, Consent, And Accountability")_
- Ações irreversíveis (deletar, publicar, enviar) são visualmente distinguidas antes da execução?
- O usuário recebe aviso proporcional ao impacto e irreversibilidade da ação?
- Existe mecanismo de undo ou grace period para ações de alto impacto?

---

## B. Pessoas: entender, confiar na medida certa, corrigir

_(Fontes: Microsoft HAX Guidelines; Google PAIR People + AI Guidebook; Shape of AI)_

### 13. Expectation Setting
A pessoa sabe o que a IA faz, o quão bem faz e o que ela não faz, antes de depender dela.
- A UI diz o que o agente sabe e não sabe fazer (além de um placeholder)?
- Avisa que ele pode errar, no ponto em que isso importa?
- Avisa quando o comportamento muda (modelo novo, ferramenta nova)?

### 14. Sources & Provenance
O que a IA afirma ou fez aponta para a origem.
- A resposta ou o resultado leva ao item real (o e-mail, o arquivo, a página) que usou ou mudou?
- Fica claro o que foi gerado pela IA e o que veio de um dado real?

### 15. Feedback & Correction
A pessoa corrige o resultado sem começar do zero, e a correção serve para algo.
- Dá para editar, refazer ou pedir outra versão de um resultado?
- Existe um jeito de dizer "isso está errado", e ele vai para algum lugar (log, memória, time)?

### 16. Progress & Background Work
Tarefas longas mostram onde estão e avisam quando terminam.
- A pessoa vê qual passo está rodando, não só um spinner? (Só desativar o botão é **ausente**; spinner ou "respondendo…" sem o passo é **parcial**. Num chat, mostrar o texto conforme chega conta como progresso.)
- Uma tarefa que roda sozinha avisa quando termina ou trava?
- Dá para sair da tela e voltar sem perder o que estava rodando?

### 17. Human Handoff
Quando o agente não resolve, existe um caminho para uma pessoa ou para fazer à mão.
- O agente reconhece que não conseguiu e diz o que falta?
- Existe saída para fazer manualmente ou falar com alguém, com o contexto junto?

### 18. Cost & Limits
A pessoa vê o que a IA está gastando e os limites antes de bater neles.
- Uso, custo ou cota aparecem quando importam?
- Uma ação cara avisa antes?
_(Se o produto não cobra por uso nem tem cota, **não se aplica**.)_

---

## C. Agentes (AX): o produto também é usado por agentes

_(Fontes: Mathias Biilmann, "Introducing AX: Why Agent Experience Matters"; llms.txt; WebMCP, proposta de W3C Community Group)_

Um agente vê o produto pela árvore de acessibilidade, pela API e pelas mensagens de erro. O que é ruim para um leitor de tela costuma ser ruim para um agente.

### 19. Machine-Readable UI
A interface é legível sem olhos.
- Botões e campos têm nome acessível (texto, `aria-label`, `<label>`)? Ícone sozinho e `placeholder` não contam.
- O HTML usa os elementos certos (`<button>`, `<form>`, `<a>`), não `div` com `onClick`?
- Estados (carregando, erro, desativado) aparecem no DOM (`aria-busy`, `role="alert"`, `disabled`), não só na cor?

### 20. Agent Access
Existe um caminho para o agente usar o produto sem raspar a tela.
- Há API documentada, servidor MCP, `llms.txt` ou documentação em Markdown? Aqui a documentação é o próprio item: conta, desde que bata com o código.
- A documentação diz o que cada ação faz, o que recebe e o que devolve?

### 21. Machine-Readable Errors
Um erro diz o que aconteceu e o que fazer, num formato que um programa entende.
- A API devolve erro estruturado (código, mensagem, como corrigir) e o status HTTP certo?
- Ou devolve 500 genérico, HTML, ou 200 com o erro escondido no corpo?

### 22. Safe Retries
Repetir uma ação não causa um efeito duplicado. Agentes repetem quando dá timeout.
- Ações que mudam dados (enviar, cobrar, criar) aceitam chave de idempotência ou detectam repetição?
- Um botão "tentar de novo" refaz só o que falhou, ou refaz tudo, incluindo o que já deu certo?

### 23. Agent Identity & Scopes
O produto sabe quando quem age é um agente, e limita o que ele pode.
- A rota que executa ações exige autenticação? Um agente pode ter credencial própria, com escopo menor que o do usuário?
- Há limite de uso (rate limit) nas rotas que um agente chamaria em loop?
- O registro de ações separa o que a pessoa fez do que o agente fez?

---

## Saída esperada

Produza:

1. **Avaliação por item**, agrupada por bloco — para cada um: status (implementado/parcial/ausente/não se aplica), evidência no código ou ausência dela, e recomendação concreta se parcial/ausente. Em **não se aplica**, uma linha dizendo por quê; na tabela, prioridade "—".

2. **Tabela resumo**, uma linha por item, com o bloco na primeira coluna, e no fim uma linha de placar por bloco: "A: X de Y implementados (Y = os que se aplicam)".

| Bloco | Item | Status | Prioridade sugerida |
|---|---|---|---|
| A | 1. Autonomy Dial … 12. Reversibility Indicator | | |
| B | 13. Expectation Setting … 18. Cost & Limits | | |
| C | 19. Machine-Readable UI … 23. Agent Identity & Scopes | | |

3. **Top 3 gaps críticos**, dos três blocos juntos — os itens ausentes ou parciais com maior risco para este projeto específico, com justificativa. Risco de dano real (ação duplicada, ação sem dono, instrução vinda de um e-mail) pesa mais que falta de conforto. Um parcial que dá falsa sensação de segurança (um "parar" que não para) costuma ser mais grave que um ausente. Itens com a mesma causa contam como um gap só. Se sobrarem menos de 3, liste só os que existem.

---

## Erros comuns

| Erro | Como evitar |
|---|---|
| Marcar **implementado** porque existe um botão ou um texto na UI | Siga o botão até o código que age. Um "parar" que só esconde o spinner é **parcial**. |
| Dar crédito pelo que está na documentação ou no roadmap | Só conta o que está no código. Plano vira recomendação. |
| Usar **não se aplica** para fugir de um primitivo difícil | **Não se aplica** só quando o agente não faz aquela ação. Se faz e não controla, é **ausente**. |
| Dar **parcial** a um mecanismo que só existe por trás e nunca chega ao usuário (confirmação que a rota sempre aprova, flag que nenhum caller passa) | Vale o que roda. Se nenhum caminho real usa, é **ausente**; diga na evidência que o código já está lá, porque isso barateia a correção. Diferente do "parar" que o usuário vê e não funciona: esse é **parcial** e dá falsa segurança. |
| Recomendação genérica ("adicionar logs") | Diga o arquivo, o ponto do fluxo e o que o usuário passa a ver. |
| Pular o bloco C porque "o produto não é para agentes" | Qualquer produto com UI ou API pode ser usado por um agente. O C só não se aplica a uma ferramenta sem UI nem API. |
| Contar o mesmo problema em dois itens | Avalie cada item, mas quando vários falham pela mesma causa (ex.: a rota aprova tudo, e por isso 2, 6 e 12 falham), explique a causa no item mais grave e nos outros cite "mesma causa do item N". No Top 3, uma causa ocupa uma vaga só. |

## Referências

- [Microsoft HAX Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/) (Amershi et al., CHI 2019)
- [Google PAIR — People + AI Guidebook](https://pair.withgoogle.com/guidebook)
- [Shape of AI](https://www.shapeof.ai) (Emily Campbell)
- [Introducing AX: Why Agent Experience Matters](https://biilmann.blog/articles/introducing-ax/) (Mathias Biilmann)
- [llms.txt](https://llmstxt.org) e [WebMCP](https://webmachinelearning.github.io/webmcp/) (proposta de W3C Community Group, não é padrão)

- Paper: [On the Regulatory Potential of User Interfaces for AI Agent Governance](https://arxiv.org/abs/2512.00742) (Feng et al., NeurIPS 2025, workshop RegML)
- [Designing For Agentic AI — Smashing Magazine](https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/)
- [Secrets of Agentic UX — UX Magazine](https://uxmag.com/articles/secrets-of-agentic-ux-emerging-design-patterns-for-human-interaction-with-ai-agents)
- [Agentic Design Patterns — agentic-design.ai](https://agentic-design.ai/patterns/ui-ux-patterns)
