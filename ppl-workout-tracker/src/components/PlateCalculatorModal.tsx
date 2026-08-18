import React, { useState } from 'react';
import { X, Disc, Plus, Minus, RotateCcw } from 'lucide-react';
import { kgToLbs, lbsToKg } from '../utils/storage';

interface PlateCalculatorModalProps {
  initialWeightKg: number;
  unit: 'kg' | 'lbs';
  onClose: () => void;
}

interface PlateConfig {
  weight: number;
  color: string;
  borderColor: string;
  textColor: string;
  heightClass: string;
}

const KG_PLATES: PlateConfig[] = [
  { weight: 25, color: 'bg-red-600', borderColor: 'border-red-500', textColor: 'text-white', heightClass: 'h-24' },
  { weight: 20, color: 'bg-blue-600', borderColor: 'border-blue-500', textColor: 'text-white', heightClass: 'h-24' },
  { weight: 15, color: 'bg-amber-500', borderColor: 'border-amber-400', textColor: 'text-zinc-950', heightClass: 'h-20' },
  { weight: 10, color: 'bg-emerald-600', borderColor: 'border-emerald-500', textColor: 'text-white', heightClass: 'h-18' },
  { weight: 5, color: 'bg-zinc-100', borderColor: 'border-zinc-300', textColor: 'text-zinc-900', heightClass: 'h-14' },
  { weight: 2.5, color: 'bg-zinc-800', borderColor: 'border-zinc-600', textColor: 'text-zinc-200', heightClass: 'h-12' },
  { weight: 1.25, color: 'bg-zinc-600', borderColor: 'border-zinc-400', textColor: 'text-white', heightClass: 'h-10' },
];

const LBS_PLATES: PlateConfig[] = [
  { weight: 45, color: 'bg-blue-600', borderColor: 'border-blue-500', textColor: 'text-white', heightClass: 'h-24' },
  { weight: 35, color: 'bg-amber-500', borderColor: 'border-amber-400', textColor: 'text-zinc-950', heightClass: 'h-20' },
  { weight: 25, color: 'bg-emerald-600', borderColor: 'border-emerald-500', textColor: 'text-white', heightClass: 'h-18' },
  { weight: 10, color: 'bg-zinc-100', borderColor: 'border-zinc-300', textColor: 'text-zinc-900', heightClass: 'h-14' },
  { weight: 5, color: 'bg-zinc-800', borderColor: 'border-zinc-600', textColor: 'text-zinc-200', heightClass: 'h-12' },
  { weight: 2.5, color: 'bg-zinc-600', borderColor: 'border-zinc-400', textColor: 'text-white', heightClass: 'h-10' },
];

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  initialWeightKg,
  unit,
  onClose,
}) => {
  const defaultBarbell = unit === 'lbs' ? 45 : 20;
  const [barbellWeight, setBarbellWeight] = useState<number>(defaultBarbell);
  const [targetWeight, setTargetWeight] = useState<number>(
    unit === 'lbs' ? (initialWeightKg > 0 ? kgToLbs(initialWeightKg) : 135) : (initialWeightKg > 0 ? initialWeightKg : 60)
  );

  const availablePlates = unit === 'lbs' ? LBS_PLATES : KG_PLATES;

  // Calculate plates per side
  const weightPerSide = Math.max(0, (targetWeight - barbellWeight) / 2);
  let remaining = weightPerSide;
  const platesCount: { plate: PlateConfig; count: number }[] = [];

  availablePlates.forEach((p) => {
    if (remaining >= p.weight) {
      const count = Math.floor(remaining / p.weight);
      platesCount.push({ plate: p, count });
      remaining = Math.round((remaining - count * p.weight) * 100) / 100;
    }
  });

  const adjustWeight = (amount: number) => {
    setTargetWeight((prev) => Math.max(barbellWeight, Math.round((prev + amount) * 10) / 10));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-2xl border border-blue-500/20">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Barbell Plate Calculator</h3>
              <p className="text-xs text-zinc-400">Load per side configuration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Calculator Controls */}
        <div className="p-6 space-y-6">
          {/* Target Weight Display with Steppers */}
          <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 flex flex-col items-center space-y-3">
            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Target Load</div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => adjustWeight(-5)}
                className="p-2.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 rounded-xl transition-all"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="text-4xl font-black text-white font-mono tracking-tight">
                {targetWeight} <span className="text-lg text-emerald-400">{unit}</span>
              </div>
              <button
                onClick={() => adjustWeight(5)}
                className="p-2.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 rounded-xl transition-all"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {[unit === 'lbs' ? 135 : 60, unit === 'lbs' ? 185 : 80, unit === 'lbs' ? 225 : 100, unit === 'lbs' ? 315 : 140].map(
                (preset) => (
                  <button
                    key={preset}
                    onClick={() => setTargetWeight(preset)}
                    className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-lg text-xs font-mono font-bold transition-colors"
                  >
                    {preset} {unit}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Barbell Weight Toggle */}
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>Olympic Barbell:</span>
            <div className="flex gap-2">
              <button
                onClick={() => setBarbellWeight(unit === 'lbs' ? 45 : 20)}
                className={`px-3 py-1 rounded-lg font-mono font-bold transition-colors ${
                  barbellWeight === (unit === 'lbs' ? 45 : 20)
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {unit === 'lbs' ? '45 lbs' : '20 kg'} (Standard)
              </button>
              <button
                onClick={() => setBarbellWeight(unit === 'lbs' ? 35 : 15)}
                className={`px-3 py-1 rounded-lg font-mono font-bold transition-colors ${
                  barbellWeight === (unit === 'lbs' ? 35 : 15)
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {unit === 'lbs' ? '35 lbs' : '15 kg'} (Women's/Tech)
              </button>
            </div>
          </div>

          {/* Visual Barbell Graphic */}
          <div className="bg-zinc-950/80 p-5 rounded-2xl border border-zinc-800 flex flex-col items-center">
            <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-4">
              Per Side: <strong className="text-white font-mono text-sm">{weightPerSide} {unit}</strong>
            </div>

            <div className="relative w-full h-28 flex items-center justify-center overflow-x-auto">
              {/* Sleeve shaft */}
              <div className="w-full h-3 bg-zinc-600 rounded-full flex items-center justify-center relative">
                <div className="absolute left-8 h-12 w-4 bg-zinc-400 rounded-sm border-r-2 border-zinc-700" />
                {/* Stacked plates on one side */}
                <div className="flex items-center gap-1 pl-16">
                  {platesCount.map(({ plate, count }) =>
                    Array.from({ length: count }).map((_, i) => (
                      <div
                        key={`${plate.weight}-${i}`}
                        className={`w-5 rounded-md ${plate.color} ${plate.borderColor} ${plate.heightClass} border flex items-center justify-center shadow-lg transform transition-transform hover:scale-105`}
                        title={`${plate.weight} ${unit}`}
                      >
                        <span className={`text-[9px] font-black -rotate-90 font-mono ${plate.textColor}`}>
                          {plate.weight}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Remaining remainder if not exact */}
            {remaining > 0 && (
              <p className="text-xs text-amber-400/90 font-medium mt-3">
                ⚠️ Remaining {remaining * 2} {unit} cannot be loaded with available plates.
              </p>
            )}
          </div>

          {/* Breakdown Summary Chips */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Plates needed on EACH side:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {platesCount.map(({ plate, count }) => (
                <div
                  key={plate.weight}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900 border border-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${plate.color}`} />
                    <span className="text-xs font-bold text-white font-mono">
                      {plate.weight} {unit}
                    </span>
                  </div>
                  <span className="text-xs font-black font-mono px-2 py-0.5 rounded-md bg-zinc-800 text-emerald-400">
                    × {count}
                  </span>
                </div>
              ))}
              {platesCount.length === 0 && (
                <div className="col-span-full text-center text-xs text-zinc-500 py-2">
                  Barbell only (no plates needed).
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
