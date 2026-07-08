import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';

export class InstituteRepository {
  async getInstitute() {
    return prisma.institute.findFirst();
  }

  async update(id: string, data: Prisma.InstituteUpdateInput) {
    return prisma.institute.update({ where: { id }, data });
  }

  async createInstitute(data: Prisma.InstituteCreateInput) {
    return prisma.institute.create({ data });
  }
}
