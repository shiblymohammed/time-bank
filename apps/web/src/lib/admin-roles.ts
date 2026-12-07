import type { Profile } from '@/components/layout/sign-in';

export const OPERATIONS: readonly string[] = ['VOLUNTEER', 'BENEFICIARY', 'CAREGIVER', 'MERCHANT'];
export const STAFF: readonly string[] = ['COORDINATOR', 'MUNICIPALITY_ADMIN', 'SUPER_ADMIN'];

export const approved = (profile: Profile) =>
  profile.memberships.filter((member) => member.status === 'APPROVED');

export const globalAdmin = (profile: Profile) =>
  approved(profile).some((member) => member.roles.includes('SUPER_ADMIN'));

export const staffMemberships = (profile: Profile) =>
  approved(profile).filter((member) =>
    member.roles.some((role) => STAFF.includes(role) || role === 'MERCHANT'),
  );

export const coordinatorMembership = (profile: Profile) =>
  approved(profile).find((member) => member.roles.includes('COORDINATOR'));

/** "+919876543210" reads as "+91 98765 43210"; other numbers are left as stored. */
export const formatPhone = (value?: string) =>
  value && /^\+91\d{10}$/.test(value) ? `+91 ${value.slice(3, 8)} ${value.slice(8)}` : value;
