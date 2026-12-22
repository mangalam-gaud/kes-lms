import { Request, Response, NextFunction } from 'express';
import { ProfileService } from './profile.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { AppError } from '../../middleware/errorHandler';

const profileService = new ProfileService();

export class ProfileController {
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await profileService.getProfile(req.user!.id);
      res.json(successResponse(data, 'Profile fetched successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await profileService.updateProfile(req.user!.id, req.body);
      res.json(successResponse(data, 'Profile updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async uploadPhoto(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Photo file is required');
      }
      const data = await profileService.uploadPhoto(req.user!.id, req.file.filename);
      res.json(successResponse(data, 'Profile photo updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deletePhoto(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await profileService.deletePhoto(req.user!.id);
      res.json(successResponse(data, 'Profile photo removed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getPermissions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = profileService.getPermissions(req.user!.role);
      res.json(successResponse(data, 'Permissions fetched successfully'));
    } catch (error) {
      next(error);
    }
  }
}
