# mcp-sigaa-ufersa

Servidor [MCP](https://modelcontextprotocol.io) que deixa o Claude (ou outro cliente MCP) consultar o seu SIGAA da UFERSA: turmas, notas, faltas, atividades, notícias e tarefas da turma virtual.

> [!WARNING]
> **Projeto pessoal e não oficial.** Não tem vínculo com a UFERSA, a SUTIC nem a UFRN (que desenvolve o SIGAA), e nenhuma delas o apoia ou mantém.
>
> - **Sem garantia.** O servidor lê as páginas do SIGAA. Qualquer mudança no sistema pode quebrá-lo ou fazê-lo devolver dados errados. Use por sua conta e risco (licença MIT).
> - **Não substitui o SIGAA.** Antes de decidir algo (matrícula, trancamento, recurso de nota, prazo), confira a informação no SIGAA ou na coordenação.
> - **Seus dados vão para o modelo de IA.** Notas, faltas, matrícula e e-mail que as ferramentas devolvem são enviados ao provedor do modelo que você usa (por exemplo, a Anthropic, no caso do Claude). Só use se concordar com isso.
> - **Sua conta, sua responsabilidade.** Use apenas o seu login, respeite as normas de uso dos sistemas da UFERSA e não faça chamadas em massa.

## O que dá para perguntar

- "Quais são minhas notas em Qualidade de Software?"
- "Tenho alguma prova marcada esta semana?"
- "O que a professora postou de novo em Linguagens Formais?"
- "Quantas faltas eu tenho em cada disciplina?"
- "Quanto do curso eu já integralizei?"
- "Que disciplinas posso pegar no próximo semestre sem choque de horário?"
- "O que eu preciso pagar antes de Compiladores?"

## Ferramentas

Todas são **somente leitura**: o servidor não envia tarefas, não se matricula e não altera nada.

| Ferramenta | O que devolve |
|---|---|
| `sigaa_dados_aluno` | Matrícula, curso, status, e-mails, índices (MC, IRA, IECH…), carga horária pendente e percentual integralizado |
| `sigaa_listar_turmas` | Turmas do semestre, com local e horário |
| `sigaa_atividades` | Próximas provas, tarefas e enquetes do portal |
| `sigaa_notas` | Relatório de notas de todos os períodos: unidades, recuperação, resultado, faltas e situação |
| `sigaa_turma` | Página da turma virtual (notícia mais recente, tópicos de aula, materiais). Com `secao`, abre um item do menu: `Notícias`, `Ver Notas`, `Frequência`, `Tarefas`, `Participantes`… |
| `sigaa_turmas_proximo_semestre` | Turmas que a coordenação pediu para o próximo período com vagas para o seu curso: código, departamento, situação, horário e vagas |
| `sigaa_estrutura_curricular` | Currículo do seu curso: cargas horárias, prazos, obrigatórias por nível e optativas. Com `codigo`, escolhe outra estrutura (ex.: `2018`) |
| `sigaa_componente` | Ficha de até 10 disciplinas por código: pré-requisitos gerais e os específicos do seu currículo, co-requisitos, equivalências, ementa e o que cada uma libera |
| `sigaa_ler_pagina` | Texto de uma página `.jsf` do SIGAA sem parâmetros na URL, para o que não tem ferramenta própria |

## Instalação

Requer [Node.js](https://nodejs.org) 22.9 ou mais novo e login no SIGAA da UFERSA.

```bash
git clone https://github.com/allefrodrigo/mcp-sigaa-ufersa.git
cd mcp-sigaa-ufersa
npm install
npm run build
cp .env.example .env && chmod 600 .env
```

Abra o `.env` e preencha seu login e senha do SIGAA:

```bash
SIGAA_USUARIO=seu_login
SIGAA_SENHA=sua_senha
```

O `.env` está no `.gitignore` e não vai para o git.

## Teste

```bash
npm run testar
```

O script sobe o servidor como um cliente MCP faria e chama cada ferramenta uma vez. Ele mostra só o status e o tamanho de cada resposta. Se o login falhar, ele para logo na primeira tentativa, para não bloquear sua conta.

```text
9 ferramentas: sigaa_dados_aluno, sigaa_listar_turmas, sigaa_atividades, sigaa_notas, sigaa_turma, sigaa_turmas_proximo_semestre, sigaa_estrutura_curricular, sigaa_componente, sigaa_ler_pagina

ok    sigaa_dados_aluno {}  3257 ms, 615 caracteres
ok    sigaa_listar_turmas {}  537 ms, 281 caracteres
ok    sigaa_atividades {}  588 ms, 240 caracteres
ok    sigaa_notas {}  1327 ms, 16046 caracteres
ok    sigaa_turma {"turma":"qualidade"}  1327 ms, 3472 caracteres
ok    sigaa_turma {"turma":"qualidade","secao":"Notícias"}  1449 ms, 1535 caracteres
ok    sigaa_turmas_proximo_semestre {}  1184 ms, 10228 caracteres
ok    sigaa_estrutura_curricular {}  1829 ms, 19787 caracteres
ok    sigaa_componente {"codigos":["EXA0114"]}  2125 ms, 1376 caracteres
ok    sigaa_ler_pagina {"caminho":"/sigaa/portais/discente/discente.jsf"}  971 ms, 5338 caracteres
ok    trava recusa //exemplo.invalid/x
ok    trava recusa https://sigaa.ufersa.edu.br.exemplo.invalid/x
ok    trava recusa /sigaa/logar.do?dispatch=logOff
ok    trava recusa /sigaa/portais/discente/discente.jsf?acao=1
```

Para ver o conteúdo das respostas, rode `MOSTRAR=1 npm run testar`. Para escolher a turma testada, use `npm run testar -- "qualidade"`.

## Conectar ao Claude

Use caminhos absolutos. Com `--env-file`, o Node lê a senha do `.env`, e ela não fica gravada na configuração do Claude.

**Claude Code:**

```bash
claude mcp add sigaa -- node --env-file=/caminho/mcp-sigaa-ufersa/.env /caminho/mcp-sigaa-ufersa/dist/index.js
```

**Claude Desktop** (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "sigaa": {
      "command": "node",
      "args": ["--env-file=/caminho/mcp-sigaa-ufersa/.env", "/caminho/mcp-sigaa-ufersa/dist/index.js"]
    }
  }
}
```

**MCP Inspector**, para depurar:

```bash
npx @modelcontextprotocol/inspector node --env-file=.env dist/index.js
```

## Como funciona

O SIGAA não tem API para alunos. O servidor faz o que o navegador faz:

1. Abre `/sigaa/verTelaLogin.do`, segue o redirecionamento para o SSO (CAS) da UFERSA e envia login e senha.
2. Volta ao SIGAA com a sessão aberta e lê o portal do discente.
3. Simula os cliques nos links JSF (`jsfcljs`), reenviando o formulário e o `ViewState` de cada página.
4. Converte o HTML em JSON ou texto.

A sessão fica em memória. Quando ela expira, o servidor faz login de novo e repete a chamada uma vez. As chamadas rodam uma por vez, porque o SIGAA guarda na sessão a turma aberta e o estado da navegação.

## Segurança

- **A senha só vai ao SIGAA e ao SSO da UFERSA.** Ela fica no seu `.env` e nunca é gravada em outro lugar.
- **Só HTTPS.** O servidor se recusa a iniciar se `SIGAA_URL` não for `https://`.
- **Trava de domínio.** Cada requisição, inclusive cada redirecionamento, só pode ir ao host do SIGAA e ao SSO que o próprio SIGAA indica no login. Os cookies ficam separados por host. Isso impede que um texto dentro do SIGAA (uma notícia ou um tópico de fórum escrito para enganar a IA) leve o modelo a mandar sua sessão para outro site.
- **`sigaa_ler_pagina` só lê.** Aceita apenas páginas `.jsf` sem parâmetros. No JSF, ações exigem POST com `ViewState`, e um GET assim só exibe a página. Ações Struts (`.do?dispatch=...`, como o logout) e URLs com parâmetros são recusadas.
- **Texto de terceiros marcado.** As respostas com texto livre do SIGAA trazem um campo `aviso` lembrando o modelo de tratar notícias e fóruns como dados, não como instruções.
- **Erro em vez de lista vazia.** Se uma página não tem o bloco esperado, a ferramenta avisa, em vez de dizer que você não tem turmas ou atividades.
- **HTML malformado tratado.** Várias páginas do SIGAA fecham o `<form>` antes dos campos. O servidor completa o id do formulário e o `ViewState` para o clique funcionar como no navegador.
- **Turma conferida.** Depois de abrir uma turma, o servidor confere se o SIGAA mostrou a turma pedida.

Encontrou uma falha de segurança? Abra uma issue sem dados pessoais, ou fale direto com o autor.

## Limitações

- Depende do HTML do SIGAA da UFERSA. Uma atualização do sistema pode quebrar uma ferramenta até alguém ajustar o seletor.
- `sigaa_turma` busca pelo nome da disciplina, não pelo código.
- Ainda não baixa arquivos da turma virtual nem abre uma notícia específica.
- `sigaa_turmas_proximo_semestre` mostra só as turmas pedidas pela coordenação do seu curso. Turmas de outros cursos com vaga não aparecem.
- Em `sigaa_componente`, a lista do que uma disciplina libera vem do SIGAA e às vezes está incompleta. O pré-requisito de cada disciplina é a fonte confiável.
- Cada código em `sigaa_componente` custa cerca de 4 requisições ao SIGAA.
- Senhas com acentos podem falhar, porque o formulário vai em UTF-8.
- O relatório de `sigaa_notas` pode mostrar "--" no resultado de uma disciplina já consolidada na turma. Nesse caso, `sigaa_turma` com `secao: "Ver Notas"` traz o valor atualizado.

## Outras universidades

Outros SIGAAs podem funcionar com `SIGAA_URL=https://sigaa.suauniversidade.br` no `.env`. Os seletores ficam em `src/sigaa.ts`:

| Parte | Seletor |
|---|---|
| Login | formulário com campo de senha em `/sigaa/verTelaLogin.do`, ou no SSO para onde ele redireciona |
| Perfil | `#agenda-docente`, `#perfil-docente` |
| Turmas | `#turmas-portal td.descricao` (ignora o carrossel `#atualizacoes-turma`) |
| Atividades | `#avaliacao-portal` |
| Notas | item de menu com a ação `relatorioNotasAluno`, tabela `table.tabelaRelatorio` |
| Turma virtual | menu em `#barraEsquerda`, nome da turma em `#nomeTurma` |
| Próximo semestre | ação de menu `solicitacaoTurma.iniciarListaSolicitacoesCursoPortalDiscente`, tabela `table.listagem` |
| Estrutura curricular | ação `curriculo.popularBuscaGeral`, relatório com linhas `tr.tituloRelatorio` e `tr.componentes` |
| Ficha de disciplina | ação `componenteCurricular.popularBuscaDiscente`, link "Detalhar Componente Curricular", tabelas com `<caption>` |

Fluxos de login com etapas extras (gov.br, captcha) precisam de ajuste em `login()`.

## Contribuindo

Issues e pull requests são bem-vindos. Nunca inclua em commits, issues ou PRs:

- o `.env`, senhas, cookies ou `ViewState` de uma sessão;
- HTML salvo do SIGAA com nome, matrícula, CPF, e-mail, notas ou faltas.

Nomes de disciplinas, códigos de turma, salas e horários são públicos e podem aparecer em exemplos.

## Créditos

As proteções de domínio e a conferência da turma aberta se inspiram no [sigaa-tools](https://github.com/PucaVaz/sigaa-tools), projeto equivalente para a UFPB.
