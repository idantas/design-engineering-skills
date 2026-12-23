# Design Engineering Skills

Skills de design engineering para agentes de código (Claude Code, Codex, Cursor): planejar, auditar a UX de produtos com agente, escrever código enxuto e revisar antes de subir. São as que eu uso no dia a dia. Cada pasta em `skills/` é uma skill completa.

Open source, licença MIT: pode usar, copiar e adaptar, mantendo o crédito.

| Skill | Para que serve |
|---|---|
| [you-sure](skills/you-sure) | Revisa um plano ou recomendação antes de entregar e calcula a confiança a partir de evidência. Roda sozinha em planos, em "tem certeza?" e antes de ações sem volta. |
| [agentic-ux-audit](skills/agentic-ux-audit) | Audita a UX de um produto com IA em 23 itens e três blocos: controle (o agente respeita a pessoa?), pessoas (ela entende, confia na medida certa e corrige?) e agentes (AX: um agente externo consegue usar o produto?). |
| [next](skills/next) | Lê o projeto e o roadmap e diz qual é a próxima fase, separando o que funciona do que só existe no código. |
| [lazy-code](skills/lazy-code) | Faz a menor mudança completa: sem abstração, dependência ou código "para depois". |
| [code-review-seguro](skills/code-review-seguro) | Revisa um diff antes de subir: bug, segurança, escala e teste, com veredito. |

## Instalar

Claude Code, só para você:

```bash
git clone https://github.com/idantas/design-engineering-skills.git
cp -R design-engineering-skills/skills/you-sure ~/.claude/skills/
```

Troque `you-sure` pela skill que quiser. Para um projeto só, copie para `.claude/skills/` dentro dele. No Codex e no Cursor, use a pasta de skills de cada um.

## Licença

MIT, em `LICENSE`. `lazy-code` e `code-review-seguro` são adaptações do [Ponytail](https://github.com/DietrichGebert/ponytail), de DietrichGebert, também MIT: cada uma traz a licença original na própria pasta.
