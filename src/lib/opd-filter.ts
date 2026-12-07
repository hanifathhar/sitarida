import { Prisma } from "@prisma/client";

/**
 * Filter OPD yang aktif pada tahun anggaran tertentu:
 * - isActive = true
 * - tahunMulai IS NULL atau tahunMulai <= tahunAnggaran
 * - tahunSelesai IS NULL atau tahunSelesai >= tahunAnggaran
 */
export function buildActiveOpdWhere(
  tahunAnggaran?: number | null,
  extra?: Prisma.OpdWhereInput
): Prisma.OpdWhereInput {
  const conditions: Prisma.OpdWhereInput[] = [{ isActive: true }];

  if (tahunAnggaran && Number.isFinite(tahunAnggaran)) {
    conditions.push(
      { OR: [{ tahunMulai: null }, { tahunMulai: { lte: tahunAnggaran } }] },
      { OR: [{ tahunSelesai: null }, { tahunSelesai: { gte: tahunAnggaran } }] }
    );
  }

  if (extra && Object.keys(extra).length > 0) {
    conditions.push(extra);
  }

  return conditions.length === 1 ? conditions[0] : { AND: conditions };
}
