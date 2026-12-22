# PORTFOLIO MASTERPLAN — Beyond code. Engineering intelligence.

## 1. Propósito
Portfólio pessoal bilíngue de Philipe Democh. A experiência deve comunicar engenharia de dados, IA e sistemas por meio de uma narrativa astronômica autoral, não de um catálogo corporativo. Universo → conexão → criação. Nexus conecta decisões; Forja fabrica inteligência.

## 2. Identidade e conteúdo
- Abertura: fotografia real Cosmic Cliffs (James Webb), composição estática aprovada, tipografia editorial e fundo escuro.
- Nexus: Nebulosa da Tarântula, filamentos como metáfora de integração. IBP da demanda ao caixa: forecast anual, S&OP, capacidade, produção, MRP, estoque, S&OE, finanças, FVA, Bias, WMAPE, PMR/PMP/PME, CCC, margem e fluxo de caixa. Python, PostgreSQL, DuckDB, Parquet, Docker, Grafana, Prometheus. Fundação de dados e PMR/PMP implementados; demais capacidades conforme maturidade comprovada no README.
- Forja: Pilares da Criação, formação estelar como metáfora de fabricação de agentes. Ollama local para inferência, adaptadores de outras LLMs, MCP/APIs, oficinas isoladas, avaliações, aprovação humana, observabilidade e governança. Independente do Nexus, primeira integração prevista conforme documentação. Não confundir inferência com treinamento ou afirmar integração executável sem evidência.
- Preservar PT/EN, links aos READMEs, créditos científicos e distinção entre visão e implementação. Sem simuladores, fotos corporativas genéricas ou dashboards fictícios.
- LinkedIn e currículo futuros devem refletir a mesma narrativa sem inventar experiência ou resultados.

## 3. Prioridade imediata: estabilidade
1. Baixar fotografias de fontes oficiais NASA/ESA/STScI, verificar identidade, licença e créditos.
2. Armazenar em assets/images/ no próprio repositório, gerar variantes JPEG/WebP responsivas; manter JPEG fallback.
3. Validar HTTP 200, MIME, dimensões, integridade, carregamento sem JavaScript e sem dependência de CORS.
4. Verificar publicação GitHub Pages e commit efetivamente servido. Não confundir commit com deploy.
5. Preservar hero aprovado até que nova versão passe nos testes.

## 4. Visão futura: universo literalmente em movimento
Objetivo artístico: atmosfera viva, poeira e gás fluindo localmente, estrelas estáveis, profundidade cinematográfica. Não deslocar a fotografia inteira, não usar zoom pulsante, recortes duplicados, partículas genéricas ou parallax brusco. Não apresentar simulação como movimento astronômico observado.

### Arquitetura proposta
- Imagem original local como camada base sempre visível.
- Protótipo isolado em branch feature/living-universe.
- Pipeline offline: análise da fotografia, máscaras suaves de estrelas e gás, mapa de profundidade artístico, campo vetorial multiescala. Optical flow real exige sequência temporal; para foto única usar campo sintético explicitamente identificado.
- WebGL/GLSL: advecção de textura por pixel, campos de fluxo contínuos, preservação de detalhes e luminância, bordas estáveis, composição sem emendas. Opcional: vídeo pré-renderizado local em loop suave com poster estático, se superar shader em qualidade e eficiência.
- Movimento de câmera somente se aprovado; prioridade para movimento interno da matéria.
- Canvas transparente sobre imagem base; revelar apenas após primeiro frame válido; em erro, perda de contexto, falha de textura ou CORS, ocultar canvas imediatamente. Nunca substituir a fotografia por um fundo vazio.
- Resolução adaptativa, orçamento de GPU, pausa fora da viewport e em aba oculta, controle de movimento acessível e prefers-reduced-motion. Sem capturar orientação do aparelho por padrão.
- Se houver sequência astronômica real licenciada, avaliar uso separado; não confundir visualização artística com evidência científica.

## 5. Design e qualidade
Estudar design editorial, hierarquia, contraste, espaço negativo, Apple HIG (motion/accessibility), Don Norman, Alan Cooper, Stephen Few, Jenifer Tidwell e Refactoring UI. Usar Impeccable se disponível e Playwright para regressão; não afirmar execução de ferramentas indisponíveis.
- Desktop e mobile: 320, 390, 430, 768, 1440 px; Safari iOS real e WebKit Playwright (não equivalentes).
- Testar carregamento frio, rede lenta, JavaScript desabilitado, WebGL indisponível, reduced motion, idioma, links e créditos.
- Metas: LCP <= 2,5 s e CLS <= 0,1 em condições representativas; medir desempenho, fluidez e consumo, não presumir.
- Comparar screenshots com versão estática aprovada. Validar visualmente a animação em aparelho real; obter aprovação antes de merge.
- Sem alteração nos repositórios Nexus/Forja para implementar o portfólio.

## 6. Histórico e lições
A primeira animação por zoom/parallax foi rejeitada. A tentativa WebGL produziu relato de borrão marrom e imagem ausente no iPhone. A restauração estática no commit ce51465 foi aprovada. Imagens de projetos externas tiveram relatos de falha; correções de máscaras/lazy loading não comprovam resolução. Narrativa cósmica bilíngue registrada no commit 0b41440. Não repetir publicação experimental diretamente na branch pública.

## 7. Critério de conclusão
Imagem sempre visível, narrativa coerente, créditos corretos, movimento orgânico sem deformações perceptíveis, fallback estático comprovado, testes documentados, aprovação visual do proprietário e deploy verificado. Se o movimento não atingir qualidade, manter versão estática.
