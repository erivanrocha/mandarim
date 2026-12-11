# Ilhas do Mandarim

App web (PWA) para crianças aprenderem mandarim brincando, com o Pandi.

- Abre pelo navegador, funciona no celular, tablet e computador, e pode ser "instalado" na tela inicial.
- O progresso fica salvo no próprio aparelho (sem login, sem servidor).
- Sem etapa de build: os arquivos deste repositório já são o site.

## Pastas

| Pasta | O que tem |
|---|---|
| `content/` | Todo o conteúdo (vocabulário, frases, exercícios), um arquivo por ciclo. `ciclos.json` lista as ilhas. |
| `js/` | Código do app. `js/screens/` tem uma tela por arquivo. |
| `css/` | Visual. As cores dos 4 tons ficam no início de `css/style.css`. |
| `audio/` | Áudios gerados (`zh/` mandarim, `pt/` instruções). `manifest.json` lista os que existem. |
| `img/` | Ícones do app. |
| `tools/` | Script de geração dos áudios. |
| `docs/` | Lista de vocabulário para conferência. |

## Cores e movimentos dos tons

| Tom | Cor | Movimento |
|---|---|---|
| 1º | vermelho | reto ➡ |
| 2º | laranja | sobe ↗ |
| 3º | verde | desce e sobe ↘↗ |
| 4º | azul | cai ↘ |
| neutro | cinza | ponto (leve e curto) |
