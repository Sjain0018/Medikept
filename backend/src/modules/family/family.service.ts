import { FamilyLink } from '../../models/FamilyLink.model';
import { IUser } from '../../models/User.model';
import { ApiError } from '../../utils/ApiError';
import { generateInviteCode } from '../../utils/crypto';

export async function createFamilyInvite(
  user: IUser,
  input: {
    initiatorRole: 'caregiver' | 'patient';
    relationshipLabel: string;
    permissions?: {
      canManageMedicines: boolean;
      canViewRecords: boolean;
      canGenerateShareLinks: boolean;
    };
  }
) {
  const inviteCode = generateInviteCode(8);
  const inviteExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const link = await FamilyLink.create({
    initiatedBy: user._id,
    initiatorRole: input.initiatorRole,
    caregiverId: input.initiatorRole === 'caregiver' ? user._id : undefined,
    patientId: input.initiatorRole === 'patient' ? user._id : undefined,
    inviteCode,
    inviteExpiresAt,
    status: 'pending',
    relationshipLabel: input.relationshipLabel,
    permissions: input.permissions ?? {
      canManageMedicines: true,
      canViewRecords: true,
      canGenerateShareLinks: true,
    },
  });

  return {
    linkId: String(link._id),
    inviteCode: link.inviteCode,
    qrPayload: JSON.stringify({ type: 'FAMILY_LINK_INVITE', inviteCode: link.inviteCode }),
    expiresAt: link.inviteExpiresAt,
  };
}

export async function acceptFamilyInvite(user: IUser, inviteCode: string) {
  const link = await FamilyLink.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
  if (!link || link.status !== 'pending') {
    throw new ApiError(404, 'Invite code is invalid or already used');
  }

  if (link.inviteExpiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'Invite code has expired. Ask your family member for a new code.');
  }

  if (String(link.initiatedBy) === String(user._id)) {
    throw new ApiError(400, 'You cannot redeem your own invite code');
  }

  if (link.initiatorRole === 'caregiver') {
    link.patientId = user._id;
  } else {
    link.caregiverId = user._id;
  }

  const existingActive = await FamilyLink.findOne({
    caregiverId: link.caregiverId,
    patientId: link.patientId,
    status: 'active',
  });
  if (existingActive) {
    throw new ApiError(409, 'This family member is already linked');
  }

  link.status = 'active';
  link.linkedAt = new Date();
  await link.save();

  return link;
}

export async function listFamilyMembers(userId: string) {
  const links = await FamilyLink.find({
    $or: [{ caregiverId: userId }, { patientId: userId }],
    status: 'active',
  })
    .populate('caregiverId', 'name phone email preferences medicalProfile')
    .populate('patientId', 'name phone email preferences medicalProfile')
    .sort({ linkedAt: -1 });

  const patients = links
    .filter((l) => l.caregiverId && String((l.caregiverId as unknown as { _id: string })._id) === userId)
    .map((l) => ({
      linkId: String(l._id),
      relationshipLabel: l.relationshipLabel,
      permissions: l.permissions,
      linkedAt: l.linkedAt,
      patient: l.patientId,
    }));

  const caregivers = links
    .filter((l) => l.patientId && String((l.patientId as unknown as { _id: string })._id) === userId)
    .map((l) => ({
      linkId: String(l._id),
      relationshipLabel: l.relationshipLabel,
      permissions: l.permissions,
      linkedAt: l.linkedAt,
      caregiver: l.caregiverId,
    }));

  return { patients, caregivers };
}

export async function revokeFamilyLink(userId: string, linkId: string) {
  const link = await FamilyLink.findOne({
    _id: linkId,
    $or: [{ caregiverId: userId }, { patientId: userId }],
    status: { $ne: 'revoked' },
  });
  if (!link) throw new ApiError(404, 'Family link not found');

  link.status = 'revoked';
  await link.save();
  return { message: 'Family link removed' };
}
