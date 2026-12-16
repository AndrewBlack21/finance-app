# Checklist de implantacao do Sure no Render

> O Sure e um servidor Rails independente do Finance App. Este checklist nao cria recursos no Render automaticamente.

## Recursos

- [ ] Repositorio oficial/fork do Sure conectado ao Render.
- [ ] Servico Web configurado pelo Dockerfile/guia oficial da versao escolhida.
- [ ] PostgreSQL persistente criado e conectado.
- [ ] Redis/Key Value criado e conectado.
- [ ] Worker Sidekiq criado com o mesmo codigo e variaveis compativeis.
- [ ] Health check configurado conforme a rota suportada pela versao.
- [ ] Dominio HTTPS configurado.
- [ ] Backups do PostgreSQL habilitados.
- [ ] Cadastro restrito durante o piloto.

## Variaveis

Siga a lista de variaveis e o arquivo de exemplo da versao do Sure implantada. Nao copie nomes de variaveis de tutoriais antigos sem conferir a documentacao do commit/versao em uso.

Nunca comite secrets. Configure-os diretamente no painel do Render.

## Validacao

- [ ] Criar usuario de teste A e familia A.
- [ ] Criar usuario de teste B e familia B.
- [ ] Criar API Key individual com escopo read_write para cada usuario.
- [ ] Confirmar que A nao consulta dados de B.
- [ ] Confirmar que o worker processa jobs.
- [ ] Reiniciar o servico e verificar persistencia.
- [ ] Simular indisponibilidade do Redis e do PostgreSQL em ambiente de teste.
