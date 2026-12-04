import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

const PG_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class RequestCreditQuoteDto {
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  serviceCatalogId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(480)
  expectedDurationMinutes!: number;
}
