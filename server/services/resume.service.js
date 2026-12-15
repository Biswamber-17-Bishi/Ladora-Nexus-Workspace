import Resume from "../models/Resume.js";

/**
 * Create a new resume
 */
export const createResume = async (userId, resumeData) => {
  const resume = await Resume.create({
    user: userId,
    ...resumeData,
  });

  return resume;
};

/**
 * Get all resumes for a user
 */
export const getAllResumes = async (userId) => {
  return await Resume.find({ user: userId }).sort({
    updatedAt: -1,
  });
};

/**
 * Get a single resume
 */
export const getResumeById = async (resumeId, userId) => {
  return await Resume.findOne({
    _id: resumeId,
    user: userId,
  });
};

/**
 * Update a resume
 */
export const updateResume = async (
  resumeId,
  userId,
  updateData
) => {
  return await Resume.findOneAndUpdate(
    {
      _id: resumeId,
      user: userId,
    },
    updateData,
    {
      new: true,
      runValidators: true,
    }
  );
};

/**
 * Delete a resume
 */
export const deleteResume = async (
  resumeId,
  userId
) => {
  return await Resume.findOneAndDelete({
    _id: resumeId,
    user: userId,
  });
};