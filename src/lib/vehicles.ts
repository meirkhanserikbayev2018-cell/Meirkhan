import type { VehicleType } from "@prisma/client";

export type VehicleSpec = {
  type: VehicleType;
  label: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  note: string;
};

export const VEHICLES: VehicleSpec[] = [
  {
    type: "GAZELLE",
    label: "Легковой / Газель",
    maxWeightKg: 1500,
    maxVolumeM3: 9,
    note: "до 1,5 т и 9 м³, ручная разгрузка",
  },
  {
    type: "FLATBED",
    label: "Бортовой грузовик",
    maxWeightKg: 10000,
    maxVolumeM3: 36,
    note: "до 10 т и 36 м³, длинномеры до 6 м",
  },
  {
    type: "MANIPULATOR",
    label: "Манипулятор",
    maxWeightKg: 10000,
    maxVolumeM3: 30,
    note: "до 10 т, с краном — для паллет и тяжёлых позиций",
  },
];

export const VEHICLE_LABELS: Record<VehicleType, string> = Object.fromEntries(
  VEHICLES.map((v) => [v.type, v.label]),
) as Record<VehicleType, string>;

export type VehicleHint = {
  recommended: VehicleType;
  reason: string;
  /** Груз не помещается в одну машину — потребуется несколько рейсов */
  multipleTrips: boolean;
};

/**
 * Подсказка по транспорту исходя из общего веса/объёма.
 * needsCrane — в заказе есть паллеты или единицы тяжелее 100 кг (ручная разгрузка невозможна).
 */
export function recommendVehicle(weightKg: number, volumeM3: number, needsCrane = false): VehicleHint {
  const [gazelle, flatbed, manipulator] = VEHICLES;
  if (needsCrane) {
    return {
      recommended: "MANIPULATOR",
      reason: "В заказе есть паллеты или тяжёлые позиции — нужна разгрузка краном",
      multipleTrips: weightKg > manipulator.maxWeightKg || volumeM3 > manipulator.maxVolumeM3,
    };
  }
  if (weightKg <= gazelle.maxWeightKg && volumeM3 <= gazelle.maxVolumeM3) {
    return { recommended: "GAZELLE", reason: "Груз помещается в газель", multipleTrips: false };
  }
  return {
    recommended: "FLATBED",
    reason: "Вес или объём превышает возможности газели",
    multipleTrips: weightKg > flatbed.maxWeightKg || volumeM3 > flatbed.maxVolumeM3,
  };
}

export function fitsVehicle(type: VehicleType, weightKg: number, volumeM3: number): boolean {
  const v = VEHICLES.find((x) => x.type === type)!;
  return weightKg <= v.maxWeightKg && volumeM3 <= v.maxVolumeM3;
}

/** Паллеты или одна «кратная» единица тяжелее 100 кг — вручную не разгрузить */
export function needsCrane(lines: { unit: string; stepQuantity: number; weightKg: number }[]): boolean {
  return lines.some((l) => l.unit === "PALLET" || l.stepQuantity * l.weightKg > 100);
}
