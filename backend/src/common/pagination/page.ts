import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class PageQuery {
  /** uuid of the last row of the previous page */
  @IsOptional() @IsUUID()
  cursor?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit: number = 20;

  @IsOptional() @IsString() @MaxLength(100)
  search?: string;
}

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

/** Prisma arguments for one page; it asks for one extra row to learn whether there is more. */
export const pageArgs = ({ cursor, limit }: PageQuery) => ({
  take: limit + 1,
  ...(cursor ? { cursor: { uuid: cursor }, skip: 1 } : {}),
});

export function toPage<R extends { uuid: string }, T>(rows: R[], { limit }: PageQuery, map: (row: R) => T): Page<T> {
  const data = rows.slice(0, limit);
  return { data: data.map(map), nextCursor: rows.length > limit ? data[data.length - 1].uuid : null };
}
