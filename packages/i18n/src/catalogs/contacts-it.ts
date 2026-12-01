import type { ContactsMessages } from './marketing-types.ts';

// I contatti di ogni studente, l’elenco per l’uscita della classe e ciò che vede la famiglia.
export const contactsIt: ContactsMessages = {
  contacts: {
    heading: 'Contatti',
    intro:
      'Genitori o tutori e contatti di emergenza. Le famiglie li vedono nel loro portale (con telefoni ed e-mail in parte nascosti) e possono scriverti per correggerli.',
    guardianHeading: 'Genitore o tutore {n}',
    emergencyHeading: 'Contatto di emergenza {n}',
    name: 'Nome',
    relationship: 'Parentela',
    rel_mother: 'Madre',
    rel_father: 'Padre',
    rel_guardian: 'Tutore',
    rel_grandparent: 'Nonno o nonna',
    rel_relative: 'Altro parente',
    rel_other: 'Altro',
    email: 'E-mail',
    cellPhone: 'Cellulare',
    workPhone: 'Telefono di lavoro',
    phone: 'Telefono',
    canPickUp: 'Può ritirare il bambino',
    blankHint:
      'Lascia vuota una riga se non ti serve. Ogni genitore o tutore deve avere un’e-mail o un telefono.',
    save: 'Salva i contatti',
    saved: 'Contatti salvati.',
    none: 'Ancora nessun contatto registrato.',
    pickupLink: 'Elenco per l’uscita',
    pickupTitle: 'Elenco per l’uscita: {className}',
    pickupIntro: 'Chi può ritirare ogni studente e chi chiamare in caso di emergenza.',
    col_student: 'Studente',
    col_pickUp: 'Può ritirare',
    col_emergency: 'Contatti di emergenza',
    notSet: 'Non registrato',
    print: 'Stampa',
    familyHeading: 'Contatti registrati',
    familyIntro: 'Telefoni ed e-mail si vedono solo in parte, per proteggerne la privacy.',
    familyHint:
      'Qualcosa non va o non è aggiornato? Scrivi all’insegnante qui sotto e la scuola lo correggerà.',
    familyNone:
      'La scuola non ha ancora contatti registrati per tuo figlio o tua figlia. Scrivi all’insegnante qui sotto con i nomi e i numeri giusti.',
    mayPickUp: 'Può ritirare',
    file: 'contatti',
    col_kind: 'Tipo',
    kind_guardian: 'Genitore o tutore',
    kind_emergency: 'Contatto di emergenza',
    col_phones: 'Telefoni',
    yes: 'Sì',
    no: 'No',
  },
};
