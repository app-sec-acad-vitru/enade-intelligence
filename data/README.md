# Dados oficiais — ENADE Intelligence

## Catálogo atual

O arquivo `catalog.json` é o catálogo versionado que alimenta os indicadores do painel e a Biblioteca Normativa.

Contém:
- `modalities`: frentes/modalidades avaliativas;
- `editions`: ciclos e edições;
- `sources`: cadastro de repositórios e páginas oficiais;
- `documents`: atos, editais, portarias, retificações e republicações;
- `document_relations`: vínculos entre atos (retificação, republicação, conversão);
- `events`: marcos de cronograma;
- `source_checks`: registros de consulta e achados editoriais.

## Regras editoriais

1. Não inserir datas, obrigações, artigos ou resultados sem fonte primária identificável.
2. Preservar o ato original e cadastrar separadamente retificações e republicações.
3. Usar `related_document_ids` e `document_relations` para representar a cadeia documental.
4. Distinguir obrigação normativa, orientação operacional oficial e interpretação técnica.
5. Não confundir status editorial com vigência jurídica.
6. Quando o portal lista um ato, mas o texto integral ainda não foi capturado, usar status explícito de pendência; não resumir dispositivos não conferidos.
7. Vincular diretrizes por curso somente após cruzamento com o portfólio institucional e conferência do ato.

## Metadados mínimos do documento

- Identificador interno;
- tipo, número e ano;
- órgão emissor;
- data do ato e data de publicação, quando identificadas;
- assunto;
- natureza da informação;
- estado editorial;
- modalidades e edições relacionadas;
- URL oficial;
- dispositivo (artigo, parágrafo, inciso, item ou seção);
- vínculos com atos anteriores/posteriores;
- observação sobre pendências de extração e validação.

## Estados editoriais

Exemplos: capturado; texto disponível no repositório oficial; listado no portal com texto integral pendente; aguardando revisão; validado; rejeitado; substituído; revogado. O estado editorial não substitui análise da vigência jurídica.

## Limites da versão atual

O catálogo é mantido em JSON no GitHub e consumido diretamente pela interface estática. Ainda não há banco de dados transacional, ingestão automática, armazenamento de PDFs, cálculo de hash de documentos, workflow de revisão autenticado ou sincronização programada. A contagem no painel representa registros catalogados, não documentos juridicamente validados em sua totalidade.
