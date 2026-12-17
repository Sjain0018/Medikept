import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as familyService from './family.service';

export const createInvite = asyncHandler(async (req: Request, res: Response) => {
  const data = await familyService.createFamilyInvite(req.user!, req.body);
  res.status(201).json({ success: true, data });
});

export const acceptInvite = asyncHandler(async (req: Request, res: Response) => {
  const data = await familyService.acceptFamilyInvite(req.user!, req.body.inviteCode);
  res.json({ success: true, data });
});

export const listMembers = asyncHandler(async (req: Request, res: Response) => {
  const data = await familyService.listFamilyMembers(String(req.user!._id));
  res.json({ success: true, data });
});

export const revokeLink = asyncHandler(async (req: Request, res: Response) => {
  const data = await familyService.revokeFamilyLink(String(req.user!._id), String(req.params.linkId));
  res.json({ success: true, data });
});
