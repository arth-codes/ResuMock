const cloudinary = require('cloudinary').v2;

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Uploads a raw resume file buffer to Cloudinary using a generated UUID public ID
 */
exports.uploadResumeBuffer = (buffer, userId, resumeId, ext) => {
  const publicId = `resumes/${userId}/${resumeId}.${ext}`;

  // # Fallback placeholder URL if Cloudinary API keys are not yet configured in .env
  if (!process.env.CLOUDINARY_API_KEY) {
    return Promise.resolve({
      url: `https://res.cloudinary.com/resumock/raw/upload/${publicId}`,
      publicId,
    });
  }

  return new Promise((resolve, reject) => {
    // # Public ID incorporates userId & generated UUID to isolate user files and prevent collisions
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'raw', // Uses 'raw' for non-image binary files like PDF/DOCX
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
};

/**
 * Deletes a file from Cloudinary by its public ID
 */
exports.deleteResumeFile = async (publicId) => {
  if (!publicId || !process.env.CLOUDINARY_API_KEY) return;
  // # Must specify resource_type 'raw' to match how file was stored
  return cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
};
