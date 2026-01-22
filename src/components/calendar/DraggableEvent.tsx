/**
 * DraggableEvent Component
 *
 * Hook-based draggable functionality for calendar events.
 * Returns props to apply directly to the event element.
 */

import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

interface DraggableEventProps {
  event: GoogleCalendarEvent;
  children: React.ReactNode;
  /** Optional custom drag data */
  data?: Record<string, unknown>;
  /** Whether dragging is disabled */
  disabled?: boolean;
  /** Additional styles for the event (positioning) */
  style?: React.CSSProperties;
  /** Additional class names */
  className?: string;
  /** Click handler */
  onClick?: (e: React.MouseEvent) => void;
  /** Title for tooltip */
  title?: string;
}

/**
 * Makes an event card draggable - applies drag directly to the event element
 */
export function DraggableEvent({
  event,
  children,
  data,
  disabled = false,
  style: externalStyle = {},
  className = '',
  onClick,
  title,
}: DraggableEventProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: event.id,
    data: {
      type: 'event',
      event,
      ...data,
    },
    disabled,
  });

  // Merge external styles with drag styles
  // Use visibility:hidden when dragging so DragOverlay shows cleanly
  const style: React.CSSProperties = {
    ...externalStyle,
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0 : 1,
    visibility: isDragging ? 'hidden' : 'visible',
    cursor: disabled ? 'default' : isDragging ? 'grabbing' : 'grab',
    touchAction: 'none',
    willChange: isDragging ? 'transform' : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={className}
      title={title}
      onClick={onClick}
      {...listeners}
      {...attributes}
    >
      {children}
    </div>
  );
}

/**
 * Hook to get draggable props for custom event rendering
 */
export function useDraggableEvent(
  event: GoogleCalendarEvent,
  options?: {
    data?: Record<string, unknown>;
    disabled?: boolean;
  }
) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: event.id,
    data: {
      type: 'event',
      event,
      ...options?.data,
    },
    disabled: options?.disabled,
  });

  const dragStyle: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0 : 1,
    visibility: isDragging ? 'hidden' : 'visible',
    cursor: options?.disabled ? 'default' : isDragging ? 'grabbing' : 'grab',
    touchAction: 'none',
    willChange: isDragging ? 'transform' : 'auto',
  };

  return {
    ref: setNodeRef,
    style: dragStyle,
    isDragging,
    ...listeners,
    ...attributes,
  };
}

export default DraggableEvent;
