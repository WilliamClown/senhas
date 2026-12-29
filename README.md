# Cofre GBAINFO

Cofre pessoal para senhas de sites, e-mails e jogos. A senha mestra fica no navegador. O servidor guarda só dados cifrados.

## Como rodar

```powershell
cd C:\Users\William\Projetos\cofre-senhas
npm install
npm test
npm run dev
```

O Vite sobe em `http://localhost:5173` e encaminha `/api` para a API em `http://127.0.0.1:8788`.

Na primeira visita, crie a senha mestra. Nas seguintes, desbloqueie o cofre.

Em produção, a criação do cofre pede o código em `data/cofre.env` (`COFRE_SETUP_TOKEN`). Sem esse código, outra pessoa não consegue criar o cofre no seu lugar.

## Produção

```powershell
npm run build
$env:COFRE_DB="data/cofre.sqlite"
$env:COFRE_STATIC="dist"
$env:COFRE_COOKIE_SECURE="1"
$env:HOST="127.0.0.1"
$env:PORT="8788"
npm start
```

Na VPS, o Caddy publica `senhas.gbainfo.com.br` e encaminha para essa porta. O DNS do Registro.br precisa de um registro A `senhas` apontando para `189.24.10.250`.

Decisão: [docs/decisoes/ADR-001-cofre-senhas.md](docs/decisoes/ADR-001-cofre-senhas.md).
