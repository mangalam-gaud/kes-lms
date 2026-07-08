import { InstituteRepository } from './institute.repository';
import { prisma } from '../../config/database';
import { UpdateInstituteInput } from './institute.validator';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';

export class InstituteService {
  private repository = new InstituteRepository();

  async get() {
    let institute = await this.repository.getInstitute();
    if (!institute) {
      institute = await this.repository.createInstitute({
        name: 'My Institute',
        code: 'INST001',
      });
    }
    return institute;
  }

  async update(data: UpdateInstituteInput, userId?: string, ipAddress?: string) {
    const institute = await this.repository.getInstitute();
    if (!institute) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Institute not found');
    }

    const updated = await this.repository.update(institute.id, data);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'INSTITUTE_UPDATED',
        entityId: institute.id,
        ipAddress,
        details: { changes: data },
      },
    });

    return updated;
  }
}
