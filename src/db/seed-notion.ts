import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Development data copied from the "Fitness" page in Notion (Exercícios, Divisão 3 Dias
 * and Divisão 4 Dias). Only loaded in development builds, and only into a database
 * that has no workout plan yet. Obvious typos were fixed; pictures were left out.
 */

type SeedGroup = { name: string; description?: string };
type SeedExercise = { name: string; group: string; technique?: string[] };
type SeedItem = { exercise: string; sets?: number; reps?: number; weight?: number; note?: string };
type SeedWorkout = { letter: string; name: string; notes?: string; items: SeedItem[] };
type SeedPlan = { name: string; active: boolean; workouts: SeedWorkout[]; performedAt?: string };

const GROUPS: SeedGroup[] = [
  {
    name: 'Costas',
    description:
      'O treino de costas é dividido em puxadas horizontais e puxadas verticais. No vetor vertical, a puxada de frente é o principal exercício; no vetor horizontal, a remada baixa pode ser considerada fundamental. Pense SEMPRE EM COTOVELADAS.\n' +
      'Como usar straps: coloque na mão de modo que a tira sobrando fique entre o dedão e o indicador, e enrole pelo menos 2 voltas na barra, no sentido contrário da pegada.',
  },
  {
    name: 'Bíceps',
    description:
      'Primeiro um exercício geral para o bíceps (rosca na barra ou nos halteres) e depois um que foque no braquial e no braquiorradial, como o martelo e a rosca na barra com pegada overhand.',
  },
  { name: 'Antebraço', description: 'Um exercício já é o suficiente.' },
  {
    name: 'Panturrilha',
    description:
      'Todos os exercícios de panturrilha executam o mesmo movimento; no geral você só precisa escolher um.',
  },
  { name: 'Peito' },
  {
    name: 'Tríceps',
    description:
      'A cabeça longa e a cabeça lateral são os focos do treino de tríceps, e o ângulo do vetor de força define qual cabeça é treinada. Para a cabeça lateral: tríceps corda e testa. Para a cabeça longa: tríceps coice, tríceps polia e tríceps francês.',
  },
  { name: 'Ombro' },
  { name: 'Quadríceps' },
  { name: 'Posterior' },
  { name: 'Glúteo' },
];

const EXERCISES: SeedExercise[] = [
  // Costas
  {
    name: 'Puxador Frente',
    group: 'Costas',
    technique: [
      'Estenda a escápula e trace uma linha reta da barra até o peito.',
      'Puxe a escápula para baixo e para trás.',
      'Mantenha a tensão nos dedos mindinhos, com a intenção de partir a barra ao meio.',
      'Mantenha os cotovelos na linha da puxada e para dentro.',
      'Traga a barra apertando o sovaco.',
      'Não fique totalmente reto na parte baixa do movimento.',
    ],
  },
  {
    name: 'Remada Baixa',
    group: 'Costas',
    technique: [
      'Estufe o peito.',
      'Incline-se levemente para frente estendendo a escápula.',
      'Retraia a escápula.',
      'Mantenha os cotovelos na linha da puxada e para dentro.',
      'Inclinar-se um pouco para trás não é problema, desde que você sinta a dorsal.',
    ],
  },
  { name: 'Extensão de Ombro', group: 'Costas' },
  { name: 'Barra Fixa', group: 'Costas' },
  { name: 'Remada Convergente', group: 'Costas' },
  {
    name: 'Remada Sentada Articulada',
    group: 'Costas',
    technique: [
      'Pegada pronada dá enfoque no meio das costas; a pegada neutra trabalha a dorsal.',
      'Estufe o peito.',
      'Mantenha os cotovelos na linha da puxada.',
      'Retraia a escápula.',
      'Inclinar-se um pouco para trás não é problema.',
    ],
  },
  {
    name: 'Remada com Barra (pegada aberta)',
    group: 'Costas',
    technique: [
      'Jogue o quadril para trás dobrando levemente o joelho (parecido com o stiff).',
      'Aperte o bumbum e estufe o peito.',
      'Coloque a barra o mais para baixo possível sem encurvar as costas.',
      'Estenda a escápula e puxe os cotovelos para cima, em direção ao peito.',
      'Mantenha os cotovelos para dentro.',
    ],
  },
  {
    name: 'Remada com Barra (pegada fechada)',
    group: 'Costas',
    technique: ['No geral, o processo é o mesmo da pegada aberta.'],
  },
  // Bíceps
  {
    name: 'Rosca Direta',
    group: 'Bíceps',
    technique: [
      'Estufe o peito.',
      'Projete os braços levemente para frente.',
      'Leve a barra até o rosto sem balançar a coluna.',
    ],
  },
  {
    name: 'Rosca na Barra (pegada overhand)',
    group: 'Bíceps',
    technique: ['Mesmas observações da rosca direta; só muda a pegada.'],
  },
  { name: 'Rosca com Halteres', group: 'Bíceps', technique: ['Evite ao máximo o balanço.'] },
  {
    name: 'Rosca Martelo',
    group: 'Bíceps',
    technique: ['Evite ao máximo o balanço.', 'Não escore o dedão no topo do peso.'],
  },
  // Antebraço
  {
    name: 'Flexão de Punho',
    group: 'Antebraço',
    technique: [
      'Na barra ou no cabo, o movimento é o mesmo.',
      'Lembre de partir da ponta dos dedos.',
    ],
  },
  // Panturrilha
  {
    name: 'Panturrilha Sentada',
    group: 'Panturrilha',
    technique: [
      'Não tem segredo, só evitar usar a inércia.',
      'Para isso, pause por 1 segundo na parte inferior e na superior do movimento.',
    ],
  },
  {
    name: 'Panturrilha no Smith',
    group: 'Panturrilha',
    technique: [
      'Em pé, as dicas são as mesmas da panturrilha sentada.',
      'Pause por 1 segundo na parte inferior e na superior do movimento.',
    ],
  },
  {
    name: 'Panturrilha no Leg Press',
    group: 'Panturrilha',
    technique: ['Mantenha o joelho levemente flexionado.', 'Lembre de travar o leg press.'],
  },
  // Peito
  {
    name: 'Supino Reto',
    group: 'Peito',
    technique: [
      'Para a pegada ideal, coloque os cotovelos em 90° e para dentro antes de pegar a barra.',
      'É preciso arquear as costas.',
      'Pés, bunda, parte superior das costas e cabeça devem estar todos apoiados.',
      'Aperte a barra com força e coloque o cotovelo para dentro.',
      'A barra toca a parte inferior do peito.',
      'Pressione o chão com os pés na concêntrica.',
    ],
  },
  {
    name: 'Supino Inclinado',
    group: 'Peito',
    technique: ['Siga os mesmos conselhos do supino reto.'],
  },
  {
    name: 'Supino com Halteres',
    group: 'Peito',
    technique: [
      'Reto ou inclinado, siga os mesmos conselhos do supino na barra.',
      'A diferença é que com halteres você tem mais amplitude.',
    ],
  },
  { name: 'Cross Over Declinado', group: 'Peito' },
  // Tríceps
  {
    name: 'Tríceps Corda',
    group: 'Tríceps',
    technique: ['Não há movimento de cotovelo.', 'Não descanse no topo.'],
  },
  { name: 'Tríceps Testa', group: 'Tríceps' },
  {
    name: 'Tríceps Francês',
    group: 'Tríceps',
    technique: ['Mãos apoiadas na parte de trás do halter.', 'Cotovelo para dentro.'],
  },
  {
    name: 'Tríceps Coice',
    group: 'Tríceps',
    technique: ['Não há movimento do cotovelo.', 'Lembre de contrair a escápula.'],
  },
  // Ombro
  {
    name: 'Elevação Lateral',
    group: 'Ombro',
    technique: [
      'Forme um ângulo de 30° com o cotovelo e incline-se levemente para frente.',
      'Evite o balanço, feche a escápula e mantenha o dedinho para cima (em vez do dedão).',
    ],
  },
  { name: 'Elevação Lateral na Polia', group: 'Ombro' },
  { name: 'Desenvolvimento Frontal', group: 'Ombro' },
  {
    name: 'Face Pull',
    group: 'Ombro',
    technique: [
      'Arrume a polia de modo que a puxada venha de cima.',
      'Feche a escápula e tente não mexer os cotovelos na horizontal.',
      'Puxe a corda em direção ao nariz.',
    ],
  },
  {
    name: 'Crucifixo Inverso',
    group: 'Ombro',
    technique: ['Não há movimento do cotovelo.', 'Lembre de contrair a escápula.'],
  },
  // Quadríceps
  {
    name: 'Agachamento Livre',
    group: 'Quadríceps',
    technique: [
      'Coloque a barra no trapézio, não no pescoço.',
      'Pés mais ou menos na largura dos ombros, levemente para fora.',
      'Tente passar dos 90° e manter o caminho da barra em linha reta.',
    ],
  },
  {
    name: 'Hack Machine',
    group: 'Quadríceps',
    technique: [
      'Estabeleça os 3 pontos de contato: cabeça, costas e quadril.',
      'Pés mais para cima dão foco nos glúteos; mais para baixo, no quadríceps.',
      'Agache até o fundo: essa é a vantagem do hack.',
    ],
  },
  {
    name: 'Cadeira Extensora',
    group: 'Quadríceps',
    technique: [
      'Posicione o apoio na altura do tornozelo e firme os glúteos na cadeira.',
      'Ajuste o encosto para a coluna ficar reta e os joelhos alinhados com o ponto de rotação da máquina.',
      'Resista na concêntrica e pause por 1 segundo no final da excêntrica.',
    ],
  },
  {
    name: 'Leg Press 45°',
    group: 'Quadríceps',
    technique: [
      'Pés próximos da largura dos ombros.',
      'Como no hack, pés no alto focam o glúteo e embaixo, o quadríceps.',
      'Controle o peso e vá o mais fundo que puder mantendo os glúteos firmes no banco.',
      'Não estenda o joelho totalmente (não trave os joelhos).',
    ],
  },
  { name: 'Adutora', group: 'Quadríceps' },
  // Posterior
  {
    name: 'Stiff',
    group: 'Posterior',
    technique: [
      'Contraia o abdômen e mantenha o caminho da barra em linha reta.',
      'Não concentre o peso nem no calcanhar nem na ponta dos pés: equilibre os dois.',
      'Desça a barra encostada nas pernas, com a panturrilha na vertical, jogando o quadril para trás.',
      'Na subida, pressione os pés contra o chão e encaixe a barra com o quadril.',
    ],
  },
  {
    name: 'Mesa Flexora',
    group: 'Posterior',
    technique: [
      'Ajuste o apoio acima do calcanhar e encaixe-se no banco.',
      'O quadril fica em cima da divisão da mesa.',
      'Exploda na concêntrica e controle a excêntrica.',
    ],
  },
  {
    name: 'Cadeira Flexora',
    group: 'Posterior',
    technique: [
      'Firme os glúteos na cadeira.',
      'Ajuste o encosto para a coluna ficar reta e os joelhos alinhados com o ponto de rotação da máquina.',
      'Resista na excêntrica e pause por 1 segundo no final da concêntrica.',
    ],
  },
  { name: 'Leg Press 80', group: 'Posterior' },
  { name: 'Abdutora', group: 'Posterior' },
  { name: 'Terra', group: 'Posterior' },
  // Glúteo
  {
    name: 'Elevação Pélvica',
    group: 'Glúteo',
    technique: [
      'O apoio das costas fica na região do meio/inferior do trapézio.',
      'Pés alinhados com os ombros; não deixe o joelho ir para dentro.',
      'Pressione os pés contra o chão e eleve o quadril até o joelho ficar a 90°, com o abdômen contraído.',
    ],
  },
];

const PLANS: SeedPlan[] = [
  {
    name: 'Divisão 4 Dias',
    active: true,
    // The Notion page has no dates; its loads are logged on the day it was last edited.
    performedAt: '2024-10-10T15:00:00.000Z',
    workouts: [
      {
        letter: '',
        name: 'Panturrilha',
        notes: 'Segurar estendido 5 s.',
        items: [
          { exercise: 'Panturrilha no Smith', weight: 40, sets: 4, reps: 10 },
          { exercise: 'Panturrilha Sentada', weight: 40, sets: 4, reps: 10 },
        ],
      },
      {
        letter: 'A',
        name: 'Costas e bíceps',
        notes: 'Bíceps: dedo mindinho para fora.',
        items: [
          { exercise: 'Puxador Frente', weight: 25, sets: 4, reps: 10 },
          { exercise: 'Remada Baixa', weight: 25, sets: 3, reps: 12 },
          { exercise: 'Extensão de Ombro', weight: 25, sets: 3, reps: 10 },
          {
            exercise: 'Remada Convergente',
            weight: 20,
            sets: 3,
            reps: 10,
            note: 'Unilateral: não puxar tão próximo do corpo; cotovelo para baixo.',
          },
          { exercise: 'Crucifixo Inverso', weight: 20, sets: 3, reps: 10 },
          { exercise: 'Barra Fixa' },
          { exercise: 'Rosca Direta', weight: 10, sets: 4, reps: 10 },
          { exercise: 'Rosca Martelo', weight: 6, sets: 3, reps: 12, note: 'Peso de cada lado (6 + 6).' },
        ],
      },
      {
        letter: 'B',
        name: 'Peito, tríceps e ombro',
        items: [
          { exercise: 'Supino Reto', weight: 30, sets: 3, reps: 10 },
          { exercise: 'Supino Inclinado', weight: 16, sets: 4, reps: 10 },
          { exercise: 'Cross Over Declinado', weight: 30, sets: 4, reps: 12 },
          { exercise: 'Tríceps Testa', weight: 25, sets: 3, reps: 10 },
          { exercise: 'Tríceps Corda', weight: 7, sets: 3, reps: 12 },
          {
            exercise: 'Elevação Lateral na Polia',
            weight: 5,
            sets: 3,
            reps: 10,
            note: 'Peso de cada lado (5 + 5).',
          },
          {
            exercise: 'Desenvolvimento Frontal',
            weight: 14,
            sets: 3,
            reps: 12,
            note: 'Descer o trapézio.',
          },
        ],
      },
      {
        letter: 'C',
        name: 'Quadríceps',
        items: [
          { exercise: 'Agachamento Livre', weight: 50, sets: 4, reps: 10 },
          { exercise: 'Cadeira Extensora', weight: 40, sets: 4, reps: 10 },
          { exercise: 'Leg Press 45°', weight: 110, sets: 4, reps: 10 },
          { exercise: 'Adutora', weight: 40, sets: 4, reps: 10 },
          { exercise: 'Hack Machine', weight: 50, sets: 4, reps: 10 },
        ],
      },
      {
        letter: 'D',
        name: 'Posterior de coxa',
        notes:
          'Concentrar o peso no calcanhar, subir devagar com a coluna reta e fazer adução na subida (afastar os joelhos).',
        items: [
          { exercise: 'Mesa Flexora', weight: 27, sets: 6, reps: 12 },
          { exercise: 'Leg Press 80', weight: 110, sets: 4, reps: 12 },
          { exercise: 'Abdutora', weight: 28, sets: 4, reps: 10 },
          { exercise: 'Elevação Pélvica', weight: 60, sets: 4, reps: 10 },
          { exercise: 'Terra', weight: 50, sets: 4, reps: 10 },
        ],
      },
    ],
  },
  {
    name: 'Divisão 3 Dias',
    active: false,
    workouts: [
      {
        letter: 'A',
        name: 'Costas, bíceps, antebraço e panturrilha',
        items: [
          { exercise: 'Puxador Frente' },
          { exercise: 'Remada Baixa' },
          { exercise: 'Rosca Direta' },
          { exercise: 'Rosca Martelo' },
          { exercise: 'Flexão de Punho', note: 'Barra ou cabo.' },
          { exercise: 'Panturrilha Sentada', note: 'Sentado, no guiado, máquina ou leg press.' },
        ],
      },
      {
        letter: 'B',
        name: 'Peito, tríceps e ombro',
        items: [
          { exercise: 'Supino Reto' },
          { exercise: 'Supino Inclinado' },
          { exercise: 'Tríceps Corda' },
          { exercise: 'Tríceps Coice' },
          { exercise: 'Elevação Lateral' },
          { exercise: 'Crucifixo Inverso' },
        ],
      },
      {
        letter: 'C',
        name: 'Quadríceps, posterior e glúteo',
        items: [
          { exercise: 'Hack Machine' },
          { exercise: 'Cadeira Extensora' },
          { exercise: 'Leg Press 45°' },
          { exercise: 'Stiff' },
          { exercise: 'Mesa Flexora' },
          { exercise: 'Elevação Pélvica' },
        ],
      },
    ],
  },
];

export async function seedFromNotionIfEmpty(db: SQLiteDatabase) {
  const existing = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM plans');
  if (existing && existing.count > 0) return;

  await db.withTransactionAsync(async () => {
    const groupIds = new Map<string, number>();
    for (const [position, group] of GROUPS.entries()) {
      const result = await db.runAsync(
        'INSERT INTO muscle_groups (name, description, position) VALUES (?, ?, ?)',
        group.name,
        group.description ?? '',
        position
      );
      groupIds.set(group.name, result.lastInsertRowId);
    }

    // Exercises already created by hand are matched by name, so their history is kept.
    const exerciseIds = new Map<string, number>();
    for (const exercise of EXERCISES) {
      const groupId = groupIds.get(exercise.group) ?? null;
      const technique = (exercise.technique ?? []).join('\n');
      const found = await db.getFirstAsync<{ id: number }>(
        'SELECT id FROM exercises WHERE lower(name) = lower(?)',
        exercise.name
      );
      if (found) {
        await db.runAsync(
          'UPDATE exercises SET muscle_group_id = ?, technique = ? WHERE id = ?',
          groupId,
          technique,
          found.id
        );
        exerciseIds.set(exercise.name, found.id);
      } else {
        const result = await db.runAsync(
          'INSERT INTO exercises (name, muscle_group_id, technique) VALUES (?, ?, ?)',
          exercise.name,
          groupId,
          technique
        );
        exerciseIds.set(exercise.name, result.lastInsertRowId);
      }
    }

    for (const [planPosition, plan] of PLANS.entries()) {
      const planResult = await db.runAsync(
        'INSERT INTO plans (name, active, position) VALUES (?, ?, ?)',
        plan.name,
        plan.active ? 1 : 0,
        planPosition
      );
      for (const [workoutPosition, workout] of plan.workouts.entries()) {
        const workoutResult = await db.runAsync(
          'INSERT INTO workouts (plan_id, letter, name, notes, position) VALUES (?, ?, ?, ?, ?)',
          planResult.lastInsertRowId,
          workout.letter,
          workout.name,
          workout.notes ?? '',
          workoutPosition
        );
        for (const [itemPosition, item] of workout.items.entries()) {
          const exerciseId = exerciseIds.get(item.exercise);
          if (exerciseId === undefined) throw new Error(`Seed: exercício desconhecido "${item.exercise}"`);
          await db.runAsync(
            `INSERT INTO workout_exercises
               (workout_id, exercise_id, position, target_sets, target_reps, note)
             VALUES (?, ?, ?, ?, ?, ?)`,
            workoutResult.lastInsertRowId,
            exerciseId,
            itemPosition,
            item.sets ?? null,
            item.reps ?? null,
            item.note ?? ''
          );
          if (plan.performedAt && item.weight !== undefined && item.sets && item.reps) {
            for (let i = 0; i < item.sets; i++) {
              await db.runAsync(
                'INSERT INTO sets (exercise_id, reps, weight, performed_at) VALUES (?, ?, ?, ?)',
                exerciseId,
                item.reps,
                item.weight,
                plan.performedAt
              );
            }
          }
        }
      }
    }
  });
}
