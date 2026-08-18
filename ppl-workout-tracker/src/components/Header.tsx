import React from 'react';
import { Dumbbell, Trophy, Disc, Calendar, Settings2, Sparkles } from 'lucide-react';
import { PPL_WORKOUT_PLAN } from '../data/plan';

interface HeaderProps {
  selectedDayNumber: number;
  onSelectDay: (day: number) => void;
  unit: 'kg' | 'lbs';
  onToggleUnit: () => void;
  onOpenPlateCalc: () => void;
  onOpenCalendar: () => void;
  onFinishWorkout: () => void;
  isRestDay: boolean;
  activeSetsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  selectedDayNumber,
  onSelectDay,
  unit,
  onToggleUnit,
  onOpenPlateCalc,
  onOpenCalendar,
  onFinishWorkout,
  isRestDay,
  activeSetsCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Title (Strictly one text element) */}
        <span className="text-base font-black tracking-wider text-white uppercase shrink-0 flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-emerald-400" />
          PPL TRACKER
        </span>

        {/* Zone 2: Navigation Links (Day 1-7 Tabs, single-line with responsive handling) */}
        <nav aria-label="Day selection" className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
          {PPL_WORKOUT_PLAN.map((day) => {
            const isSelected = selectedDayNumber === day.dayNumber;
            const isRest = day.isRestDay;
            return (
              <button
                key={day.dayNumber}
                onClick={() => onSelectDay(day.dayNumber)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                  isSelected
                    ? isRest
                      ? 'bg-teal-500 text-zinc-950 shadow-sm'
                      : 'bg-emerald-500 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                {isRest ? 'Rest Day' : `Day ${day.dayNumber}`}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Calendar & Workout History Button */}
          <button
            onClick={onOpenCalendar}
            className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-emerald-400 rounded-xl transition-colors"
            title="Workout Calendar & History Tracker"
          >
            <Calendar className="w-4 h-4" />
          </button>

          {/* Unit Switcher */}
          <button
            onClick={onToggleUnit}
            className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono font-bold text-zinc-300 rounded-xl transition-colors whitespace-nowrap"
            title="Toggle unit between KG and LBS"
          >
            {unit.toUpperCase()}
          </button>

          {/* Plate Calculator Button */}
          <button
            onClick={onOpenPlateCalc}
            className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl transition-colors"
            title="Barbell Plate Calculator"
          >
            <Disc className="w-4 h-4" />
          </button>

          {/* Finish / Log Workout Action */}
          {!isRestDay && (
            <button
              onClick={onFinishWorkout}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeSetsCount > 0
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-500/10'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Finish</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
