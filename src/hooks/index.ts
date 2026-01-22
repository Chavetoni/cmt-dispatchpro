/**
 * Hooks
 *
 * Barrel export for custom React hooks.
 */

export { useGoogleCalendar } from './useGoogleCalendar';
export { useCalendarSync } from './useCalendarSync';
export { useDebounce } from './useDebounce';
export { useProjectHydration } from './useProjectHydration';
export { useDynamicDateRange } from './useDynamicDateRange';
export { useProjectCalendarSync } from './useProjectCalendarSync';
export { useProjectStatusReconciliation } from './useProjectStatusReconciliation';
export { useToast } from '@/contexts/ToastContext';
export {
  useTechnicianAssignments,
  getTechnicianAssignment,
  getAvailableTechnicians,
  toTechnicianRef,
  type TechnicianStatus,
  type TechnicianAssignment,
  type TodayEvent,
} from './useTechnicianAssignments';
