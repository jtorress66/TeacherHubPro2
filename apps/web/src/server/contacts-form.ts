import { maxEmergencyContacts, maxGuardianContacts, type ContactsForm } from '@thp/domain';

const text = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const indexes = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/**
 * The contacts form as typed. Fields are named by their place ("guardians.1.email",
 * "emergency.0.phone"), so an error can point back at the exact field.
 */
export function contactsFormFrom(data: FormData): ContactsForm {
  return {
    guardians: indexes(maxGuardianContacts).map((i) => {
      const at = (field: string) => text(data, `guardians.${String(i)}.${field}`);
      return {
        name: at('name'),
        relationship: at('relationship'),
        email: at('email'),
        cellPhone: at('cellPhone'),
        workPhone: at('workPhone'),
        canPickUp: at('canPickUp') === 'on',
      };
    }),
    emergency: indexes(maxEmergencyContacts).map((i) => {
      const at = (field: string) => text(data, `emergency.${String(i)}.${field}`);
      return { name: at('name'), relationship: at('relationship'), phone: at('phone') };
    }),
  };
}
