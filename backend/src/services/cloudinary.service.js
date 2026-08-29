const cloudinary = require('cloudinary').v2;

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

exports.uploadResumeBuffer = (buffer, userId, resumeId, ext) => {
  const publicId = `resumes/${userId}/${resumeId}.${ext}`;

  if (!process.env.CLOUDINARY_API_KEY) {
    return Promise.resolve({
      url: `https://res.cloudinary.com/resumock/raw/upload/${publicId}`,
      publicId,
    });
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { public_id: publicId, resource_type: 'raw' },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
};

exports.deleteResumeFile = async (publicId) => {
  if (!publicId || !process.env.CLOUDINARY_API_KEY) return;
  return cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
};
