import type { ContactsMessages } from './marketing-types.ts';

// Contactos de cada estudiante, la lista de recogida de la clase y lo que ve la familia.
export const contactsEs: ContactsMessages = {
  contacts: {
    heading: 'Contactos',
    intro:
      'Padres o encargados y contactos de emergencia. Las familias los ven en su portal (con teléfonos y correos parcialmente ocultos) y pueden escribirte para corregirlos.',
    guardianHeading: 'Padre, madre o encargado {n}',
    emergencyHeading: 'Contacto de emergencia {n}',
    name: 'Nombre',
    relationship: 'Parentesco',
    rel_mother: 'Madre',
    rel_father: 'Padre',
    rel_guardian: 'Encargado',
    rel_grandparent: 'Abuelo o abuela',
    rel_relative: 'Otro familiar',
    rel_other: 'Otro',
    email: 'Correo electrónico',
    cellPhone: 'Celular',
    workPhone: 'Teléfono del trabajo',
    phone: 'Teléfono',
    canPickUp: 'Puede recoger al estudiante',
    blankHint:
      'Deja una fila en blanco si no la necesitas. Cada padre, madre o encargado necesita un correo o un teléfono.',
    save: 'Guardar contactos',
    saved: 'Contactos guardados.',
    none: 'Todavía no hay contactos registrados.',
    pickupLink: 'Lista de recogida',
    pickupTitle: 'Lista de recogida: {className}',
    pickupIntro: 'Quién puede recoger a cada estudiante y a quién llamar en una emergencia.',
    col_student: 'Estudiante',
    col_pickUp: 'Puede recoger',
    col_emergency: 'Contactos de emergencia',
    notSet: 'Sin registrar',
    print: 'Imprimir',
    familyHeading: 'Contactos registrados',
    familyIntro: 'Los teléfonos y correos se muestran solo en parte, para proteger su privacidad.',
    familyHint:
      '¿Algo está mal o desactualizado? Escribe al maestro abajo y la escuela lo corregirá.',
    familyNone:
      'La escuela todavía no tiene contactos registrados para tu hijo o hija. Escribe al maestro abajo con los nombres y teléfonos correctos.',
    mayPickUp: 'Puede recoger',
    file: 'contactos',
    col_kind: 'Tipo',
    kind_guardian: 'Padre, madre o encargado',
    kind_emergency: 'Contacto de emergencia',
    col_phones: 'Teléfonos',
    yes: 'Sí',
    no: 'No',
  },
};
