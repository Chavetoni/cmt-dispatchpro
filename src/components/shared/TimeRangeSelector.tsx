/**
 * TimeRangeSelector Component
 *
 * Segmented time picker with Hour, Minute, and AM/PM selects.
 * Much easier to navigate than a single 96-option dropdown.
 */

import React, { useMemo, useCallback } from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import { calculateDuration, validateTimeRange, parse24hTo12h, format12hTo24h } from '@/utils/timeUtils';

interface TimeRangeSelectorProps {
  /** Start time in "HH:MM" format (24-hour) */
  startTime: string;
  /** End time in "HH:MM" format (24-hour) */
  endTime: string;
  /** Callback when start time changes */
  onStartTimeChange: (time: string) => void;
  /** Callback when end time changes */
  onEndTimeChange: (time: string) => void;
  /** Whether to show validation errors */
  showValidation?: boolean;
  /** Whether the selector is disabled */
  disabled?: boolean;
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 15, 30, 45];
const PERIODS: ('AM' | 'PM')[] = ['AM', 'PM'];

interface TimePickerProps {
  value: string; // HH:MM format
  onChange: (time: string) => void;
  disabled?: boolean;
  hasError?: boolean;
}

function TimePicker({ value, onChange, disabled, hasError }: TimePickerProps) {
  // Parse the 24h time into 12h components
  const { hour, minute, period } = useMemo(() => parse24hTo12h(value), [value]);

  // Find the nearest valid minute (in case value has non-standard minutes)
  const nearestMinute = useMemo(() => {
    const validMinutes = [0, 15, 30, 45];
    return validMinutes.reduce((prev, curr) =>
      Math.abs(curr - minute) < Math.abs(prev - minute) ? curr : prev
    );
  }, [minute]);

  const handleHourChange = useCallback((newHour: number) => {
    const time24 = format12hTo24h(newHour, nearestMinute, period);
    onChange(time24);
  }, [nearestMinute, period, onChange]);

  const handleMinuteChange = useCallback((newMinute: number) => {
    const time24 = format12hTo24h(hour, newMinute, period);
    onChange(time24);
  }, [hour, period, onChange]);

  const handlePeriodChange = useCallback((newPeriod: 'AM' | 'PM') => {
    const time24 = format12hTo24h(hour, nearestMinute, newPeriod);
    onChange(time24);
  }, [hour, nearestMinute, onChange]);

  const baseSelectClass = `
    dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-lg px-2 py-2 text-sm text-center
    focus:outline-none focus:border-brand-orange/50 transition-colors
    appearance-none cursor-pointer
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  const borderClass = hasError ? 'border-red-500/50' : 'dark:border-white/10 border-slate-200';

  return (
    <div className="flex items-center gap-1">
      {/* Hour Select */}
      <select
        value={hour}
        onChange={(e) => handleHourChange(Number(e.target.value))}
        disabled={disabled}
        className={`${baseSelectClass} ${borderClass} w-14`}
      >
        {HOURS.map((h) => (
          <option key={h} value={h} className="dark:bg-zinc-900 bg-white dark:text-white text-slate-900">
            {h}
          </option>
        ))}
      </select>

      <span className="dark:text-zinc-400 text-slate-500 font-bold">:</span>

      {/* Minute Select */}
      <select
        value={nearestMinute}
        onChange={(e) => handleMinuteChange(Number(e.target.value))}
        disabled={disabled}
        className={`${baseSelectClass} ${borderClass} w-14`}
      >
        {MINUTES.map((m) => (
          <option key={m} value={m} className="dark:bg-zinc-900 bg-white dark:text-white text-slate-900">
            {String(m).padStart(2, '0')}
          </option>
        ))}
      </select>

      {/* Period Select */}
      <select
        value={period}
        onChange={(e) => handlePeriodChange(e.target.value as 'AM' | 'PM')}
        disabled={disabled}
        className={`${baseSelectClass} ${borderClass} w-16`}
      >
        {PERIODS.map((p) => (
          <option key={p} value={p} className="dark:bg-zinc-900 bg-white dark:text-white text-slate-900">
            {p}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TimeRangeSelector({
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  showValidation = true,
  disabled = false,
}: TimeRangeSelectorProps) {
  // Calculate duration and validation
  const duration = useMemo(() => calculateDuration(startTime, endTime), [startTime, endTime]);
  const isValid = useMemo(() => validateTimeRange(startTime, endTime), [startTime, endTime]);

  return (
    <div className={`${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="grid grid-cols-2 gap-4">
        {/* Start Time */}
        <div>
          <label className="block text-[10px] dark:text-zinc-500 text-slate-500 mb-1.5 uppercase tracking-wider">
            Start Time
          </label>
          <TimePicker
            value={startTime}
            onChange={onStartTimeChange}
            disabled={disabled}
          />
        </div>

        {/* End Time */}
        <div>
          <label className="block text-[10px] dark:text-zinc-500 text-slate-500 mb-1.5 uppercase tracking-wider">
            End Time
          </label>
          <TimePicker
            value={endTime}
            onChange={onEndTimeChange}
            disabled={disabled}
            hasError={!isValid && showValidation}
          />
        </div>
      </div>

      {/* Duration Feedback */}
      <div className="mt-2 flex items-center gap-1.5">
        {isValid ? (
          <>
            <Clock size={12} className="text-green-500" />
            <span className="text-[10px] text-green-500">
              Duration: {duration}
            </span>
          </>
        ) : showValidation ? (
          <>
            <AlertCircle size={12} className="text-red-400" />
            <span className="text-[10px] text-red-400">
              End time must be after start time
            </span>
          </>
        ) : (
          <>
            <Clock size={12} className="dark:text-zinc-500 text-slate-500" />
            <span className="text-[10px] dark:text-zinc-500 text-slate-500">
              Duration: --
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export default TimeRangeSelector;
