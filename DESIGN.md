---
name: Cofre GBAINFO
description: Cofre pessoal escuro para desbloquear, achar e copiar senhas.
colors:
  bg: "#0f1419"
  rail: "#151c24"
  panel: "#1c2630"
  line: "#243140"
  text: "#e8eef5"
  muted: "#9db0c4"
  accent: "#3b82f6"
  accent-hover: "#2563eb"
  danger: "#f87171"
  ok: "#34d399"
  focus: "#93c5fd"
typography:
  body:
    fontFamily: "Segoe UI, Noto Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  title:
    fontFamily: "Segoe UI, Noto Sans, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    lineHeight: 1.45
  label:
    fontFamily: "Segoe UI, Noto Sans, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
    lineHeight: 1.45
  secret:
    fontFamily: "Consolas, Courier New, monospace"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  none: "0px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "10px 14px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "#ffffff"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "10px 14px"
    height: "44px"
  input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
    height: "44px"
---

# Design System: Cofre GBAINFO

## Overview

**Creative North Star: "O cofre de sempre"**

A interface segue o gerenciador de senhas que a pessoa já conhece: fundo escuro, categorias à esquerda, lista no centro, detalhe à direita, ação azul para copiar ou guardar. O trabalho visual é precisão e velocidade, no celular ou no computador.

A tela de entrada é um cartão único com a senha mestra. Depois de desbloquear, a tarefa é achar a senha e copiá-la. Exemplos sintéticos só entram em sketches de decisão; o cofre real começa vazio.

**Key Characteristics:**
- Casca escura em três colunas no desktop
- Busca no topo da lista
- Copiar senha como ação principal do detalhe
- Alvos de toque com pelo menos 44px

## Colors

Paleta fria e restrita: neutros azulados e um único azul de ação.

### Primary
- **Azul de ação** (#3b82f6): botões principais, como Desbloquear, Nova senha, Guardar e Copiar senha.
- **Azul de ação pressionado** (#2563eb): hover do botão principal.

### Neutral
- **Fundo da página** (#0f1419): canvas da aplicação.
- **Trilho e detalhe** (#151c24): barra de categorias, painel direito e cartão de entrada.
- **Campo** (#1c2630): inputs, item selecionado e blocos de segredo.
- **Linha** (#243140): divisórias e bordas.
- **Texto** (#e8eef5): títulos e conteúdo.
- **Texto secundário** (#9db0c4): labels, usuário e estados vazios.
- **Foco** (#93c5fd): anel de teclado.
- **Erro** (#f87171): mensagens de falha e Excluir.
- **Sucesso** (#34d399): confirmação de cópia ou gravação.

### Named Rules
**The One Accent Rule.** O azul só marca ação principal e seleção. Categorias inativas ficam no texto secundário.

## Typography

**Body / Title / Label Font:** Segoe UI, with Noto Sans fallback
**Secret Font:** Consolas, with Courier New fallback

Uma família de interface carrega títulos, botões e labels. Monoespaçada só aparece em usuário, senha, endereço e notas.

### Hierarchy
- **Title** (700, 1.6rem, 1.45): Desbloquear cofre, Criar cofre e o nome do item aberto.
- **Brand** (700, 1.15rem, 1.45): Cofre GBAINFO no trilho.
- **Body** (400, 1rem, 1.45): texto de apoio e conteúdo.
- **Label** (400, 0.92rem, 1.45): rótulos de campo.
- **Secret** (400, 1rem, 1.45, Consolas): valores copiáveis.

## Layout

No desktop a casca usa três colunas: 240px de categorias, lista flexível e 360px de detalhe. A busca e Nova senha ficam no topo da lista. Abaixo de 960px a lista ocupa a tela, as categorias viram uma faixa horizontal e o detalhe ou o formulário abrem em tela cheia com Voltar.

O ritmo de espaço é 8px, 12px, 20px e 28px. O cartão de entrada tem no máximo 420px e padding de 28px.

## Elevation & Depth

A profundidade vem de camadas tonais e bordas de 1px. Não há sombra.

**The Flat Vault Rule.** Superfícies se separam por tom e linha, nunca por sombra projetada.

## Shapes

Cantos retos. Botões, campos, cartão de entrada e blocos de segredo usam raio 0 e borda de 1px quando precisam de limite.

## Components

### Buttons
Ação principal em azul, texto branco, altura mínima 44px. Ghost com borda de linha. Perigo com borda e texto de erro. Hover do primário escurece o azul. Disabled reduz opacidade.

### Inputs
Campo com fundo de painel, borda de linha, altura mínima 44px. Labels acima, em texto secundário.

### Navigation
Categorias Todas, Sites, E-mails e Jogos. A ativa ganha fundo de painel e texto claro. No celular a faixa rola na horizontal.

### List rows
Cada senha é um botão de linha com título e usuário. A selecionada usa fundo de painel.

### Secret blocks
Valor em monoespaçada sobre fundo de painel, com Copiar ou Mostrar ao lado quando couber.

## Do's and Don'ts

### Do:
- **Do** manter a busca visível assim que o cofre abre.
- **Do** deixar Copiar senha como o botão principal do detalhe.
- **Do** usar alvos de toque com pelo menos 44px.
- **Do** recolher a lista no celular quando o detalhe ou o formulário abrir.

### Don't:
- **Don't** transformar a entrada em página pública da GBAINFO.
- **Don't** usar sombra, vidro ou gradiente como enfeite.
- **Don't** mostrar senha em texto puro na lista.
- **Don't** inventar um fluxo diferente do desbloquear, buscar, copiar e bloquear.
