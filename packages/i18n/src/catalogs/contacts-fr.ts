import type { ContactsMessages } from './marketing-types.ts';

// Les contacts de chaque élève, la liste de sortie de la classe et la vue des familles.
export const contactsFr: ContactsMessages = {
  contacts: {
    heading: 'Contacts',
    intro:
      'Parents ou responsables légaux et contacts d’urgence. Les familles les voient dans leur portail (téléphones et e-mails en partie masqués) et peuvent vous écrire pour les corriger.',
    guardianHeading: 'Parent ou responsable {n}',
    emergencyHeading: 'Contact d’urgence {n}',
    name: 'Nom',
    relationship: 'Lien',
    rel_mother: 'Mère',
    rel_father: 'Père',
    rel_guardian: 'Responsable légal',
    rel_grandparent: 'Grand-parent',
    rel_relative: 'Autre membre de la famille',
    rel_other: 'Autre',
    email: 'E-mail',
    cellPhone: 'Portable',
    workPhone: 'Téléphone professionnel',
    phone: 'Téléphone',
    canPickUp: 'Peut venir chercher l’enfant',
    blankHint:
      'Laissez une ligne vide si vous n’en avez pas besoin. Chaque parent ou responsable a besoin d’un e-mail ou d’un téléphone.',
    save: 'Enregistrer les contacts',
    saved: 'Contacts enregistrés.',
    none: 'Aucun contact enregistré pour l’instant.',
    pickupLink: 'Liste de sortie',
    pickupTitle: 'Liste de sortie : {className}',
    pickupIntro: 'Qui peut venir chercher chaque élève, et qui appeler en cas d’urgence.',
    col_student: 'Élève',
    col_pickUp: 'Peut venir le chercher',
    col_emergency: 'Contacts d’urgence',
    notSet: 'Non renseigné',
    print: 'Imprimer',
    familyHeading: 'Contacts enregistrés',
    familyIntro: 'Les téléphones et e-mails ne s’affichent qu’en partie, pour rester privés.',
    familyHint:
      'Une erreur ou une information dépassée ? Écrivez à l’enseignant ci-dessous et l’école la corrigera.',
    familyNone:
      'L’école n’a encore aucun contact pour votre enfant. Écrivez à l’enseignant ci-dessous avec les bons noms et numéros.',
    mayPickUp: 'Peut venir le chercher',
    file: 'contacts',
    col_kind: 'Type',
    kind_guardian: 'Parent ou responsable',
    kind_emergency: 'Contact d’urgence',
    col_phones: 'Téléphones',
    yes: 'Oui',
    no: 'Non',
  },
};
