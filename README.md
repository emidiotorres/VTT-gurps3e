# VTT GURPS 3ª Edição

Ficha e mesa virtual para GURPS 3e (versão 1.14).

Site: https://emidiotorres.github.io/VTT-gurps3e/

## Fichas na nuvem (opcional)

Com login por e-mail e senha, as fichas ficam salvas no Supabase e abrem em qualquer aparelho.
Sem login, o app funciona como antes, salvando só no navegador.

1. Crie a tabela rodando `supabase/personagens.sql` no SQL Editor do Supabase.
2. Em Authentication → URL Configuration, use o endereço do site como Site URL.
3. No `index.html`, preencha `CLOUD_CFG` com a Project URL e a Publishable key (ou anon key).
   Essas duas são públicas. Nunca coloque a chave secret / service_role no site.

Enquanto `CLOUD_CFG` estiver vazio, os botões de nuvem não aparecem.
