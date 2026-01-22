/**
 * DroppableTimeSlot Component
 *
 * Creates a droppable zone for a specific time slot in the calendar.
 * Events can be dropped here to reschedule them.
 */

import React from 'react';
import { useDroppable } from '@dnd-kit/core';

interface DroppableTimeSlotProps {
  /** Day index (0 = Sunday, 1 = Monday, etc.) */
  dayIndex: number;
  /** Hour (0-23) */
  hour: number;
  /** Quarter hour (0-3 for :00, :15, :30, :45) */
  quarter: number;
  /** Optional technician name for Gantt view */
  techName?: string;
  /** Height of the slot */
  height?: number;
  /** Children to render inside */
  children?: React.ReactNode;
}

/**
 * Parse a slot ID back to its components
 */
export function parseSlotId(id: string): {
  dayIndex: number;
  hour: number;
  quarter: number;
  techName?: string;
} | null {
  // Format: "slot-{dayIndex}-{hour}-{quarter}" or "gantt-{techName}-{dayIndex}-{hour}-{quarter}"
  // Note: techName may contain spaces/special chars, so we need to handle that
  const parts = id.split('-');

  if (parts[0] === 'slot' && parts.length === 4) {
    return {
      dayIndex: parseInt(parts[1], 10),
      hour: parseInt(parts[2], 10),
      quarter: parseInt(parts[3], 10),
    };
  }

  // For gantt slots, techName is URL encoded and may contain encoded characters
  // Format: gantt-{encodedTechName}-{dayIndex}-{hour}-{quarter}
  if (parts[0] === 'gantt' && parts.length >= 5) {
    // Last 3 parts are always dayIndex, hour, quarter
    const quarter = parseInt(parts[parts.length - 1], 10);
    const hour = parseInt(parts[parts.length - 2], 10);
    const dayIndex = parseInt(parts[parts.length - 3], 10);
    // Everything between 'gantt-' and the last 3 parts is the techName
    const techNameParts = parts.slice(1, parts.length - 3);
    const techName = decodeURIComponent(techNameParts.join('-'));

    return {
      techName,
      dayIndex,
      hour,
      quarter,
    };
  }

  return null;
}

/**
 * Convert slot info to a Date object
 */
export function slotToDateTime(
  weekStart: Date,
  dayIndex: number,
  hour: number,
  quarter: number
): Date {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + dayIndex);
  date.setHours(hour, quarter * 15, 0, 0);
  return date;
}

/**
 * Droppable time slot for calendar drag-and-drop
 */
export function DroppableTimeSlot({
  dayIndex,
  hour,
  quarter,
  techName,
  height = 15,
  children,
}: DroppableTimeSlotProps) {
  // Build slot ID based on whether it's calendar or gantt
  // Encode techName to handle spaces and special characters
  const id = techName
    ? `gantt-${encodeURIComponent(techName)}-${dayIndex}-${hour}-${quarter}`
    : `slot-${dayIndex}-${hour}-${quarter}`;

  const { setNodeRef, isOver, active } = useDroppable({
    id,
    data: {
      type: 'slot',
      dayIndex,
      hour,
      quarter,
      techName,
    },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ height }}
      className={`transition-colors ${
        isOver && active ? 'bg-brand-orange/20' : ''
      }`}
    >
      {children}
    </div>
  );
}

export default DroppableTimeSlot;
