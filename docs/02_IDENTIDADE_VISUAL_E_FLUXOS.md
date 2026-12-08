# 02. IDENTIDADE VISUAL, DESIGN SYSTEM E FLUXOS DE NAVEGAÇÃO — MYSTRA

## 1. CONCEITO DA MARCA MYSTRA

A **MYSTRA** representa o ponto de encontro universal da espiritualidade, magia, religiosidade ancestral, ocultismo, oráculos e sabedoria esotérica.
Diferente da imagem de referência (que era restrita a uma única temática), a identidade visual da **MYSTRA** é **universal, solene, mística e premium**:

- **Símbolo do Logotipo MYSTRA:** Uma **Estrela Octogonal / Rosa dos Ventos Mística entrelaçada a uma Lua Crescente e um Olho/Cristal Central em linhas douradas geométricas sagradas**, simbolizando o equilíbrio entre todas as sendas espirituais (Luz, Sombra, Ancestralidade, Elementos, Astros e Oráculos).
- **Slogan Oficial:** *"Conectando almas, templos, saberes e tradições."*

---

## 2. PALETA DE CORES OFICIAL (DARK MYSTIC LUXURY)

Baseada na estrutura escura e elegante da referência visual (`Screenshot_5.jpg`), porém enriquecida com o **Roxo Escuro Místico** e o **Dourado Imperial** exclusivos da MYSTRA:

| Token CSS / Design | Cor Hexadecimal | Uso na Interface |
| :--- | :--- | :--- |
| `--mystra-bg-abyss` | `#07050A` | Fundo principal das telas (Preto Abissal com sutil subtom violeta) |
| `--mystra-bg-obsidian` | `#110D1A` | Fundo de cartões, modais, barras de navegação e listas |
| `--mystra-bg-nebula` | `#1C142B` | Superfícies elevadas, inputs, hover states e cards destacados |
| `--mystra-purple-deep` | `#2E1065` | Gradientes místicos, cabeçalhos, badges de comunidades e lives |
| `--mystra-purple-glow` | `#7E22CE` | Brilho secundário, indicadores de foco, filtros ativos e elementos esotéricos |
| `--mystra-gold-primary` | `#D4AF37` | **Dourado Imperial MYSTRA** — Botões primários (CTA), ícones ativos, selos verificados |
| `--mystra-gold-light` | `#F5D061` | Gradientes dourados, destaques de moedas, presentes virtuais e títulos nobres |
| `--mystra-gold-muted` | `#8A6D1F` | Bordas sutis (`1px solid rgba(212, 175, 55, 0.25)`), divisores místicos |
| `--mystra-text-primary` | `#F8F5FF` | Texto principal de alta legibilidade |
| `--mystra-text-secondary` | `#A79EB8` | Subtítulos, contadores, timestamps e descrições |
| `--mystra-live-crimson` | `#E11D48` | Indicador pulsante **AO VIVO (MYSTRA LIVE)** |
| `--mystra-success` | `#10B981` | Confirmações de pagamento, saldo disponível, Pix concluído |
| `--mystra-warning` | `#F59E0B` | Saldo pendente, alertas de moderação |

---

## 3. TIPOGRAFIA E COMPONENTES

- **Títulos e Logotipo (`--font-display`):** *Cinzel* ou *Cormorant Garamond* (transmite nobreza, tradição, grimório e mistério com alta legibilidade moderna).
- **Interface, Feed, Chat e Números Financeiros (`--font-sans`):** *Inter* ou *Plus Jakarta Sans* (leitura perfeita em telas pequenas e tabelas financeiras).
- **Barra de Navegação Inferior (Mobile / App) & Lateral (Desktop Web):**
  1. 🏠 **Início** (Feed Vertical "Para Você" | "Seguindo" | "Explorar Tradições")
  2. 🏛️ **Comunidades & Templos** (Comunidades temáticas + Diretório de Terreiros, Templos, Covens e Ordens)
  3. ➕ **Publicar / Criar** (Botão central dourado em destaque: Publicar Vídeo, Foto, Iniciar **MYSTRA LIVE**, Criar Evento ou Produto)
  4. 🔴 **MYSTRA LIVE & Eventos** (Transmissões ao vivo em andamento + Agenda de Giras, Rituais, Cursos e Palestras)
  5. 🛍️ **Marketplace & Oráculos** (Loja de Livros, Baralhos, Búzios, Artigos Esotéricos, Cursos e Agendamento de Consultas)
  6. 👤 **Perfil & Carteira** (Perfil Público/Criador, Minha Carteira/Ganhos, Moedas, Mensagens e Menu Lateral)

---

## 4. CATÁLOGO OFICIAL DE PRESENTES VIRTUAIS (MYSTRA GIFTS)

Conforme solicitado no Prompt Mestre (incluindo os itens clássicos e as adições específicas como **Tridente de Exu**, **Bode**, símbolos de múltiplas tradições), a loja de presentes virtuais conta com **16 presentes oficiais iniciais** (expansíveis pelo Painel Admin):

| Código | Nome do Presente | Símbolo / Ícone | Custo (Mystra Coins) | Equivalente Base (R$) | Tradição / Simbolismo |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `rosa_mistica` | **Rosa Mística** | 🌹 | 5 Moedas | R$ 0,50 | Carinho, Pombagira, Amor, Devoção |
| `vela_sagrada` | **Chama Sagrada** | 🕯️ | 10 Moedas | R$ 1,00 | Iluminação, Firmeza, Oração |
| `estrela_guia` | **Estrela Guia** | ⭐ | 20 Moedas | R$ 2,00 | Orientação Astral, Pentagrama, Luz |
| `lua_mistica` | **Lua Tripla** | 🌙 | 35 Moedas | R$ 3,50 | Wicca, Bruxaria, Mistérios Lunares |
| `cristal_energia` | **Cristal Energético** | 💎 | 50 Moedas | R$ 5,00 | Esoterismo, Cura Vibracional, Xamanismo |
| `buzios_sagrados` | **Búzios do Destino** | 🐚 | 75 Moedas | R$ 7,50 | Candomblé, Umbanda, Ifá, Oráculos |
| `caldeirao_bruxa` | **Caldeirão de Hécate** | 🧪 | 100 Moedas | R$ 10,00 | Bruxaria, Alquimia, Magia Natural |
| `tridente_exu` | **Tridente de Exu** | 🔱 | 150 Moedas | R$ 15,00 | Quimbanda, Kimbanda, Umbanda, Guardiões |
| `machado_xango` | **Machado de Xangô & Espelho de Oxum** | 🪓 | 200 Moedas | R$ 20,00 | Justiça, Prosperidade, Orixás |
| `pentagrama_ouro` | **Pentagrama Imperial** | ✡️ | 250 Moedas | R$ 25,00 | Ocultismo, Alta Magia, Hermetismo |
| `bode_sabatico` | **Bode Sabático (Baphomet)** | 🐐 | 350 Moedas | R$ 35,00 | Ocultismo, Luciferianismo, Satanismo, Sabedoria |
| `coroa_imperial` | **Coroa Real de Luz** | 👑 | 500 Moedas | R$ 50,00 | Soberania, Mestres, Realeza Espiritual |
| `portal_mistico` | **Portal Astral Místico** | 🌀 | 1.000 Moedas | R$ 100,00 | Viagem Astral, Abertura de Caminhos |
| `dragao_ancestral` | **Dragão Guardião Ancestral** | 🐉 | 2.500 Moedas | R$ 250,00 | Poder Primordial, Magia Draconiana (Animação Fullscreen) |

*(O Painel Administrativo permite criar novos presentes, alterar preços em moedas e ajustar a comissão da MYSTRA sobre presentes a qualquer momento).*

---

## 5. MAPEAMENTO DAS 16 TELAS PRINCIPAIS (INSPIRADAS NA REFERÊNCIA VISUAL)

Seguindo fielmente a riqueza estrutural de `Screenshot_5.jpg` e expandindo para todos os requisitos da MYSTRA:

1. **Tela de Splash / Boas-Vindas MYSTRA:** Logo dourado sobre fundo preto/roxo místico com velas e partículas douradas suaves, listando a pluralidade espiritual e botão *"Começar"* / *"Já tem uma conta? Entrar"*.
2. **Tela de Login, Cadastro e Recuperação de Senha:** Autenticação por e-mail/usuário + senha, opções OAuth, aceite explícito dos Termos de Uso e Política de Privacidade e seleção inicial de tradições de interesse.
3. **Tela Inicial / Feed Vertical (Estilo TikTok):** Vídeo em tela cheia com abas *"Para Você"*, *"Seguindo"* e *"MYSTRA LIVE"*, botões laterais de Curtir, Comentar, Enviar Presente (🎁), Compartilhar e Favoritar, além de badge de conteúdo exclusivo ou patrocinado.
4. **Perfil de Usuário / Criador de Conteúdo:** Foto com aro dourado, selo de verificação, tradição espiritual declarada, contadores (Seguindo, Seguidores, Curtidas), botões (*Seguir*, *Mensagem*, *Assinar Clube*, *Agendar Consulta*), abas de *Vídeos*, *Conteúdos Exclusivos*, *Loja/Produtos*, *Lives* e *Eventos*.
5. **Página de Templo, Terreiro, Coven ou Ordem:** Capa panorâmica, localização com mapa, história da casa, sacerdote/responsável, calendário de giras/rituais abertos, botão de seguir/apoiar e publicações oficiais.
6. **Diretório de Comunidades:** Busca e categorias com grupos de todas as vertentes (Umbanda, Quimbanda, Candomblé, Luciferianismo, Satanismo, Bruxaria & Wicca, Ocultismo & Hermetismo, Cartomancia & Tarot, Ervas & Banhos, Pontos & Cânticos).
7. **MYSTRA LIVE (Transmissão Ao Vivo):** Vídeo ao vivo com indicador vermelho `AO VIVO`, contador de audiência simultânea, convidados em tela dividida (multi-host), chat em tempo real, moderadores, barra rápida de envio de **Presentes Virtuais Animados** (Rosa, Tridente de Exu, Bode, Dragão, etc.) e ranking dos maiores apoiadores da live.
8. **Eventos, Giras, Rituais e Workshops:** Filtro por *Todos*, *Rituais/Giras*, *Palestras*, *Cursos* e *Online/Presencial*, com compra de ingressos digitais integrada.
9. **Mensagens Privadas:** Lista de conversas com busca, status online, troca de mensagens em tempo real e opções de segurança (Bloquear / Denunciar).
10. **Estúdio de Publicação (Vídeo, Foto, Conteúdo Pago, Evento, Produto):** Upload com legenda, hashtags místicas, seleção de visibilidade (*Público*, *Apenas Assinantes*, *Conteúdo Pago Avulso*), vinculação a comunidade e localização.
11. **Clubes de Assinatura e Apoio ao Criador:** Planos configuráveis pelo criador para seus seguidores, além de pacotes de Moedas MYSTRA.
12. **Marketplace & Agendamento de Consultas:** Catálogo completo de Livros, Baralhos de Tarot/Lenormand, Búzios, Velas, Cristais, Cursos gravados e Agenda de Consultas Espirituais/Oraculares.
13. **Carteira do Criador / Vendedor & Painel de Desempenho:** Exibição clara de **Saldo Disponível**, **Saldo Pendente**, **Total Faturado**, **Extrato detalhado (Valor Bruto, Comissão MYSTRA, Valor Líquido)** e botão de **Solicitar Saque via Pix**.
14. **Menu Lateral, Busca Global e Central de Notificações:** Busca por pessoas, templos, vídeos, hashtags e produtos; notificações filtradas por interações, lives, vendas e Pix/repasses.
15. **Painel Administrativo Master (Proprietário & Equipe):** Dashboard de métricas globais, **Configurador Dinâmico de Comissões (por modalidade, sem fixar 16%)**, aprovação de KYC/monetização, gestão de saques, conciliação financeira, moderação de denúncias, gestão de anúncios (Mystra Ads) e Logs de Auditoria.
16. **Central Jurídica e de Transparência:** Acesso público e integrado aos 14 documentos legais e regras da plataforma.
