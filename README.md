# Joca Criações

Landing page responsiva baseada na referência visual enviada. O projeto foi criado do zero em HTML, CSS, JavaScript e Node.js com SQLite.

## Arquivos

- `demo/Joca_Landing_Demonstracao.html` — demonstração independente, com imagens incorporadas. Abra no navegador.
- `demo/Joca_Painel_Mestre_Previa.html` e `demo/Joca_Painel_Cliente_Previa.html` — prévias locais dos painéis.
- `public/` — interface da loja e painel de gestão.
- `server.mjs` — servidor e API comercial.
- `seed.json` — catálogo e configurações iniciais.
- `Dockerfile` — imagem para instalação em servidor.
- `test.mjs` — testes automatizados da API.

As imagens iniciais são recortes da referência fornecida. Para obter fotografias em alta resolução e imagens originais de produtos, substitua-as no painel de gestão. O catálogo inclui os sete preços visíveis na referência. Os demais itens estão sob consulta. As oito categorias e a V9 mencionadas no texto não foram fornecidas separadamente.

## Executar localmente

Use Node.js 24 ou superior.

```sh
ADMIN_PASSWORD='uma-senha-longa-e-exclusiva' PORT=3000 node server.mjs
```

Abra `http://localhost:3000` e, para gestão, `http://localhost:3000/admin.html`. A senha de gestão precisa ter pelo menos 12 caracteres. Sem ela, o login de gestão fica desativado. Os dados são gravados em `data/joca.sqlite`. Para alterar o diretório, defina `DATA_DIR` com um caminho gravável.

## Coolify

1. Envie os arquivos deste projeto ao repositório escolhido.
2. Crie uma aplicação a partir do repositório usando o Dockerfile da raiz.
3. Configure a porta interna 80 e o domínio desejado.
4. Defina `ADMIN_PASSWORD` com uma senha forte e exclusiva. Em HTTPS, defina `COOKIE_SECURE=true`.
5. Monte um volume persistente em `/app/data`. Garanta permissão de escrita para o usuário do contêiner, UID 1000.
6. Para habilitar a criação de preferências de pagamento, configure `MERCADOPAGO_ACCESS_TOKEN` como segredo do servidor. Teste primeiro com credenciais de teste oficiais.
7. Faça backup do volume SQLite e teste o fluxo antes de divulgar o endereço.

Nenhum serviço foi publicado automaticamente.

## Gestão e operação

O painel permite editar textos da capa, fotografias, logotipo, paleta, produtos, preços, categorias, contatos, frete fixo, códigos de afiliados e link externo de pagamento. Salvar rascunho preserva a versão pública. Visualizar abre uma prévia local do rascunho. Publicar atualiza a configuração usada pela loja. Restaurar recupera a versão publicada imediatamente anterior.

Os clientes podem cadastrar conta, entrar e consultar seus pedidos. O servidor calcula os valores com base no catálogo, aplica 10% de desconto a clientes autenticados e registra comissões dos códigos `?ref=codigo` configurados. O frete é fixo quando configurado. Sem valor de frete, o pedido fica aguardando cotação.

O Mercado Pago pode criar uma preferência a partir do total calculado pelo servidor quando a credencial está configurada. O link manual é uma alternativa externa e precisa ser conferido para cada pedido. A confirmação automática de pagamento, conciliação, cálculo de frete por transportadora e gestão de expedição exigem integração adicional antes de uma operação comercial completa. Nenhum pedido é marcado como pago automaticamente.

A demonstração HTML funciona sem servidor para navegação, galeria e carrinho. Cadastro, registro de pedidos, envio de orçamento e publicação de alterações exigem o servidor. Os painéis de prévia não são painéis autenticados.

## Testes

```sh
npm test
```

Os testes verificam rotas, autenticação, autorização da gestão, cálculo de desconto, validação do carrinho, orçamento, publicação e restauração. O teste não acessa o Mercado Pago.

### Conferência visual e operacional

- [ ] Conferir capa, tipografia, cores e preços com a referência.
- [ ] Substituir os recortes por fotos originais autorizadas.
- [ ] Testar carrossel com setas, indicadores, toque e ampliação.
- [ ] Verificar menu, categorias, pesquisa e carrinho em desktop e celular.
- [ ] Conferir navegação por teclado e preferência de movimento reduzido.
- [ ] Configurar contatos reais e testar links.
- [ ] Testar cadastro, login, desconto, orçamento e histórico.
- [ ] Testar rascunho, publicação e restauração.
- [ ] Validar frete e pagamento com credenciais oficiais de teste.
- [ ] Implementar e validar conciliação antes de aceitar pagamentos reais.
- [ ] Verificar persistência e backup do volume.

## Segurança

A gestão exige senha configurada no servidor. Senhas de clientes são armazenadas com scrypt e salt. Sessões usam cookies HttpOnly e SameSite. Use HTTPS, configure a senha de gestão e mantenha o banco fora da pasta pública. Para produção, revise limites de requisições, política de privacidade, retenção de dados, recuperação de contas e segurança operacional.
