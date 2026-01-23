/**
 * Simplified technician data - just names.
 * Status is derived from Google Calendar events at runtime.
 *
 * To add/remove technicians: edit this array and redeploy.
 */
export const TECHNICIANS = [
  "Jose Garza",
  "Ricardo Ramiro",
  "Cesar Torre",
  "Javier Perez",
  "Ayme Guerrero",
  "Pedro Martinez",
] as const;

export type TechnicianName = (typeof TECHNICIANS)[number];

/**
 * Generate a deterministic avatar URL from technician name.
 * Uses UI Avatars service for consistency.
 */
export function getTechnicianAvatar(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=200`;
}

/**
 * Simple ref type for UI components that need name + avatar
 */
export interface TechnicianRef {
  name: string;
  avatar: string;
}

/**
 * Get all technicians as TechnicianRef for dropdowns/selectors
 */
export function getTechnicianRefs(): TechnicianRef[] {
  return TECHNICIANS.map((name) => ({
    name,
    avatar: getTechnicianAvatar(name),
  }));
}

/**
 * Lookup helper - checks if a name is a valid technician
 */
export function isValidTechnician(name: string): boolean {
  return TECHNICIANS.includes(name as TechnicianName);
}
