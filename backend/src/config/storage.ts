import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from './env';

if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadedFileResult {
  fileUrl: string;
  storageKey: string;
  provider: 'cloudinary' | 's3';
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  mimeType: string,
  originalName: string
): Promise<UploadedFileResult> {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary credentials are not configured in environment variables');
  }

  const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
        filename_override: originalName,
      },
      (error, res) => {
        if (error || !res) return reject(error || new Error('Upload failed'));
        resolve(res);
      }
    );
    stream.end(buffer);
  });

  return {
    fileUrl: result.secure_url,
    storageKey: result.public_id,
    provider: 'cloudinary',
  };
}
