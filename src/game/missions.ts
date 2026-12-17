import { MissionDefinition } from './types';

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'mission_1_torque',
    number: 1,
    title: 'Cadê a Chave Torqueadora?',
    subtitle: 'Ferramentas Manuais & Elétricas',
    giverId: 'erenildo',
    rewardPoints: 250,
    rewardBadge: 'Mestre das Chaves',
    introDialogue:
      'Ei, ainda bem que você apareceu! Alguém guardou minha Chave Torquímetro Digital lá nas prateleiras de Ferramentas Manuais. Sem ela eu não fecho o motor da bancada!',
    completionDialogue:
      'Aí sim!! Minha querida Chave Torquímetro voltou pra casa! Se o Saulo perguntar, eu nunca perdi ela, tá?',
    steps: [
      {
        id: 'm1_find_wrench',
        description: 'Encontre a Chave Torquímetro Digital nas prateleiras de Ferramentas Manuais (Oeste).',
        targetType: 'item',
        targetId: 'pickup_torque_wrench',
        targetLabel: 'Chave Torquímetro Digital',
        targetPosition: [-18.5, 0, -6.5],
      },
      {
        id: 'm1_deliver_erenildo',
        description: 'Entregue a Chave Torquímetro para o Erenildo (ou na bancada de Ferramentas Elétricas).',
        targetType: 'npc',
        targetId: 'erenildo',
        targetLabel: 'Erenildo · Ferramentas Elétricas',
        targetPosition: [15, 0, -4],
      },
    ],
  },
  {
    id: 'mission_2_epi',
    number: 2,
    title: 'Segurança em Primeiro Lugar',
    subtitle: 'EPIs & Uniformes',
    giverId: 'lais',
    rewardPoints: 300,
    rewardBadge: 'Guardião da CIPA',
    introDialogue:
      'Socorro! O Fernandinho foi movimentar caixa pesada perto das ferramentas manuais SEM capacete e SEM óculos de proteção. Abre o Armário de EPIs e leva o kit pra ele antes que eu tenha um treco!',
    completionDialogue:
      'Opa! Valeu demais! Agora sim meu penteado tá seguro e a Laís não vai me dar sermão hoje!',
    steps: [
      {
        id: 'm2_open_cabinet',
        description: 'Abra o Armário de EPIs (área Sudeste) e pegue o Kit EPI (Capacete + Óculos).',
        targetType: 'object',
        targetId: 'cabinet_epi',
        targetLabel: 'Armário de EPIs',
        targetPosition: [20.5, 0, 8.2],
      },
      {
        id: 'm2_deliver_fernandinho',
        description: 'Entregue o Kit EPI para o Fernandinho na ala de Ferramentas Manuais.',
        targetType: 'npc',
        targetId: 'fernandinho',
        targetLabel: 'Fernandinho · Ferramentas Manuais',
        targetPosition: [-15, 0, -5],
      },
    ],
  },
  {
    id: 'mission_3_drill',
    number: 3,
    title: 'A Parafusadeira Sumida',
    subtitle: 'Investigação no Pátio',
    giverId: 'brito',
    rewardPoints: 350,
    rewardBadge: 'Detetive do Estoque',
    introDialogue:
      'Olha só minha cara de preocupação: sumiu uma Parafusadeira Industrial 20V do inventário! Fala com o Saulo lá nas Bancadas, ele sempre vê quem sai correndo com ferramenta na mão.',
    completionDialogue:
      'Atrás das caixas do caminhão?! Sabia! Muito bem, estoque batido e zero prejuízo na planilha!',
    steps: [
      {
        id: 'm3_talk_saulo',
        description: 'Converse com o Saulo na área de Equipamentos & Bancadas (Norte) sobre a parafusadeira.',
        targetType: 'npc',
        targetId: 'saulo',
        targetLabel: 'Saulo · Equipamentos',
        targetPosition: [4, 0, -13],
      },
      {
        id: 'm3_find_drill',
        description: 'Recupere a Parafusadeira 20V escondida atrás das caixas perto do Caminhão (Carga e Descarga).',
        targetType: 'item',
        targetId: 'pickup_drill_20v',
        targetLabel: 'Parafusadeira 20V',
        targetPosition: [-18.2, 0, 20.6],
      },
      {
        id: 'm3_return_brito',
        description: 'Devolva a Parafusadeira para o Brito no setor de Armazenamento.',
        targetType: 'npc',
        targetId: 'brito',
        targetLabel: 'Brito · Conferente',
        targetPosition: [-4, 0, -2],
      },
    ],
  },
  {
    id: 'mission_4_receiving',
    number: 4,
    title: 'Operação Recebimento Relâmpago',
    subtitle: 'Logística de Caixas',
    giverId: 'bruno',
    rewardPoints: 400,
    rewardBadge: 'Braço Forte NexTech',
    introDialogue:
      'Chegou caminhão com 3 caixas novas no Recebimento de Materiais! Pega cada caixa com E, carrega nos braços e deposita lá no quadrado amarelo do Armazenamento!',
    completionDialogue:
      'É disso que eu tô falando! Doca limpa em tempo recorde. Toma esse shaka virtual!',
    steps: [
      {
        id: 'm4_box_1',
        description: 'Pegue a Caixa Recebida #1 no Recebimento e leve até a Zona de Armazenamento.',
        targetType: 'zone',
        targetId: 'zone_storage_drop',
        targetLabel: 'Recebimento -> Armazenamento (1/3)',
        targetPosition: [-13.5, 0, 10.5],
      },
      {
        id: 'm4_box_2',
        description: 'Pegue a Caixa Recebida #2 no Recebimento e leve até a Zona de Armazenamento.',
        targetType: 'zone',
        targetId: 'zone_storage_drop',
        targetLabel: 'Recebimento -> Armazenamento (2/3)',
        targetPosition: [-15.2, 0, 14.5],
      },
      {
        id: 'm4_box_3',
        description: 'Pegue a Caixa Recebida #3 no Recebimento e leve até a Zona de Armazenamento.',
        targetType: 'zone',
        targetId: 'zone_storage_drop',
        targetLabel: 'Recebimento -> Armazenamento (3/3)',
        targetPosition: [-11.4, 0, 15.2],
      },
    ],
  },
  {
    id: 'mission_5_conflict',
    number: 5,
    title: 'Barraco na Empilhadeira',
    subtitle: 'Diplomacia Industrial',
    giverId: 'sawio',
    rewardPoints: 500,
    rewardBadge: 'Pacificador do Pátio',
    introDialogue:
      'Ô meu amigo, ainda bem que chegou! O Henrique tá jurando que não raspou a empilhadeira no meu carrinho azul aqui fora. Vai no Computador do Escritório Administrativo checar o registro da doca e resolve essa novela!',
    completionDialogue:
      'Hahaha! Então foi um pombo gigante ou o vento forte da doca? Fechou, paz selada no almoxarifado!',
    steps: [
      {
        id: 'm5_talk_henrique',
        description: 'Ouça a versão do Henrique na Área de Carga e Descarga.',
        targetType: 'npc',
        targetId: 'henrique',
        targetLabel: 'Henrique · Carga e Descarga',
        targetPosition: [-6, 0, 23],
      },
      {
        id: 'm5_check_pc',
        description: 'Acesse o Computador do Escritório Administrativo (Nordeste) para conferir o log.',
        targetType: 'object',
        targetId: 'computer_office',
        targetLabel: 'Computador · Escritório ADM',
        targetPosition: [18.2, 0, -15.4],
      },
      {
        id: 'm5_mediate_sawio',
        description: 'Volte ao Sawio no Estacionamento e resolva a confusão com diplomacia (ou humor)!',
        targetType: 'npc',
        targetId: 'sawio',
        targetLabel: 'Sawio · Estacionamento',
        targetPosition: [7, 0, 25],
      },
    ],
  },
];

export function getMissionById(id: string | null): MissionDefinition | null {
  if (!id) return null;
  return MISSIONS.find((m) => m.id === id) ?? null;
}
