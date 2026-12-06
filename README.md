# ENADE Intelligence

Plataforma de Gestão e Inteligência Avaliativa para organizar o acompanhamento regulatório, operacional e estratégico do ENADE.

## Princípios

- Priorizar fontes primárias: INEP, MEC, Diário Oficial da União/Imprensa Nacional, CNE, SERES e Planalto.
- Registrar órgão emissor, identificação do ato, dispositivo, publicação, vigência, modalidade, edição e URL oficial.
- Separar obrigação normativa, orientação operacional oficial e interpretação técnica.
- Preservar versões e histórico; nunca sobrescrever evidências anteriores.
- Não inventar datas, prazos, resultados ou obrigações ausentes de fonte oficial.

## Estado atual

Scaffold inicial da interface. Banco de dados, autenticação, conectores oficiais e rotinas agendadas ainda não estão implementados. A interface não contém dados operacionais fictícios.

## Rodar localmente

```bash
python -m http.server 8080
```

Acesse http://localhost:8080.

## Estrutura

- `index.html`: interface inicial.
- `assets/css/styles.css`: identidade visual e responsividade.
- `assets/js/app.js`: navegação e contexto de data.
- `docs/ARCHITECTURE.md`: arquitetura proposta.
- `docs/GOVERNANCE.md`: critérios de evidência e rastreabilidade.
- `data/README.md`: contrato editorial para dados oficiais.
- `.github/workflows/ci.yml`: validação básica.

## Próximas etapas

1. Criar banco PostgreSQL/Supabase e modelo de dados.
2. Implementar autenticação e perfis de acesso.
3. Criar conectores de fontes oficiais, captura e versionamento.
4. Implementar comparação de documentos e avaliação de impacto.
5. Construir agenda por modalidade/edição e indicadores.
6. Configurar atualização agendada às 09h e 15h (America/Sao_Paulo).
7. Validar homologação antes da publicação em produção.
