# Casa do Sítio 3D

Maquete interativa em Three.js para estudo de uma residência farmhouse contemporânea, integrada às necessidades de moradia, criação de conteúdo, funcionalidade e automação progressiva.

**[Abrir a maquete](https://douglasmd78.github.io/casa-sitio-3d/casa-sitio/)**

## Documentação
- **[Abrir galeria visual da casa](https://douglasmd78.github.io/casa-sitio-3d/casa-sitio/documentacao/index.html)** — vistas nomeadas e acessíveis individualmente.
- [README do acervo visual e regra permanente](casa-sitio/documentacao/README.md) — toda vista específica da casa deve ser arquivada para o documento futuro.
- [Memorial vivo de intenções](MEMORIAL.md) — requisitos, preferências, critérios e pendências dos proprietários.
- [AGENTS.md](AGENTS.md) — instruções para agentes de programação e outras IAs.
- [CLAUDE.md](CLAUDE.md) — contexto de projeto para Claude Code.
- [Guia técnico da maquete](casa-sitio/LEIA-ME-IA.md) — convenções de medidas, catálogo e conferência.
- [Estudo dos quartos](casa-sitio/dados/eletrica/ESTUDO-QUARTOS.md) — histórico de propostas.

## Estrutura
- `casa-sitio/dados/casa.json`: arquitetura, cômodos e aberturas.
- `casa-sitio/dados/comodos/`: inventário, instalações e propostas por cômodo.
- `casa-sitio/motor/`: motor de visualização e interação.
- `casa-sitio/texturas/`: recursos visuais.

## Fluxo de trabalho
- `main`: versão corrente do projeto. A presença de uma proposta no branch não é aprovação de obra.
- Mudanças de ambientes e recursos novos são propostas em branches `feature/*` e revisadas por Pull Requests, salvo fluxo explicitamente solicitado pelo proprietário.
- Não alterar geometria arquitetônica e demais cômodos sem solicitação explícita.
- Conferir dados, circulação, interferências e compatibilidade antes de aprovar. Separar estudo, decisão e execução.
- O projeto 3D já está no repositório; a implantação do site pode depender da publicação do GitHub Pages. A maquete não substitui projeto executivo.
