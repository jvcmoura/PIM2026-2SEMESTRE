# Ultra Fit Academia - PIM III / IV

Sistema de gestão para academia. Uma única API em .NET conversa com um banco SQL Server e atende dois clientes:

- **Painel web administrativo** (professor): alunos, planos, matrículas, pagamentos, inadimplentes e check-ins.
- **App mobile** (aluno): perfil, matrículas, pagamentos e check-in.

## Estrutura do projeto

```
PIM 3-4/
├── backend/UltraFit.Api/   → API REST em .NET 10 + EF Core + JWT
├── database/               → Script SQL Server (tabelas, trigger, procedures, dados de teste)
├── web/                    → Painel administrativo integrado à API (um único index.html)
├── mobile/                 → App do aluno em React Native (Expo)
├── frontend/               → Site institucional da versão anterior (PIM II; cadastro e login via API)
├── docs/diagramas/         → MER, modelo lógico e modelo físico
├── docker-compose.yml      → Sobe banco + API em containers
└── .github/workflows/ci.yml → CI: compila API, imagem Docker e app mobile
```

## Tecnologias

| Parte    | Tecnologia |
|----------|------------|
| API      | .NET 10, ASP.NET Core, Entity Framework Core, JWT, BCrypt, Swagger |
| Banco    | SQL Server 2022 (trigger e stored procedures) |
| Web      | HTML, CSS e JavaScript puro |
| Mobile   | React Native com Expo |
| DevOps   | Docker, Docker Compose, GitHub Actions |

---

## Pré-requisitos

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- SQL Server (local, Express, ou via Docker) e SSMS ou Azure Data Studio para rodar o script
- [Node.js 20+](https://nodejs.org) (para o app mobile)
- App **Expo Go** no celular (Play Store / App Store)
- Opcional: Docker Desktop

---

## 1. Banco de dados

1. Abra o SQL Server no SSMS (ou Azure Data Studio).
2. Rode o script **`database/UltraFit_Schema_corrigido.sql`**.
   - Ele cria o banco `UltraFitDB`, as 7 tabelas, a trigger `trg_MarcarInadimplencia`, as procedures `sp_RegistrarPagamento` e `sp_CalcularInadimplencia` e os dados de teste.
   - Pode ser rodado várias vezes sem erro (só cria o que ainda não existe).
   - O `UltraFit_Schema.sql` é a versão antiga, que falha se o banco já existir.

Pela linha de comando, se preferir:

```powershell
sqlcmd -S localhost -E -C -i database/UltraFit_Schema_corrigido.sql
```

---

## 2. Backend (API)

### Configuração (só na primeira vez)

Copie o arquivo de exemplo e ajuste:

```powershell
Copy-Item backend/UltraFit.Api/appsettings.example.json backend/UltraFit.Api/appsettings.json
```

No `appsettings.json`:

- `ConnectionStrings:DefaultConnection`: aponte para o seu SQL Server. O exemplo usa autenticação do Windows em `localhost,1433`. Para SQL Express, use `Server=localhost\\SQLEXPRESS;...`.
- `Jwt:Key`: troque por uma chave qualquer com **32 caracteres ou mais**.

> O `appsettings.json` está no `.gitignore` porque guarda a chave e a conexão.

### Rodar

```powershell
cd backend/UltraFit.Api
dotnet run --launch-profile http
```

- API: **http://localhost:5260**
- Swagger: **http://localhost:5260/swagger**

O perfil `http` escuta em `0.0.0.0:5260`, ou seja, aceita conexões de outros aparelhos da rede (necessário para o celular).

### Testar no Swagger

1. `POST /api/auth/login` com e-mail e senha.
2. Copie o `token` da resposta.
3. Clique em **Authorize** no topo e cole o token.
4. Agora as rotas protegidas funcionam.

---

## 3. Usuários para login

Os alunos e professores do script vêm com a senha `HASH_AQUI` (não é um hash real), então **não conseguem fazer login**. Crie os usuários assim:

### Aluno (para o app mobile)

No Swagger, `POST /api/alunos` (não precisa de token):

```json
{
  "nome": "Aluno Demo",
  "email": "aluno@ultrafit.com",
  "senha": "123456",
  "telefone": "11999999999"
}
```

Para o aluno conseguir fazer check-in ele precisa de uma matrícula vigente (crie pelo painel web, logado como professor).

### Professor (para o painel web)

Não existe cadastro público de professor. O jeito mais simples é reaproveitar o hash BCrypt de um aluno criado pela API. No SQL Server:

```sql
USE UltraFitDB;

-- 1) Crie antes, pelo POST /api/alunos, um aluno com e-mail temp@ultrafit.com e a senha desejada
-- 2) Copie o hash para o professor
UPDATE Professores
SET SenhaHash = (SELECT SenhaHash FROM Alunos WHERE Email = 'temp@ultrafit.com')
WHERE Email = 'carlos.mendes@ultrafit.com';

-- 3) Apague o aluno temporário
DELETE FROM Alunos WHERE Email = 'temp@ultrafit.com';
```

Pronto: o professor `carlos.mendes@ultrafit.com` entra com a mesma senha que você usou no aluno temporário.

---

## 4. Painel web (professor)

O painel está todo em `web/index.html`.

**Opção 1:** abra o arquivo direto no navegador (duplo clique).

**Opção 2:** sirva a pasta:

```powershell
npx http-server web -p 5500
```

Acesse http://localhost:5500.

Na tela de login, o campo **Endereço da API** já vem com `http://localhost:5260`. Entre com um **professor** (veja a seção 3). O endereço fica salvo no navegador.

---

## 5. App mobile (aluno) no celular

### Passo a passo

1. **Celular e computador na mesma rede Wi-Fi.**
2. Descubra o IP do computador:

   ```powershell
   ipconfig
   ```

   Procure **Endereço IPv4** do adaptador Wi-Fi (ex.: `192.168.15.8`).

3. Coloque esse IP em `mobile/src/config.js`:

   ```js
   export const API_URL = 'http://192.168.15.8:5260';
   ```

4. Libere a porta 5260 no Firewall do Windows (uma vez, no PowerShell **como administrador**):

   ```powershell
   New-NetFirewallRule -DisplayName "UltraFit API 5260" -Direction Inbound -Protocol TCP -LocalPort 5260 -Action Allow
   ```

5. Suba a API com o perfil `http` (seção 2).
6. Teste no navegador **do celular**: `http://SEU_IP:5260/swagger`. Se abrir, o app vai conseguir conectar.
7. Instale e rode o app:

   ```powershell
   cd mobile
   npm install
   npx expo start
   ```

8. Abra o **Expo Go** no celular e leia o QR Code que aparece no terminal (no iPhone, leia com a câmera).
9. Entre com um **aluno** (seção 3).

### Mostrar na apresentação

- **No celular:** siga os passos acima. Para espelhar a tela no projetor, use o `scrcpy` (Android, via USB) ou o espelhamento do próprio celular.
- **No computador:** com o `npx expo start` rodando, aperte `w` para abrir o app no navegador, ou `a` para abrir num emulador Android (precisa do Android Studio).

### Problemas comuns

| Problema | Solução |
|----------|---------|
| "Não foi possível conectar" no app | Confira o IP em `config.js`, a mesma rede Wi-Fi, o firewall e se a API está rodando com `--launch-profile http`. |
| Expo Go não abre o QR Code | Rode `npx expo start --tunnel` (o túnel serve só para o app carregar; a API continua precisando do IP da rede). |
| Rede da faculdade bloqueia aparelhos entre si | Use o roteador do celular: ligue o hotspot no celular, conecte o notebook nele e use o novo IP do notebook no `config.js`. |
| Expo Go pede outra versão do SDK | Atualize o Expo Go na loja. |

---

## 6. Rodando tudo com Docker (opcional)

```powershell
Copy-Item .env.example .env
```

Ajuste `DB_PASSWORD` (senha forte, exigida pelo SQL Server) e `JWT_KEY` no `.env`, e suba:

```powershell
docker compose up --build
```

- Banco: `localhost,1433` (usuário `sa`, senha do `.env`)
- API: **http://localhost:5260**

Depois de subir, rode o script do banco no container:

```powershell
sqlcmd -S localhost,1433 -U sa -P "SUA_SENHA" -C -i database/UltraFit_Schema_corrigido.sql
```

> No Docker a API roda em modo Production, então o Swagger não aparece. Para demonstrar pelo Swagger, rode a API com `dotnet run`.

---

## 7. Principais endpoints

| Rota | Acesso | Descrição |
|------|--------|-----------|
| `POST /api/auth/login` | Público | Login de aluno ou professor, devolve o token JWT |
| `POST /api/alunos` | Público | Cadastro de aluno. Com `planoId`, cria também a matrícula e a 1ª mensalidade (Pendente, vence em 7 dias) |
| `/api/alunos` | Professor | Listar, editar e remover alunos |
| `GET /api/planos` | Público | Lista os planos (usada na tela de cadastro do site) |
| `/api/planos` | Professor | Criar, editar e remover planos |
| `/api/professores` | Professor | CRUD de professores |
| `/api/matriculas` | Professor | Matrículas |
| `/api/pagamentos` | Professor | Pagamentos |
| `PATCH /api/pagamentos/{id}/pagar` | Professor | Dá baixa (procedure `sp_RegistrarPagamento`) |
| `GET /api/pagamentos/inadimplentes` | Professor | Relatório (procedure `sp_CalcularInadimplencia`) |
| `GET /api/checkins` | Professor | Todos os check-ins |
| `GET /api/me`, `/api/me/matriculas`, `/api/me/pagamentos` | Aluno | Dados do próprio aluno |
| `POST /api/me/checkins` | Aluno | Faz o check-in do dia |

---

## 8. Site da versão anterior (PIM II)

A pasta `frontend/` é o site institucional e os painéis da versão anterior. O **cadastro e o login usam a API** (`POST /api/alunos` e `POST /api/auth/login`), então os alunos criados no site vão para o banco. O plano escolhido no cadastro (Básico, Premium ou Ultra, buscados em `GET /api/planos`) já gera a matrícula e a primeira mensalidade **Pendente**, que aparecem no app mobile. O endereço da API fica em `frontend/js/config.js` (`http://localhost:5260`). Os painéis internos ainda usam dados locais do navegador.

Com a API ligada:

```powershell
npx http-server frontend -p 3000
```

Acesse http://localhost:3000.

- **Aluno / professor:** entre com os usuários do banco (seção 3) ou crie um aluno pela tela de cadastro.
- **Administrador:** acesso local, sem banco (a API não tem perfil de admin): `admin@ultrafit.com` / `admin123`.

---

## Diagramas

- `docs/diagramas/mer.png`: modelo entidade-relacionamento
- `docs/diagramas/logico.png`: modelo lógico
- `docs/diagramas/fisico.png`: modelo físico
- `database/*.png`: arquitetura, camadas, Docker, CI/CD e integração
