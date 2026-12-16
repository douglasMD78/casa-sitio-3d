# Casa do Sítio — README visual

Acervo de vistas do projeto para futura documentação. Cada vista tem nome, ambiente, revisão e status. Não confundir estudo visual com projeto executivo.

[Galeria de vistas](https://douglasmd78.github.io/casa-sitio-3d/casa-sitio/documentacao/)

## Regra permanente — acervo visual do projeto (04/12/2026)

Toda vista criada especificamente para estudar ou documentar esta casa deve ser arquivada no acervo visual, mesmo que o pedido original seja apenas uma consulta no chat. Isso inclui plantas, vistas superiores e em perspectiva, cortes, esquemas com cotas, mapas de circulação, iluminação, pontos elétricos e hidráulicos, renders e comparativos de alternativas. Referências externas de inspiração não são vistas da casa e devem ser identificadas separadamente.

1. Antes de criar uma vista, consultar a revisão atual e os dados reais do ambiente; não inventar dimensões, geometria ou instalações. Registrar a origem e as hipóteses.
2. Salvar um arquivo reutilizável, preferencialmente SVG para diagramas técnicos e PNG/JPEG para imagens, com nome descritivo no padrão `ambiente/NN-descricao-vXX.ext`. Não reutilizar um número ou nome para sobrescrever uma vista histórica.
3. Manter as vistas técnicas publicáveis em `casa-sitio/documentacao/<ambiente>/`, com título legível, ambiente, revisão/commit de origem, medidas relevantes, data e situação: vigente, proposta, aprovada para estudo, histórica ou rejeitada. Atualizar o índice deste README e a galeria `index.html` na mesma alteração. Se uma vista se tornar obsoleta, preservar seu arquivo e atualizar seu status; nunca apresentar uma imagem de IA como representação dimensional exata.
4. Arquivar imagens fotorrealistas e materiais privados na Biblioteca ChatGPT, pasta Casa do Sitio/README-visual, organizada por ambiente. Não publicar capturas com dados pessoais nem links privados no repositório público. Usar o acervo de imagens para o futuro documento da casa; separar versões rejeitadas.
5. Cada vista deve poder ser aberta individualmente por link direto, sem procurar no histórico do chat. Ao entregar, informar o nome e o acesso à vista, à galeria ou à pasta pertinente. Se houver publicação no GitHub Pages, verificar o resultado da implantação e, quando possível, a URL pública; se ainda não estiver disponível, fornecer a alternativa do arquivo no GitHub ou na biblioteca e informar a limitação.
6. Em uma nova conversa, ler AGENTS.md, MEMORIAL.md, LEIA-ME-IA.md e este índice antes de retomar o projeto. Consultar as vistas existentes antes de recriá-las. A documentação é cumulativa e será a base do documento consolidado da casa.
7. Se faltar acesso ao repositório, ao arquivo ou à biblioteca, não afirmar que foi salvo: entregar o arquivo disponível e indicar explicitamente o que ainda precisa ser arquivado. O modo de mesclagem JSON do botão IA continua restrito a dados; a manutenção da galeria ocorre em fluxo de documentação separado.

A galeria é acessível em [Galeria visual](https://douglasmd78.github.io/casa-sitio-3d/casa-sitio/documentacao/index.html). A aprovação de uma vista visual não equivale a aprovação de execução da obra.

## Vistas técnicas

- [Cozinha · 02 — Vão reservado da geladeira](cozinha/02-vao-geladeira-v91.svg) — 118,5 cm entre a ponta da bancada e a parede direita; geladeira 83,5 cm, folgas 10 e 25 cm; 7,5 cm atrás. Vista proporcional; V91, cozinha rev. 28. Dados: commit ae58d0f, 04/12/2026; vigente no modelo, sem aprovação executiva.

- [Cozinha · 01 — Planta de bancadas e circulação](cozinha/01-planta-bancadas-v91.svg) — Medidas atuais 331,5 × 65, 235 × 60, ilha 180 × 90; corredores de 110, 90 e 120 cm.
- [Exterior · 01 — Níveis V89 (histórico)](externo/01-niveis-v89.svg) — Estudo anterior, não utilizar como cota atual.
- [Exterior · 02 — Caimento V90 (histórico)](externo/02-caimento-v90.svg) — Estudo anterior: 10/9 cm, substituído na V91.
- [Exterior · 03 — Calçada de proteção V91](externo/03-calcada-protecao-v91.svg) — 6/5 cm acima do solo; 50 cm; caimento 2%.
- [Exterior · 04 — Corredor sem grama (conceito)](externo/04-corredor-brita-pisantes-conceito.svg) — Brita em toda a faixa restante; proposta não implementada na maquete V91.

## Imagens fotorrealistas

Os arquivos de imagem gerados nesta conversa estão arquivados separadamente na Biblioteca ChatGPT em Casa do Sitio/README-visual (Fachada, Estudos anteriores). Versões rejeitadas não representam a geometria aprovada. Não duplicar dados privados da biblioteca em repositório público.

## Convenção de nomes

`ambiente/NN-descricao-vXX.ext` — indicar conceito ou histórico quando não vigente. Para futuras vistas, registrar data, revisão, dimensões e se é maquete, esquema ou interpretação fotorrealista.

## Limitações

As vistas SVG foram recriadas a partir das medidas e esquemas desta conversa; não são cópias pixel a pixel do chat. As vistas de conversas anteriores não recuperadas ainda não estão catalogadas. A consulta à maquete por URL com v=91 não congela uma revisão histórica; o commit de referência é `90f80676e5bc3919bf52b42343dd701f30fcfff2`.

- [Social · 01 — Iluminação V120](social/01-iluminacao-v120.svg) — 12 luminárias de teto, seis reservas, pendente único no jantar. Estudo, não execução. Dados-base V119, 07/12/2026.

- [Social · 02 — Sala e jantar V121](social/02-salas-v121.svg) — plafon central, seis spots periféricos, pendente único sobre mesa; V120 anterior rejeitada esteticamente. Proposta para estudo, 07/12/2026.

- [Exterior · 05 — Portões de madeira V122](externo/05-portoes-v122.svg) — vãos de 3 m na frente e fundos; eixo direito comum, altura de estudo 2,50 m; proposta reversível, 15/12/2026.

- [Social · 03 — Teto aparente V123](../?teto=rustico#estar) — vista interativa em caminhada, proposta reversível; maçaranduba envernizada e telhas aparentes. Base geométrica V122; sem validação estrutural ou luminotécnica.
