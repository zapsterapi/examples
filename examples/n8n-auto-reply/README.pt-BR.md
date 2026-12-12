# Responder uma palavra-chave sozinho com n8n

[Read in English](./README.md)

Um fluxo do [n8n](https://n8n.io) que responde mensagens do WhatsApp automaticamente pela [Zapster API](https://zapsterapi.com/?utm_source=github&utm_medium=examples&utm_content=n8n-auto-reply). Quando alguém manda para o seu número uma mensagem com "horário" (ou "horario"), o fluxo responde com o seu horário de atendimento. As outras mensagens são ignoradas.

Não tem código para instalar. Você importa um arquivo JSON no n8n, cadastra o seu token como credencial e registra um webhook. A Zapster é um produto independente, sem vínculo com o WhatsApp ou a Meta.

## Como funciona

```
Zapster webhook  ──>  Asks about hours?  ──true──>  Send reply
 (message.received)    (nó IF)            └─false─>  Ignore
```

1. **Zapster webhook** (nó Webhook) recebe o evento `message.received` que a Zapster envia a cada mensagem nova na sua instância.
2. **Asks about hours?** (nó IF) só deixa passar quando as três condições são verdadeiras:
   - o tipo do evento (`body.type`) é `message.received`;
   - a conversa é individual (`body.data.recipient.type` igual a `chat`), então grupos são ignorados;
   - o texto (`body.data.content.text`) casa com a expressão `/hor[aá]rio|hours/i`.
3. **Send reply** (nó HTTP Request) chama `POST https://api.zapsterapi.com/v1/wa/messages` com o contato em `recipient` e a sua resposta em `text`. A instância vem do cabeçalho `X-Instance-ID` que a Zapster manda em todo webhook, então a resposta sai do mesmo número que recebeu a mensagem.

## Antes de começar

- Uma conta na Zapster com um token de API e uma instância conectada. [Crie sua conta](https://zapsterapi.com/?utm_source=github&utm_medium=examples&utm_content=n8n-auto-reply) e veja [Tokens](https://developer.zapsterapi.com/pt-BR/v1/concepts/tokens) na documentação.
- Um n8n (n8n Cloud ou self-hosted) acessível pela internet com HTTPS, para a Zapster conseguir chamar o webhook.

## Baixar o fluxo

Baixe só esta pasta:

```bash
npx degit zapsterapi/examples/examples/n8n-auto-reply n8n-auto-reply
```

Ou abra o [`workflow.json`](./workflow.json) no GitHub e baixe o arquivo bruto (botão "Download raw file").

## Passo a passo

1. **Importar.** No n8n, crie um workflow novo, abra o menu (três pontinhos) e escolha **Import from File**. Selecione o `workflow.json`.
2. **Colar o token.** Abra o nó **Send reply**. Em **Credential for Header Auth**, crie uma credencial nova com:
   - Name: `Authorization`
   - Value: `Bearer <seu-token>`

   O token fica só na credencial do n8n, nunca no JSON. Dá para compartilhar o fluxo sem expor o token.
3. **Ativar e copiar a URL.** Abra o nó **Zapster webhook**, copie a **Production URL** e ative o workflow. Para testar antes de ativar, use a **Test URL** e clique em **Listen for test event** (ela só funciona enquanto o n8n está escutando).
4. **Cadastrar o webhook na instância** com o evento `message.received`, pelo painel da Zapster ou pela API:

   ```bash
   curl -X POST "https://api.zapsterapi.com/v1/wa/instances/<id-da-instancia>/webhooks" \
     -H "Authorization: Bearer <seu-token>" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "<sua-production-url-do-n8n>",
       "name": "n8n auto-reply",
       "events": ["message.received"]
     }'
   ```

   Detalhes em [Webhooks](https://developer.zapsterapi.com/pt-BR/v1/concepts/webhooks) e na [referência de criar webhook](https://developer.zapsterapi.com/pt-BR/v1/api-reference/instance/create-webhook).
5. **Testar.** De outro celular, mande uma mensagem com a palavra "horário" para o número conectado. A resposta deve chegar em poucos segundos. No n8n, a aba **Executions** mostra cada evento que chegou e por qual caminho ele foi.

## Personalizar

- **Texto da resposta.** No nó **Send reply**, edite o valor de `text` no corpo JSON.
- **Palavra do filtro.** No nó **Asks about hours?**, troque a expressão da terceira condição. Por exemplo, `/pre[cç]o/i` responde quem pergunta o preço. O `i` ignora maiúsculas e minúsculas, e `[aá]` aceita a palavra com ou sem acento.
- **Instância fixa.** Se várias instâncias mandam eventos para este fluxo e só uma deve responder, troque o valor do cabeçalho `X-Instance-ID` no nó **Send reply** pelo ID dela.
- **Mais de uma palavra.** Duplique os nós IF e HTTP Request, ou troque o IF por um nó **Switch** com uma saída por palavra.

## Se não funcionar

- **Nada chega no n8n.** Confira se o workflow está ativo, se a URL cadastrada é a Production URL (e não a Test URL) e se o webhook assina o evento `message.received`.
- **O evento chega, mas vai para Ignore.** Abra a execução e veja `body.data.recipient.type` (mensagens de grupo são ignoradas de propósito) e `body.data.content.text` (mídia sem legenda não tem texto).
- **A condição de regex falha ou some depois de importar.** O nome do operador de regex no nó IF pode variar entre versões do n8n. Abra a terceira condição, escolha de novo o operador de texto **matches regex** e cole `/hor[aá]rio|hours/i`.
- **Erro 401 no Send reply.** O token da credencial está errado ou sem o prefixo `Bearer `.
- **Erro 400 no Send reply.** Normalmente o `X-Instance-ID` ou o `recipient` chegaram vazios. Confira se a requisição veio da Zapster e não de um teste manual com outro corpo.
- **A mesma mensagem foi respondida duas vezes.** A entrega de webhook pode ser repetida e este fluxo não remove duplicatas. Se isso importa para você, guarde o `body.data.id` de cada mensagem respondida e pule os IDs repetidos.

## Recursos da Zapster API usados

| Recurso | Onde | Documentação |
| --- | --- | --- |
| Receber o webhook `message.received` | nó Zapster webhook | [Webhooks](https://developer.zapsterapi.com/pt-BR/v1/concepts/webhooks) |
| Enviar mensagem de texto | nó Send reply | [Enviando mensagens](https://developer.zapsterapi.com/pt-BR/v1/api-reference/messages/sending) |

Prefere nós prontos em vez de importar JSON? A Zapster também tem nós para o n8n, com Trigger e Actions: veja a [integração com n8n](https://developer.zapsterapi.com/pt-BR/v1/integrations/n8n/installation).

## Telemetria

Este exemplo não tem telemetria. É um arquivo de fluxo estático e não envia nada além das chamadas à API que você configurar.

## Uso responsável

Use este fluxo para responder quem escreveu para você primeiro. Não use para disparo em massa nem para mensagens que a pessoa não pediu. Um número conectado pela conexão não oficial pode ser restringido ou banido pelo WhatsApp a qualquer momento, e nada neste exemplo elimina esse risco. Leia as [regras de uso responsável](../../README.md#responsible-use) (em inglês).
