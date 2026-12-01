import type { ContactsMessages } from './marketing-types.ts';

// Os contatos de cada aluno, a lista de saída da turma e o que a família vê.
export const contactsPt: ContactsMessages = {
  contacts: {
    heading: 'Contatos',
    intro:
      'Pais ou responsáveis e contatos de emergência. As famílias os veem no portal (com telefones e e-mails parcialmente ocultos) e podem lhe escrever para corrigi-los.',
    guardianHeading: 'Pai, mãe ou responsável {n}',
    emergencyHeading: 'Contato de emergência {n}',
    name: 'Nome',
    relationship: 'Parentesco',
    rel_mother: 'Mãe',
    rel_father: 'Pai',
    rel_guardian: 'Responsável',
    rel_grandparent: 'Avô ou avó',
    rel_relative: 'Outro parente',
    rel_other: 'Outro',
    email: 'E-mail',
    cellPhone: 'Celular',
    workPhone: 'Telefone do trabalho',
    phone: 'Telefone',
    canPickUp: 'Pode buscar a criança',
    blankHint:
      'Deixe uma linha em branco se não precisar dela. Cada pai, mãe ou responsável precisa de um e-mail ou telefone.',
    save: 'Salvar contatos',
    saved: 'Contatos salvos.',
    none: 'Ainda não há contatos registrados.',
    pickupLink: 'Lista de saída',
    pickupTitle: 'Lista de saída: {className}',
    pickupIntro: 'Quem pode buscar cada aluno e para quem ligar numa emergência.',
    col_student: 'Aluno',
    col_pickUp: 'Pode buscar',
    col_emergency: 'Contatos de emergência',
    notSet: 'Não registrado',
    print: 'Imprimir',
    familyHeading: 'Contatos registrados',
    familyIntro: 'Telefones e e-mails aparecem só em parte, para manter a privacidade.',
    familyHint:
      'Algo errado ou desatualizado? Escreva ao professor abaixo e a escola vai corrigir.',
    familyNone:
      'A escola ainda não tem contatos registrados para seu filho ou filha. Escreva ao professor abaixo com os nomes e telefones certos.',
    mayPickUp: 'Pode buscar',
    file: 'contatos',
    col_kind: 'Tipo',
    kind_guardian: 'Pai, mãe ou responsável',
    kind_emergency: 'Contato de emergência',
    col_phones: 'Telefones',
    yes: 'Sim',
    no: 'Não',
  },
};
