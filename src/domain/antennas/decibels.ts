/** Power ratios and levels in decibels. */

export const toDb = (ratio: number): number => 10 * Math.log10(ratio)

export const fromDb = (db: number): number => 10 ** (db / 10)

export const wattsToDbw = (watts: number): number => toDb(watts)

export const wattsToDbm = (watts: number): number => toDb(watts) + 30

export const dbmToWatts = (dbm: number): number => fromDb(dbm - 30)
