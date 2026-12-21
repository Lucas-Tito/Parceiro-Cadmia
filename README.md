# Parceiro-Cadmia

Quero fazer um app provavelmente me react native pra ser mais compativel pra ajudar a manter trackeado o progresso da pessoa nas repetições, tipo, pra exercicio x hoje eu fiz x reptições com peso y, dái ele iria mostrar pra pessoa o último peso que ela pegou, talvez ter uns graficos, a pessoa poder fazer umas anotações por exercicio, umas coisas assim.

Era legal incluir uma experiência parecida com o que tem lá no notion de treinos. https://app.notion.com/p/Fitness-11200bc98d3f80c693e8cfe84df88d4d?pvs=11

Precisa funcionar offline.

## Rodando

App em [Expo](https://docs.expo.dev) (React Native), sem Android Studio.

```bash
npm install
npx expo start          # aperte "w" para abrir no navegador
```

- **Navegador:** `npx expo start --web` abre em http://localhost:8081. Os dados ficam num SQLite dentro do navegador; só uma aba do app por vez consegue abrir o banco.
- **Celular:** instale o app **Expo Go** (Play Store), conecte na mesma rede Wi-Fi do computador e leia o QR code do terminal. Se a rede bloquear, use `npx expo start --tunnel`.

Os dados ficam só no aparelho (SQLite local), então o app funciona offline.

### Instalar no celular (APK)

O Expo Go só serve para desenvolver (depende do computador ligado). Para ter o app instalado de verdade, baixe o APK da [última release](https://github.com/Lucas-Tito/Parceiro-Cadmia/releases/latest) no celular e instale.

Para gerar um APK novo, sem instalar o kit do Android na máquina (tudo roda num container Docker):

```bash
./scripts/build-apk.sh        # o APK sai em ./out/
```

Antes de cada release, suba `expo.version` e `expo.android.versionCode` no `app.json`. A chave de assinatura fica em `~/.config/parceiro-cadmia` (fora do repositório). **Guarde uma cópia dela**: sem a mesma chave, um APK novo não atualiza o app instalado, e reinstalar apaga os treinos salvos no celular.

### Dados de desenvolvimento

Os dados do Notion são só o ponto de partida: divisões, treinos e exercícios podem ser criados, editados e apagados no próprio app. Um banco novo (primeira vez que o app abre) é preenchido com o conteúdo da página Fitness do Notion (`src/db/seed-notion.ts`): os grupos musculares e as dicas de execução de "Exercícios", e as divisões de 3 e 4 dias. A de 4 dias fica ativa. Os pesos dela entram como séries registradas em 10/10/2024, a última edição da página. Exercícios já criados à mão com o mesmo nome são aproveitados, com o histórico deles. As imagens do Notion não foram trazidas. Para recarregar do zero no navegador, apague os dados do site (DevTools → Application → Clear site data).
