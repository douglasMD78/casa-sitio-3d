# AGENTS.md — Casa do Sítio 3D

## Leitura obrigatória
1. [MEMORIAL.md](MEMORIAL.md): requisitos, preferências, critérios de projeto e pendências. Leia antes de propor ou implementar mudanças; preservar o propósito de moradia + criação de conteúdo.
2. [casa-sitio/LEIA-ME-IA.md](casa-sitio/LEIA-ME-IA.md): convenções de dados, coordenadas, catálogo e conferência.
3. Leia os arquivos reais do ambiente e do motor afetados, conforme o pedido. A fonte dimensional é `casa-sitio/dados/casa.json`; inventário em `casa-sitio/dados/comodos/`.

4. [README do acervo visual](casa-sitio/documentacao/README.md): regra obrigatória de arquivamento, nomenclatura, revisão e publicação das vistas. Consultar também ao iniciar outra conversa.

## Regras de trabalho
- Escopo: modificar somente o que foi pedido. Para edição de ambiente, use dados JSON e catálogo existente. Não alterar estrutura, arquitetura, outros cômodos, recursos de navegação ou motor para acomodar um pedido de mobiliário. Alteração do motor apenas quando o proprietário solicitar funcionalidade, correção ou modelo que exija código.
- Diferencie modo de mesclagem pelo botão IA (seguir JSON do guia) de edição direta do Git. Não aplicar formato de mesclagem ao arquivo inteiro. IDs estáveis e únicos, unidades em centímetros, status correto, incremento de revisão ao editar cômodo; preserve campos e peças não relacionados.
- Pedidos de estudo permitem propor alternativas com hipóteses explícitas e status `proposta`, sem tratar isso como execução aprovada. Pergunte quando falta informação essencial para uma decisão definitiva/irreversível. Se o pedido é só discutir, não editar.
- Teste colisões, portas/janelas, móveis abertos, passagem, tomadas acessíveis, interferências entre paredes e sistemas; confira catálogo e materiais reais. Para alterações no motor, execute testes pertinentes, considere desktop e móvel, preserve recursos existentes e indique se não houve teste real de navegador.
- Preferir branches `feature/*` e PR para mudanças de ambientes/novos recursos, conforme README; respeitar autorização explícita do proprietário para o fluxo adotado. Nunca sobrescrever trabalho concorrente; conferir HEAD antes do commit e utilizar atualização segura.
- O repositório é público. Não armazenar dados pessoais ou segredos. Nenhuma maquete ou proposta substitui projeto executivo e conferência em obra.
- Ao concluir, informe mudanças e decisões adotadas, verificações e limitações. Atualize o memorial quando uma preferência duradoura for confirmada. Se houver atualização publicada, forneça link com revisão; não confunda commit com implantação verificada.

- **Acervo visual obrigatório:** toda vista específica da casa gerada no chat ou no projeto deve ser nomeada, arquivada, catalogada e acessível por link individual, conforme a regra permanente do [README visual](casa-sitio/documentacao/README.md). Atualizar a galeria e o índice, separar propostas/históricos/rejeitadas e verificar a publicação. Não afirmar salvamento ou acesso que não foi confirmado.

- Controle de ajuste preciso (V92): preservar cotas clicáveis, referência a obstáculos mais próximos, opção de paredes, edição dimensional com âncora e rascunho local. Testar folgas por interseção real da caixa nominal; não confundir limite aberto com parede física ou caixa fechada com envelope de abertura. Não deformar equipamentos de catálogo ou mover instalações sem decisão explícita.

- V93: conservar seleção independente de pares, cotas positivas e contatos 0 cm distinguíveis, régua múltipla com A/B, referência de captura, coordenadas em cm e ponto bruto versus projeção. Não tratar caixa nominal como malha real, nem diagonal como largura de circulação. Invalidar medidas manuais após mudança geométrica.

- V94: manter o acesso direto à lista de ocultas, restauração individual e distinção entre peças ocultadas diretamente e por vínculo. Não exigir restaurar todas para voltar a ver uma peça; não alterar inventário para controlar visibilidade.

- V95: o vão reservado da geladeira é parede direita menos a ponta da bancada dos fundos, não uma folga lateral do eletrodoméstico. Preservar edição explícita por redimensionamento da bancada, sem deslocar equipamento ou instalações; priorizar filete terminal em pequenos ajustes.

- V96: manter Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z acessíveis durante ajustes, sem obrigar fechar ficha. Histórico cronológico de alterações de dados e visibilidade individual, com preservação de seleção e botões rápidos. Digitação não confirmada deve ser cancelada antes de desfazer alterações aplicadas.

- V97: cotas de folga devem indicar explicitamente qual peça será deslocada. Corredor pia/ilha mantém bancada fixa e move somente a ilha, independente de qual das duas foi selecionada. Preservar escolha de referência e não deslocar instalações sem decisão explícita.

- V98: preservar seleção múltipla, principal explícita e translação atômica validada de todas as peças, uma ação de histórico. Não escalar secundárias nem mover instalações não selecionadas.

- V99: linhas invisíveis são referências gráficas independentes de zoneamento, perpendiculares às paredes laterais, editáveis e persistentes. Não modificar a malha ou limites oficiais quando mover os traços.

- V100: zoneamento visual por três comprimentos com travas individuais; preservar soma total do vão social e jamais alterar ambiente travado por compensação. Reset explicitamente destrava. Manter histórico e persistência independentes da geometria física.

- V101: manter controle acessível de afastamento das banquetas em prévia, sem alterar posições definitivas; permitir cruzar limite virtual cozinha/jantar durante o estudo. Distinguir envelope de mesa/cadeiras de medida de pessoa sentada. Não usar a prévia como posição de instalação.

- V102: preservar guia longitudinal central opcional, independente das divisões transversais e travas de comprimento. Calcular pelo centro geométrico do vão social, sem mover objetos ou criar obstáculo.

- V103: preservar guias personalizadas independentes, criação por dois pontos com eixo X/Z, edição numérica, visibilidade individual e geral, histórico e armazenamento local. Não confundir guias com divisões do ambiente, geometria, instalações ou régua. Manter guias anteriores intactas ao acrescentar novas.

- V104: preservar opção de sentido da P2 independente da P1 e das alturas 210/240; reconstruir geometria/arcos e invalidar caches ao inverter, sem alterar vão ou layout. Original fora 180°, estudo dentro 90°.

- V105: nunca inserir painel de um móvel não selecionado antes da ficha corrente. Estudo de banquetas exclusivo da ilha/banquetas da cozinha; botão dedicado é ação explícita. Cadeiras do jantar são outro sistema.

- V106: P2 aceita fora 180°, dentro 90° e dentro 180°, com estado distinto e persistência compatível. Não aprovar execução apenas com simulação de giro.

- V107: profundidade da ilha COZ-ILHA-APOIO obrigatoriamente 100 cm; não reduzir ou aumentar sem nova decisão explícita. Preservar posição, instalações e demais ajustes; não confundir profundidade com comprimento de 180 cm.

- V108: centralizar estudos alternativos no menu Layout por ambiente, sem inventar opções ainda não definidas. Posições de cocção mudam em conjunto cooktop, forno e aéreo técnico; preservar instalações e demais móveis. Cotas a partir da origem real da bancada, não confundir sentido do eixo Z. Alternativas de estudo, não liberar fabricação.

- V109: limitar estudos de cocção a 35 cm ou menos (35/30/25/22 na composição atual); manter bancada lateral sem marcenaria inferior até pedido de estudo de módulos, sem liberar apoio, recortes ou instalação. Preservar demais peças e rascunhos; comparar folgas e regras térmicas, não confundir ausência de sobreposição com conforto de uso.

- V110: opção E de 21,65 cm é padrão de cocção (eixo 125 cm desde fundos), centralização de referência para corredor de 120 cm; manter A/B/C/D e não deslocar a ilha nem modificar instalações. Migração única, preservar alterações locais posteriores.

- V111: bancada da pia sem marcenaria inferior e sem aéreos do canto; preservar granito, cuba, torneira, lava-louças, medidas e instalações. Manter as cinco alternativas da cocção, aéreo técnico e aéreo após cooktop. Não repor armários removidos antes de novo pedido; apoio do tampo a estudar.

- V112: bancada lateral com 220 cm, recuo pela ponta do jantar; preservar início, cooktop, forno e ilha. Alinhamento de referência para corredor pia–ilha de 120 cm; não confundir arquivo base de 110 cm com rascunho local. Não mover instalações.

- V113: manter Marcenaria como menu independente e Armários como primeira subseção. A/B/C são propostas reversíveis de módulos nominais, não compras ou fabricação; conservar opção livre, posição de eletros e instalações, histórico e rascunho. Base preferencial de alvenaria 12 cm com recuo 8 cm, sem invadir lava-louças ou forno; cotas dependem dos módulos reais.

- V114: interação direta por grupo móvel identificado; preservar prioridade de régua, guias, edição e multisseleção, modo Selecionar e todos os identificadores de comandos. Ações antes de dados técnicos. Não alterar dados de obra em auditoria de UX.

- V115: usabilidade mobile para apresentação a profissionais, sem ampliar escopo do produto. Preservar desktop V114, dados e comandos; navegação compacta, ficha sob demanda e proteção de gestos. Teste em aparelhos reais pendente.

- V116: bancada lateral volta a 235 cm pela ponta do jantar; manter canto, cooktop, forno, ilha e instalações. Avanço de 15 cm para corredor local de 120 cm. Recalcular apenas as composições de marcenaria selecionadas; conservar referência sem armários e ajustes locais. Não mudar a interface.

- V117: manter opção D de marcenaria como estudo reversível, sem alterar A/B/C. Frentes técnicas não significam apoio/ventilação aprovados; preservar todos os pontos e avisar interferência na divisória do depurador e acesso da lava-louças. Não deslocar instalações sem decisão explícita.

- V118: corrigir acabamento visual D sem liberar execução; grelha simulada removível, preservar folgas técnicas e modelos, aéreos 35 cm, sem mover instalações ou bancadas locais. Diagnóstico de encontro longitudinal pela geometria resolvida.

- V119: restaurar encontro L original, sem mudar comprimento das bancadas, ilha ou pontos. Se rascunho deslocou bancada, cocção vinculada acompanha a restauração da sua posição nominal; backup. Canto cego e acabamentos D são visualização, não liberação executiva. Manter acesso a reservas e alternativas.

- V120: preservar preferência por pendente único central sobre mesa, sem pendentes na ilha. Reservas não emitem luz. Infraestrutura e cenas de estudo não equivalem a projeto elétrico; preservar dados existentes, validar pontos, placas, circuitos e estrutura.

- V121: referência residencial aprovada para estudo das salas: um plafon central, seis mini spots periféricos, um lustre único de cúpula. Sem three-way convencional no social; manter comandos físicos simples e infraestrutura de automação. Cozinha provisória até estudo próprio. Não executar com base na prévia.
