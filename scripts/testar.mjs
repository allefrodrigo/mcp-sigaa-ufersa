#!/usr/bin/env node
// Teste de fumaça: sobe o servidor por stdio, como um cliente MCP faria, e chama cada ferramenta uma vez.
// Uso: npm run testar               (lê o .env)
//      npm run testar -- "qualidade" (escolhe a turma usada nos testes de sigaa_turma)
// Imprime só o status e o tamanho de cada resposta, para não espalhar seus dados no terminal.
// Para ver o conteúdo, rode com MOSTRAR=1.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const servidor = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const mostrar = process.env.MOSTRAR === "1";

const env = {};
for (const k of ["PATH", "HOME", "SIGAA_URL", "SIGAA_USUARIO", "SIGAA_SENHA"]) if (process.env[k]) env[k] = process.env[k];

const client = new Client({ name: "testar", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [servidor], env, stderr: "inherit" }));

const { tools } = await client.listTools();
console.log(`${tools.length} ferramentas: ${tools.map((t) => t.name).join(", ")}\n`);

async function chamar(name, args = {}) {
  const t0 = Date.now();
  const res = await client.callTool({ name, arguments: args });
  const texto = res.content.map((c) => c.text).join("\n");
  const ms = Date.now() - t0;
  console.log(`${res.isError ? "ERRO" : "ok  "}  ${name} ${JSON.stringify(args)}  ${ms} ms, ${texto.length} caracteres`);
  if (res.isError || mostrar) console.log(texto.replace(/^/gm, "      ") + "\n");
  return res;
}

const login = await chamar("sigaa_dados_aluno");
if (login.isError) {
  console.log("Parando aqui para não repetir tentativas de login.");
  await client.close();
  process.exit(1);
}
const lista = await chamar("sigaa_listar_turmas");
await chamar("sigaa_atividades");
await chamar("sigaa_notas");

const turmas = lista.isError ? [] : JSON.parse(lista.content[0].text);
const turma = process.argv[2] ?? turmas[0]?.nome;
if (turma) {
  await chamar("sigaa_turma", { turma });
  await chamar("sigaa_turma", { turma, secao: "Notícias" });
}
await chamar("sigaa_turmas_proximo_semestre");
const estrutura = await chamar("sigaa_estrutura_curricular");
const primeira = estrutura.isError ? null : JSON.parse(estrutura.content[0].text).obrigatorias_por_nivel?.[0]?.componentes?.[0]?.codigo;
if (primeira) await chamar("sigaa_componente", { codigos: [primeira] });
await chamar("sigaa_ler_pagina", { caminho: "/sigaa/portais/discente/discente.jsf" });

// As travas precisam recusar estes endereços sem fazer requisição: outro domínio, ação Struts e URL com parâmetros.
for (const caminho of [
  "//exemplo.invalid/x",
  "https://sigaa.ufersa.edu.br.exemplo.invalid/x",
  "/sigaa/logar.do?dispatch=logOff",
  "/sigaa/portais/discente/discente.jsf?acao=1",
]) {
  const res = await client.callTool({ name: "sigaa_ler_pagina", arguments: { caminho } });
  console.log(`${res.isError ? "ok  " : "FALHA"}  trava recusa ${caminho}`);
}
await client.close();
