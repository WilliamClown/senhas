# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React, TypeScript e Vite no frontend, como o site da GBAINFO; API em Node com SQLite na VPS, no mesmo padrão do bot de avisos. O cofre precisa de servidor porque as senhas têm de estar disponíveis em qualquer lugar.

## Users

William, sozinho. Guarda senhas de sites, e-mails e jogos e precisa abri-las no celular ou em outro computador, fora de casa.

## Product Purpose

Guardar e recuperar senhas pessoais com uma senha mestra. O sucesso é abrir o cofre de qualquer lugar, copiar a senha certa e não deixar o texto puro no servidor.

## Positioning

Cofre pessoal de conhecimento zero: a senha mestra e o conteúdo descriptografado ficam no navegador. O servidor guarda só sal, verificador e blocos cifrados.

## Operating Context

Acesso pelo navegador, em `senhas.gbainfo.com.br`, na mesma VPS e no mesmo Caddy dos outros sites da GBAINFO. DNS público no Registro.br, sem curinga: o subdomínio precisa de registro A próprio.

## Capabilities and Constraints

- Categorias pedidas: sites, e-mails e jogos.
- Campos: título, usuário ou e-mail, senha, endereço e notas.
- Criar o cofre na primeira visita; depois só desbloquear.
- Depois de desbloquear: lista com busca e filtro por site, e-mail e jogo.
- Gerar senha, copiar, editar, excluir e bloquear.
- Idioma: português do Brasil.
- Sem cadastro público de outras pessoas.
- Sem inventar integração com gerenciadores de terceiros.
- Precisa funcionar bem no celular, parecer um cofre e deixar achar e copiar uma senha depressa.

## Brand Commitments

Nome de trabalho: Cofre GBAINFO. Visual escolhido: o padrão usual de gerenciador de senhas, executado com capricho. Como a pergunta de referências ficou sem resposta, a barra de acabamento assumida é Bitwarden e 1Password.

## Evidence on Hand

Pedido do usuário nesta conversa. Hospedagem documentada em `gbainfo-site`. Não há senhas reais para demonstração; exemplos de tela, se usados, devem ser sintéticos e identificados como tal.

## Product Principles

- A senha mestra não sai do navegador.
- O servidor não consegue ler o conteúdo do cofre.
- A tarefa é achar e copiar uma senha depressa, no celular ou no computador.
- Um cofre, um dono, acesso remoto pela VPS.
