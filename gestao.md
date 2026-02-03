Esse é um arquivo onde estou te passando os endpoints da gestão click api para que você me ajude! Como o objetivo desse dashboard é apenas visualizar, apenas usaremos rotas GET

Para trabalharmos nos gráficos de clientes:
GET: https://api.gestaoclick.com/clientes

Exemplo de requisição:
var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/clientes
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de resposta:

{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 1,
    "total_da_pagina": 1,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "8",
      "tipo_pessoa": "PF",
      "nome": "Juao Carlos",
      "razao_social": null,
      "cnpj": null,
      "inscricao_estadual": null,
      "inscricao_municipal": null,
      "cpf": "792.727.480-54",
      "rg": null,
      "data_nascimento": "1988-03-30",
      "telefone": "(11) 3522-8899",
      "celular": "(96) 9 9194-9455",
      "fax": null,
      "email": "donis@itfast.net",
      "ativo": "1",
      "contatos": [
        {
          "contato": {
            "tipo_id": "1307150",
            "nome_tipo": "Email",
            "nome": "Nome email",
            "contato": "contato@contato.com",
            "cargo": "Cargo",
            "observacao": "Observação"
          }
        }
      ],
      "enderecos": [
        {
          "endereco": {
            "cep": "31260-210",
            "logradouro": "Rua Cassiano Campolina",
            "numero": "10",
            "complemento": null,
            "bairro": "Dona Clara",
            "cidade_id": "1411",
            "nome_cidade": "Belo Horizonte",
            "estado": "MG"
          }
        }
      ]
    }
  ]
}

----------

Para trabalharmos com funcionários:
End Point: GET https://api.gestaoclick.com/funcionarios

Importante! Nós teremos gráficos de vendedores e de técnicos, saber diferenciar será importante, olhe o exemplo de request:



var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/funcionarios
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de resposta:


{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 5,
    "total_da_pagina": 5,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "1",
      "nome": "Ronei Marcos"
    },
    {
      "id": "2",
      "nome": "Emerson Coelho"
    },
    {
      "id": "3",
      "nome": "Pedro Henrique"
    },
    {
      "id": "4",
      "nome": "Wesley Rosa"
    },
    {
      "id": "5",
      "nome": "Linus Torvalds"
    }
  ]
}

----------

Importante! Sempre poderemos ter campos extras em funcionários, clientes, vendas, os, etc. Caso não possua o dado necessário na resposta padrão, buscar os campos extras:

GET https://api.gestaoclick.com/atributos_cadastros

Esse endpoint acima serve para clientes e funcionários.

Exemplo de request:
var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/atributos_cadastros
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de resposta:
{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 2,
    "total_paginas": 1,
    "total_registros_pagina": 2,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "1",
      "nome": "Registro",
      "tipo": "numeros",
      "modificado_em": "2025-01-21 00:58:11",
      "cadastrado_em": "2025-01-21 00:58:11"
    },
    {
      "id": "2",
      "nome": "Campo Aux",
      "tipo": "texto_simples",
      "modificado_em": "2025-01-21 00:58:36",
      "cadastrado_em": "2025-01-21 00:58:36"
    }
  ]
}

--------------

Agora chegaremos nelas! As mais usadas! Vendas e Ordens de serviço. Primeiro as vendas:

End Point: GET https://api.gestaoclick.com/vendas
Importante! Iremos filtrar as vendas por data:
data_fim:
Vendas que estão configuradas com a data a até do filtro especificado. A data deve estar no formato AAAA-MM-DD (ex: ?data_fim=2020-01-31).

Vou te passar outros filtros caso seja necessário:


Filtros

    loja_id (int) Para conhecer os ids das lojas, faça um GET em /api/lojas/

    tipo (tipo = produto, tipo = servico, tipo = vendas_balcao)

    codigo (int)

    nome (string)

    situacao_id (int)
    Para conhecer os ids das situações de vendas, faça um GET em /api/situacoes_vendas/

    data_inicio:
    Vendas que estão configuradas com a data a partir do filtro especificado. A data deve estar no formato AAAA-MM-DD (ex: ?data_inicio=2020-01-01).

    data_fim:
    Vendas que estão configuradas com a data a até do filtro especificado. A data deve estar no formato AAAA-MM-DD (ex: ?data_fim=2020-01-31).

    cliente_id (int)
    Para conhecer os ids dos clientes, faça um GET em /api/clientes/

    centro_custo_id (int)
    Para conhecer os ids dos centros de custos, faça um GET em /api/centros_custos/

Exemplo de request:
var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/vendas
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de resposta:
{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 1,
    "total_da_pagina": 1,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "505",
      "codigo": "795",
      "cliente_id": "1",
      "nome_cliente": "Ronei Marcos Silva Marques",
      "vendedor_id": "45",
      "nome_vendedor": "João da Silva",
      "tecnico_id": null,
      "nome_tecnico": null,
      "data": "2020-01-27",
      "previsao_entrega": null,
      "situacao_id": "3150",
      "nome_situacao": "Confirmado",
      "valor_total": "60.00",
      "transportadora_id": null,
      "nome_transportadora": null,
      "centro_custo_id": "1",
      "nome_centro_custo": "Centro de Custo 01",
      "aos_cuidados_de": null,
      "validade": null,
      "introducao": null,
      "observacoes": null,
      "observacoes_interna": null,
      "valor_frete": "0.00",
      "nome_canal_venda": "Kautrite III",
      "nome_loja": "Savassi",
      "valor_custo": "0.00",
      "condicao_pagamento": "parcelado",
      "situacao_financeiro": "1",
      "situacao_estoque": "1",
      "forma_pagamento_id": "579722",
      "data_primeira_parcela": "2020-01-27",
      "numero_parcelas": "2",
      "intervalo_dias": "30",
      "hash": "wpQseRf",
      "equipamentos": [],
      "pagamentos": [
        {
          "pagamento": {
            "data_vencimento": "2020-01-27",
            "valor": "25.00",
            "forma_pagamento_id": "579722",
            "nome_forma_pagamento": "BB",
            "plano_contas_id": "2514",
            "nome_plano_conta": "Prestações de serviçosAC",
            "observacao": "Lorem Ipsum is simply dummy text of the printing and typesetting industry."
          }
        },
        {
          "pagamento": {
            "data_vencimento": "2020-02-27",
            "valor": "35.00",
            "forma_pagamento_id": "579722",
            "nome_forma_pagamento": "BB",
            "plano_contas_id": "2514",
            "nome_plano_conta": "Prestações de serviçosAC",
            "observacao": "Lorem Ipsum is simply dummy text of the printing and typesetting industry."
          }
        }
      ],
      "produtos": [
        {
          "produto": {
            "produto_id": 1238787,
            "variacao_id": 4152212,
            "nome_produto": null,
            "detalhes": "Lorem Ipsum is simply dummy text of the",
            "movimenta_estoque": "0",
            "possui_variacao": "0",
            "sigla_unidade": null,
            "quantidade": "1.00",
            "tipo_valor_id": null,
            "nome_tipo_valor": null,
            "valor_custo": "0.00",
            "valor_venda": "60.00",
            "tipo_desconto": "R$",
            "desconto_valor": null,
            "desconto_porcentagem": null,
            "valor_total": "60.00"
          }
        }
      ],
      "servicos": [
        {
          "servico": {
            "id": "351",
            "servico_id": "437",
            "nome_servico": "Serviço 01",
            "detalhes": "",
            "sigla_unidade": null,
            "quantidade": "1.00",
            "tipo_valor_id": null,
            "nome_tipo_valor": null,
            "valor_custo": "0.0000",
            "valor_venda": "25.0000",
            "tipo_desconto": "%",
            "desconto_valor": null,
            "desconto_porcentagem": "5.0000",
            "valor_total": "23.75"
          }
        }
      ]
    }
  ]
}


Situações de vendas!
End point: GEThttps://api.gestaoclick.com/situacoes_vendas

Isso é bem imporante, pois precisaremos filtraar o dashboard por situações de vendas
ex: var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/situacoes_vendas
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

response:
{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 4,
    "total_da_pagina": 4,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "17",
      "nome": "Em aberto",
      "padrao": "0"
    },
    {
      "id": "12138",
      "nome": "Em andamento",
      "padrao": "0"
    },
    {
      "id": "3150",
      "nome": "Confirmado",
      "padrao": "1"
    },
    {
      "id": "12139",
      "nome": "Cancelado",
      "padrao": "0"
    }
  ]
}

Campos extras de uma venda: https://api.gestaoclick.com/atributos_vendas para vermos tudo.

----------------------

Ordens de serviço:
End Point: GET https://api.gestaoclick.com/ordens_servicos

Filtros:


Filtros

    loja_id (int) Para conhecer os ids das lojas, faça um GET em /api/lojas/

    codigo (int)

    nome (string)

    situacao_id (int)
    Para conhecer os ids das situações de ordens de serviços, faça um GET em /api/situacoes_ordens_servicos/

    data_inicio:
    Ordens de serviços que estão configuradas com a data a partir do filtro especificado. A data deve estar no formato AAAA-MM-DD (ex: ?data_inicio=2020-01-01).

    data_fim:
    Ordens de serviços que estão configuradas com a data a até do filtro especificado. A data deve estar no formato AAAA-MM-DD (ex: ?data_fim=2020-01-31).

    cliente_id (int)
    Para conhecer os ids dos clientes, faça um GET em /api/clientes/

    centro_custo_id (int)
    Para conhecer os ids dos centros de custos, faça um GET em /api/centros_custos/

Usaremos data_fim para filtrar

Exemplo de request:
var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/ordens_servicos
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de response:

{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 2,
    "total_da_pagina": 2,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "522",
      "codigo": "1022",
      "cliente_id": "4",
      "nome_cliente": "Alícia Nicole Assunção",
      "vendedor_id": "45",
      "nome_vendedor": "João da Silva",
      "tecnico_id": null,
      "nome_tecnico": null,
      "data": "2020-01-24",
      "previsao_entrega": null,
      "situacao_id": "3150",
      "nome_situacao": "Confirmado",
      "valor_total": "60.00",
      "transportadora_id": null,
      "nome_transportadora": "",
      "centro_custo_id": "1",
      "nome_centro_custo": "Centro de Custo 01",
      "aos_cuidados_de": null,
      "validade": null,
      "introducao": null,
      "observacoes": "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
      "observacoes_interna": "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
      "valor_frete": "0.00",
      "nome_canal_venda": "Kautrite III",
      "nome_loja": "Savassi",
      "valor_custo": "0.00",
      "condicao_pagamento": "parcelado",
      "situacao_financeiro": "1",
      "situacao_estoque": "1",
      "forma_pagamento_id": "640517",
      "data_primeira_parcela": "2020-01-27",
      "numero_parcelas": "2",
      "intervalo_dias": "30",
      "hash": "wpQseRf",
      "equipamentos": [
        {
          "equipamento": {
            "equipamento": "Equipamento 01",
            "serie": "1",
            "marca": "Marca 01",
            "modelo": "Modelo 01",
            "condicoes": "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
            "defeitos": "Phasellus convallis neque non lectus interdum, egestas dictum massa ullamcorper.",
            "acessorios": "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
            "solucao": "Praesent bibendum non ex at viverra.",
            "laudo": "Nulla rhoncus eget tellus sed dictum.",
            "termos_garantia": "Donec lorem dui, tempor id justo vel, gravida lacinia diam. Aliquam suscipit feugiat lacinia."
          }
        }
      ],
      "pagamentos": [
        {
          "pagamento": {
            "data_vencimento": "2020-01-27",
            "valor": "25.00",
            "forma_pagamento_id": "640517",
            "nome_forma_pagamento": "Dinheiro à Vista",
            "plano_contas_id": "2514",
            "nome_plano_conta": "Prestações de serviçosAC",
            "observacao": "Lorem Ipsum is simply dummy text of the printing and typesetting industry."
          }
        },
        {
          "pagamento": {
            "data_vencimento": "2020-02-27",
            "valor": "35.00",
            "forma_pagamento_id": "640517",
            "nome_forma_pagamento": "Dinheiro à Vista",
            "plano_contas_id": "2514",
            "nome_plano_conta": "Prestações de serviçosAC",
            "observacao": "Lorem Ipsum is simply dummy text of the printing and typesetting industry."
          }
        }
      ],
      "produtos": [
        {
          "produto": {
            "produto_id": 1238787,
            "variacao_id": 4152212,
            "nome_produto": "Televisão Smart TV - Plasma 52 P",
            "detalhes": "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
            "movimenta_estoque": "1",
            "possui_variacao": "0",
            "sigla_unidade": "UND",
            "quantidade": "1.00",
            "tipo_valor_id": "90858",
            "nome_tipo_valor": "Atacado",
            "valor_custo": "700.62",
            "valor_venda": "60.00",
            "tipo_desconto": "R$",
            "desconto_valor": "0.00",
            "desconto_porcentagem": "0.00",
            "valor_total": "60.00"
          }
        }
      ]
    },
    {
      "id": "520",
      "codigo": "1021",
      "cliente_id": "9",
      "nome_cliente": "Otávio Juan Benício da Rosa II",
      "vendedor_id": "45",
      "nome_vendedor": "João da Silva",
      "tecnico_id": "45",
      "nome_tecnico": "João da Silva",
      "data": "2020-01-24",
      "previsao_entrega": "2020-01-30",
      "situacao_id": "20224",
      "nome_situacao": "Execução",
      "valor_total": "850.99",
      "transportadora_id": null,
      "nome_transportadora": null,
      "centro_custo_id": null,
      "nome_centro_custo": "",
      "aos_cuidados_de": null,
      "validade": null,
      "introducao": null,
      "observacoes": "texto1\r\ntexto 2",
      "observacoes_interna": "",
      "valor_frete": "0.00",
      "nome_canal_venda": "Kautrite III",
      "nome_loja": "Savassi",
      "valor_custo": "700.62",
      "condicao_pagamento": "a_vista",
      "situacao_financeiro": "1",
      "situacao_estoque": "1",
      "hash": "wpQseRt",
      "equipamentos": [
        {
          "equipamento": {
            "equipamento": "Equipamento 01",
            "serie": "",
            "marca": "",
            "modelo": "",
            "condicoes": "texto2\r\ntexto 2",
            "defeitos": "",
            "acessorios": "",
            "solucao": "",
            "laudo": "",
            "termos_garantia": "1990\r\nValidade do orçamento será de 10 dias a contar da data de emissão desta Ordem de Serviço.\r\nPara todo aparelho será apresentado orçamento prévio e detalhado, e será executado mediante assinatura do cliente.\r\nOrçamento não autorizado incide a cobrança de taxa especifica a cima./09/Garantia de 90 dias, contados da data da execução do conserto, valido apenas para o defeito constatado por este posto e, abrange todas as pecas substituídas. \r\nExceto aquelas não cobertas pelo termo de garantia de fabrica. O aparelho foi devidamente lacrado e, sua violação implica em perda de garantia. Após 10 dias de pronto, o preço das pecas e serviços estará sujeitos a reajustes (tabela do dia).\r\nO aparelho devera ser retirado no prazo máximo de 90 dias, contados da data do termino do conserto. Após esse prazo será cobrada taxa de R$ 0,50 ao dia de armazenamento e/ou seguro ate o prazo de 06 meses, aparelhos cuja permanência, em nossa loja superem 180 dias serão desmontados ou sucateados independente da situação que se encontrem: Orçamento, Pronto, ou sem conserto. Lei 8.078 de 11"
          }
        }
      ],
      "pagamentos": [
        {
          "pagamento": {
            "data_vencimento": "2020-01-24",
            "valor": "850.99",
            "forma_pagamento_id": "640517",
            "nome_forma_pagamento": "Dinheiro à Vista",
            "plano_contas_id": "2514",
            "nome_plano_conta": "Prestações de serviçosAC",
            "observacao": ""
          }
        }
      ],
      "servicos": [
        {
          "servico": {
            "id": "351",
            "servico_id": "437",
            "nome_servico": "Serviço 01",
            "detalhes": "",
            "sigla_unidade": null,
            "quantidade": "1.00",
            "tipo_valor_id": null,
            "nome_tipo_valor": null,
            "valor_custo": "0.0000",
            "valor_venda": "25.0000",
            "tipo_desconto": "%",
            "desconto_valor": null,
            "desconto_porcentagem": "5.0000",
            "valor_total": "23.75"
          }
        }
      ]
    }
  ]
}

Para ver os dados de uma venda especifica: GET https://api.gestaoclick.com/ordens_servicos/id


Importante: Também iremos filtraar por situação as OS:
End point: GEThttps://api.gestaoclick.com/situacoes_ordens_servicos
Campos extras: GET https://api.gestaoclick.com/atributos_ordens_servicos


Visualiza um campo extra específico. Basta acrescentar o parâmetro com o id do campo extra:
GEThttps://api.gestaoclick.com/atributos_ordens_servicos/id

-----------------

Iremos trabalhar com gráficos de formas de pagamento, paara saber elas use o endpoint:
GET https://api.gestaoclick.com/formas_pagamentos

Exemplo de request:

var request = require('request');

request({
  method: 'GET',
  url: 'https://api.gestaoclick.com/formas_pagamentos
',
  headers: {
    'Content-Type': 'application/json',
    'access-token': 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'secret-access-token': 'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYY'
  }}, function (error, response, body) {
  console.log('Status:', response.statusCode);
  console.log('Headers:', JSON.stringify(response.headers));
  console.log('Response:', body);
});

Exemplo de response:

{
  "code": 200,
  "status": "success",
  "meta": {
    "total_registros": 1,
    "total_da_pagina": 1,
    "pagina_atual": 1,
    "limite_por_pagina": 20,
    "pagina_anterior": null,
    "url_anterior": null,
    "proxima_pagina": null,
    "proxima_url": null
  },
  "data": [
    {
      "id": "640517",
      "nome": "Dinheiro à Vista",
      "conta_bancaria_id": "1",
      "nome_conta_bancaria": "Conta padrão",
      "maximo_parcelas": "1",
      "intervalo_parcelas": "0",
      "intervalo_primeira_parcela": "0"
    }
  ]
}

---------------
Faça testes curl para descobrir algum atributo.


