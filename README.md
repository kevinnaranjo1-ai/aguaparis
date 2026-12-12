# Água Paris e Cia — Sistema da loja

Sistema de controle da loja de água **Água Paris e Cia** (Fazenda Rio Grande - PR):
vendas (PDV), entregas, produtos e estoque, clientes (fiado e galões em comodato),
financeiro e cupom não fiscal.

## Como funciona

- HTML, CSS e JavaScript puros, sem build e sem dependências para instalar.
- Os dados ficam no **Firebase Firestore**, com login pelo **Firebase Authentication**
  (e-mail e senha). Funciona sem internet e sincroniza quando a conexão volta.
- Se `js/firebase-config.js` não estiver preenchido, o sistema usa o modo local
  (dados só no navegador).

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página do sistema |
| `css/styles.css` | Visual |
| `js/app.js` | Telas e regras da loja |
| `js/nuvem.js` | Login e sincronização com o Firestore |
| `js/firebase-config.js` | Configuração do projeto Firebase |
| `firestore.rules` | Regras de segurança: cole no Console Firebase > Firestore > Regras |
| `_redirects` | Cloudflare Pages: impede que arquivos internos fiquem acessíveis no site |
| `404.html` | Página de "não encontrado" do site |
| `img/` | Logo e ícone |

## Publicação

O Cloudflare Pages publica automaticamente a cada `git push` na branch `main`. Sem comando de build; diretório de saída: raiz do repositório.

## Novo funcionário

1. Console Firebase > Authentication > Usuários > Adicionar usuário.
2. Adicione o e-mail na lista de `firestore.rules` e publique as regras no Console.
