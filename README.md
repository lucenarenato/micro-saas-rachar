# Rachar Conta 🧾

App mobile de rateio de contas — Micro SaaS com React Native + Expo + Supabase.

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React Native + Expo 50 |
| Roteamento | Expo Router (file-based) |
| Estado global | Zustand |
| Formulários | React Hook Form + Zod |
| UI | React Native Paper |
| Backend | Supabase (Auth + PostgreSQL + Realtime) |

## Funcionalidades

- ✅ Autenticação (e-mail/senha + recuperação de senha)
- ✅ Criar grupos e entrar por código de convite
- ✅ Adicionar membros externos (sem conta)
- ✅ CRUD de despesas com categorias
- ✅ Divisão **igualitária** ou **personalizada** por membro
- ✅ Cálculo de saldos em tempo real
- ✅ **Algoritmo de simplificação de dívidas** (Minimum Cash Flow)
- ✅ Marcar acertos/pagamentos
- ✅ Perfil do usuário com planos (Free / Pro / Business)

## Estrutura de pastas

```
rachar-conta/
├── app/                        # Rotas (Expo Router)
│   ├── _layout.tsx             # Root layout + auth guard
│   ├── (auth)/                 # Telas sem login
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/                 # Navegação por abas (logado)
│   │   ├── index.tsx           # Lista de grupos
│   │   └── profile.tsx         # Perfil
│   ├── groups/
│   │   ├── create.tsx
│   │   ├── join.tsx
│   │   └── [id]/
│   │       ├── index.tsx       # Detalhe do grupo
│   │       ├── summary.tsx     # Resumo / saldo
│   │       └── members.tsx     # Membros
│   └── expenses/
│       ├── create.tsx
│       └── [id].tsx
├── src/
│   ├── lib/
│   │   └── supabase.ts         # Cliente Supabase
│   ├── store/
│   │   ├── authStore.ts        # Zustand: auth
│   │   ├── groupsStore.ts      # Zustand: grupos
│   │   └── expensesStore.ts    # Zustand: despesas
│   ├── screens/                # Componentes de tela
│   ├── types/index.ts          # Tipos TypeScript
│   ├── utils/calculations.ts   # Algoritmo de rateio
│   └── theme/colors.ts         # Paleta de cores
└── supabase/
    └── schema.sql              # Schema completo do banco
```

## Como rodar

### 1. Clonar e instalar dependências

```bash
git clone <repo>
cd rachar-conta
npm install
```

### 2. Configurar Supabase

1. Crie um projeto em [supabase.com](https://supabase.com)
2. No SQL Editor, execute `supabase/schema.sql`
3. Copie a URL e a chave anon do projeto

### 3. Variáveis de ambiente

```bash
cp .env.example .env
```

Edite `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

### 4. Rodar o app

```bash
npx expo start
```

Abra no Expo Go (Android/iOS) ou emulador.

## Banco de dados

O arquivo [supabase/schema.sql](supabase/schema.sql) cria:

- `profiles` — extensão de `auth.users`
- `groups` — grupos com código de convite único
- `group_members` — membros com suporte a usuários externos
- `expenses` — despesas com tipo de divisão
- `expense_splits` — detalhes do rateio por membro
- `settlements` — acertos/pagamentos registrados
- Row Level Security (RLS) em todas as tabelas
- Funções `create_group_with_admin` e `join_group_by_invite`
- Realtime habilitado para `expenses`, `group_members`, `settlements`

## Algoritmo de rateio

Implementado em [src/utils/calculations.ts](src/utils/calculations.ts):

1. Calcula quanto cada membro **pagou** vs **deve**
2. Calcula o **saldo líquido** de cada um
3. Aplica o algoritmo **Minimum Cash Flow** para simplificar as dívidas (menos transações para acertar tudo)

## Modelo de monetização

| Plano | Preço | Grupos | Despesas |
|-------|-------|--------|----------|
| Free | Grátis | 3 | 50/mês |
| Pro | R$19,90/mês | Ilimitado | Ilimitado |
| Business | R$49,90/mês | Ilimitado | Ilimitado + relatórios |

## Próximos passos

- [ ] Integração com RevenueCat para assinaturas
- [ ] Notificações push (Expo Notifications)
- [ ] OCR de recibos (câmera)
- [ ] Exportação PDF/CSV
- [ ] Compartilhamento por QR Code
- [ ] Múltiplas moedas com conversão
