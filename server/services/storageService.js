const fs = require('fs');
const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadImage = async (file) => {
  if (!file) {
    return { url: '', publicId: '' };
  }

  if (isCloudinaryConfigured()) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'lostlink',
        resource_type: 'image',
        transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
      });
      // Remove temporary local file after uploading to Cloudinary
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return {
        url: result.secure_url,
        publicId: result.public_id,
      };
    } catch (err) {
      // If Cloudinary fails at runtime, keep local copy as safe fallback
      console.warn('Cloudinary upload failed, falling back to local storage:', err.message);
    }
  }

  const relativeUrl = `/uploads/${path.basename(file.path)}`;
  return {
    url: relativeUrl,
    publicId: '',
  };
};

const deleteImage = async (imageUrl, publicId) => {
  if (publicId && isCloudinaryConfigured()) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.warn('Failed to delete image from Cloudinary:', err.message);
    }
    return;
  }

  if (imageUrl && imageUrl.startsWith('/uploads/') && !imageUrl.startsWith('/uploads/seed/')) {
    const filePath = path.join(__dirname, '..', imageUrl.replace(/^\/+/, ''));
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.warn('Failed to delete local image file:', err.message);
      }
    }
  }
};

module.exports = {
  uploadImage,
  deleteImage,
};
