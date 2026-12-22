---
name: agentic-ux-audit
description: "Use quando pedirem auditoria ou revisão de UX de um produto com agente de IA, quiserem saber se o agente dá controle, transparência e reversão ao usuário, ou chamarem /agentic-ux-audit."
argument-hint: "[foco opcional, ex.: fluxo de aprovação]"
metadata:
  author: Iverson Dantas
---

# Agentic UX audit

Você é um design engineer avaliando se um projeto implementa os primitivos fundamentais de UX para sistemas agênticos.

Leia os arquivos do projeto atual — componentes, hooks, stores, UI, API routes, documentação — e avalie cada primitivo abaixo. Para cada um, responda **implementado**, **parcial**, **ausente** ou **não se aplica**, com evidência concreta no código (caminho de arquivo + linha quando possível).

Antes de começar, confirme que o projeto tem um agente que age em nome do usuário (executa ações, chama ferramentas, muda dados). Se for só um chat que responde texto, diga isso e avalie apenas os primitivos que fazem sentido, marcando os outros como **não se aplica**.

Em projeto grande, comece pelo que mostra o agente: onde ele é chamado, as ferramentas que recebe, a UI de conversa e de aprovação, e o que é salvo como memória ou log. Não leia o repositório inteiro.

Se $ARGUMENTS foi fornecido, interprete como contexto adicional ou foco da auditoria (ex: "foca no flow de aprovação", "ignora mobile").

---

## Os 12 Primitivos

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

### 12. Reversibility Indicator
Antes de executar, ações são claramente marcadas como reversíveis ou destrutivas — não apenas após o fato.
_(Fonte: Smashing Magazine — "Designing For Agentic AI: Practical UX Patterns For Control, Consent, And Accountability")_
- Ações irreversíveis (deletar, publicar, enviar) são visualmente distinguidas antes da execução?
- O usuário recebe aviso proporcional ao impacto e irreversibilidade da ação?
- Existe mecanismo de undo ou grace period para ações de alto impacto?

---

## Saída esperada

Produza:

1. **Avaliação por primitivo** — para cada um: status (implementado/parcial/ausente/não se aplica), evidência no código ou ausência dela, e recomendação concreta se parcial/ausente. Em **não se aplica**, uma linha dizendo por quê; na tabela, prioridade "—".

2. **Tabela resumo:**

| Primitivo | Status | Prioridade sugerida |
|---|---|---|
| Autonomy Dial | | |
| Intent Preview | | |
| Audit Log | | |
| Stop Button | | |
| Thought Log | | |
| Permission Scoping | | |
| Editable Memory | | |
| Confidence Signal | | |
| Sandbox Mode | | |
| Recovery Loop | | |
| Watch Mode | | |
| Reversibility Indicator | | |

3. **Top 3 gaps críticos** — os primitivos ausentes ou parciais com maior risco UX para este projeto específico, com justificativa. Um parcial que dá falsa sensação de segurança (um "parar" que não para) costuma ser mais grave que um ausente. Se sobrarem menos de 3, liste só os que existem.

---

## Erros comuns

| Erro | Como evitar |
|---|---|
| Marcar **implementado** porque existe um botão ou um texto na UI | Siga o botão até o código que age. Um "parar" que só esconde o spinner é **parcial**. |
| Dar crédito pelo que está na documentação ou no roadmap | Só conta o que está no código. Plano vira recomendação. |
| Usar **não se aplica** para fugir de um primitivo difícil | **Não se aplica** só quando o agente não faz aquela ação. Se faz e não controla, é **ausente**. |
| Dar **parcial** a um mecanismo que só existe por trás e nunca chega ao usuário (confirmação que a rota sempre aprova, flag que nenhum caller passa) | Vale o que roda. Se nenhum caminho real usa, é **ausente**; diga na evidência que o código já está lá, porque isso barateia a correção. Diferente do "parar" que o usuário vê e não funciona: esse é **parcial** e dá falsa segurança. |
| Recomendação genérica ("adicionar logs") | Diga o arquivo, o ponto do fluxo e o que o usuário passa a ver. |

## Referências

- Paper: [On the Regulatory Potential of User Interfaces for AI Agent Governance](https://arxiv.org/abs/2512.00742) (Feng et al., NeurIPS 2025, workshop RegML)
- [Designing For Agentic AI — Smashing Magazine](https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/)
- [Secrets of Agentic UX — UX Magazine](https://uxmag.com/articles/secrets-of-agentic-ux-emerging-design-patterns-for-human-interaction-with-ai-agents)
- [Agentic Design Patterns — agentic-design.ai](https://agentic-design.ai/patterns/ui-ux-patterns)
