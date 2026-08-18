import React, { useState } from 'react';
import { X, Plus, Dumbbell, Clock, Sparkles } from 'lucide-react';
import { ExerciseCategory, ExerciseDefinition } from '../types/workout';

interface AddExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  dayNumber: number;
  dayTitle: string;
  onAddExercise: (dayNumber: number, exercise: ExerciseDefinition) => void;
}

const MUSCLE_GROUPS = [
  'Chest',
  'Shoulders',
  'Triceps',
  'Back',
  'Biceps',
  'Rear Delts',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Abs',
  'Forearms',
  'Full Body',
];

export const AddExerciseModal: React.FC<AddExerciseModalProps> = ({
  isOpen,
  onClose,
  dayNumber,
  dayTitle,
  onAddExercise,
}) => {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('Chest');
  const [category, setCategory] = useState<ExerciseCategory>('isolation');
  const [workSetsCount, setWorkSetsCount] = useState<number>(3);
  const [warmupSetsCount, setWarmupSetsCount] = useState<number>(0);
  const [repRange, setRepRange] = useState('8–12');
  const [restSeconds, setRestSeconds] = useState<number>(75);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleCategoryChange = (newCategory: ExerciseCategory) => {
    setCategory(newCategory);
    if (newCategory === 'compound') {
      setRestSeconds(150); // 2.5 min
    } else {
      setRestSeconds(75); // 1.25 min
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const targetSets =
      warmupSetsCount > 0
        ? `${warmupSetsCount} WU + ${workSetsCount}`
        : `${workSetsCount}`;

    const newExercise: ExerciseDefinition = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: name.trim(),
      muscleGroup,
      category,
      workSetsCount,
      warmupSetsCount,
      targetSets,
      repRange,
      restSeconds,
      notes: notes.trim() || undefined,
      isCustom: true,
    };

    onAddExercise(dayNumber, newExercise);
    onClose();
    // Reset form
    setName('');
    setNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-emerald-400" />
              Add Custom Exercise
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Adding to <strong className="text-zinc-200">Day {dayNumber}: {dayTitle}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Exercise Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Exercise Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Incline Dumbbell Hammer Curl"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors"
              autoFocus
            />
          </div>

          {/* Muscle Group & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Muscle Focus</label>
              <select
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
              >
                {MUSCLE_GROUPS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Exercise Category</label>
              <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('compound')}
                  className={`py-1.5 px-2 text-xs font-bold rounded-lg transition-colors ${
                    category === 'compound'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Compound
                </button>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('isolation')}
                  className={`py-1.5 px-2 text-xs font-bold rounded-lg transition-colors ${
                    category === 'isolation'
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Isolation
                </button>
              </div>
            </div>
          </div>

          {/* Sets & Reps Configuration */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Working Sets</label>
              <input
                type="number"
                min="1"
                max="10"
                value={workSetsCount}
                onChange={(e) => setWorkSetsCount(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Warmup Sets</label>
              <input
                type="number"
                min="0"
                max="5"
                value={warmupSetsCount}
                onChange={(e) => setWarmupSetsCount(parseInt(e.target.value, 10) || 0)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Rep Range</label>
              <input
                type="text"
                value={repRange}
                onChange={(e) => setRepRange(e.target.value)}
                placeholder="e.g. 8–12"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {/* Rest Timer Setting */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-semibold text-zinc-300">
              <label className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                Rest Timer Duration
              </label>
              <span className="font-mono text-emerald-400 font-bold">{restSeconds} seconds ({Math.floor(restSeconds / 60)}m {restSeconds % 60}s)</span>
            </div>
            <div className="flex items-center gap-2">
              {[45, 60, 75, 90, 120, 150, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setRestSeconds(sec)}
                  className={`flex-1 py-1.5 text-xs font-mono font-bold rounded-lg border transition-colors ${
                    restSeconds === sec
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Notes / Form Cues */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Notes / Form Cues (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Pause 1s at bottom, slow 3s eccentric"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-zinc-700 text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-xs font-black text-zinc-950 uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/10"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Exercise</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
