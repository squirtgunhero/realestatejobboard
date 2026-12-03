/** The first row of a result, or undefined: `await db.select()...limit(1).then(first)`. */
export const first = <T>(rows: T[]): T | undefined => rows[0];
