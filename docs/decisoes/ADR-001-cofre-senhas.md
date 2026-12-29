# ADR-001: Cofre pessoal de senhas na VPS

## Status
Accepted

## Context
As senhas de sites, e-mails e jogos precisam ficar acessíveis de qualquer lugar. A VPS `189.24.10.250` já publica os sites da GBAINFO com Caddy. Um site estático não guarda o cofre. Guardar senha em texto puro no servidor seria inaceitável.

## Decision
- Frontend React + TypeScript + Vite, no mesmo padrão do site da GBAINFO.
- API Node com `node:sqlite`, no mesmo padrão de persistência do bot de avisos.
- Conhecimento zero: PBKDF2-SHA-256 no navegador deriva chave de autenticação e chave do cofre. AES-256-GCM cifra cada item no cliente.
- O servidor grava sal, hash scrypt do verificador e blobs cifrados. A senha mestra não é enviada.
- Um único cofre. A criação só funciona enquanto o cofre não existe.
- Publicação em `senhas.gbainfo.com.br`, pasta `/opt/cofre-senhas`, proxy Caddy para `127.0.0.1:8788`.

## Consequences
Sem a senha mestra o conteúdo não volta. Perder a senha mestra perde o cofre. O Registro.br exige um registro A novo para o subdomínio, porque a zona não aceita curinga.
