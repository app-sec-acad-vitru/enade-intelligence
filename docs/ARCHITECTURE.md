# Arquitetura — ENADE Intelligence

## Camadas

1. Interface: dashboard, agenda, radar, biblioteca, comparativos, indicadores e administração.
2. API de domínio: documentos, versões, edições, modalidades, eventos, evidências e usuários.
3. Ingestão: conectores por fonte oficial, captura incremental, validação e normalização.
4. Análise: detecção de alterações, comparação de versões e classificação de impacto.
5. Persistência: PostgreSQL com histórico de versões e execuções.
6. Agendamento: rotina independente da abertura da interface.

## Stack proposta (ainda não conectada)

- Frontend: Next.js/React ou evolução gradual desta interface.
- Banco: PostgreSQL via Supabase.
- Identidade: Supabase Auth, com perfis e menor privilégio.
- Agendamento: GitHub Actions ou Vercel Cron.
- Hospedagem: Vercel.
- Versionamento: GitHub.

## Entidades de dados sugeridas

- `source_registry`: órgão, URL, tipo, prioridade e status.
- `documents`: tipo, número, ano, órgão emissor, publicação, vigência e URL oficial.
- `document_versions`: conteúdo preservado, hash, captura e versão anterior.
- `document_provisions`: dispositivo, assunto e classificação.
- `modalities` e `editions`: modalidade avaliativa e edição/ciclo.
- `events`: evento, prazo, modalidade, edição, fonte e status de validação.
- `impact_assessments`: impacto, processo, justificativa, revisor e evidências.
- `ingestion_runs`: fonte, início/fim, resultado, itens e erros.
- `audit_log`: ator, ação, objeto e horário.

## Pipeline

1. Consultar fontes previamente cadastradas.
2. Capturar metadados e documento original com URL e timestamp.
3. Calcular hash para detectar alterações e duplicações.
4. Preservar versões anteriores; nunca sobrescrever evidência.
5. Comparar versões e gerar diferenças candidatas.
6. Submeter classificação e impacto à revisão humana.
7. Registrar execução, falhas e reprocessamentos.

O pipeline deve ser idempotente.

## Agenda

Cada evento precisa estar associado a modalidade, edição e documento oficial específico. Guardar data publicada, início/fim, captura, confirmação, fonte e histórico. Não projetar datas ausentes: exibir "não publicado" ou "não identificado".

## Atualização agendada

Meta funcional: 09h e 15h em `America/Sao_Paulo`. A rotina real deve executar independentemente da interface, registrar resultado e falhas, permitir reprocessamento e nunca tratar falha de coleta como ausência de publicação. Horários do agendador precisam ser convertidos e testados.

## Segurança

Autenticação para áreas internas, controle de acesso por função, RLS no banco e segredos apenas em variáveis protegidas. Dados pessoais de estudantes exigem finalidade, base legal, minimização, retenção e perfis definidos antes de qualquer armazenamento.