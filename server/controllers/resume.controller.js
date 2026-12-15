import {
  createResume,
  getAllResumes,
  getResumeById,
  updateResume,
  deleteResume,
} from "../services/resume.service.js";

/**
 * Create Resume
 * POST /api/resume
 */
export const createResumeController = async (req, res) => {
  try {
    const resume = await createResume(req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: "Resume created successfully.",
      resume,
    });
  } catch (error) {
    console.error("Create Resume Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create resume.",
    });
  }
};

/**
 * Get All Resumes
 * GET /api/resume
 */
export const getAllResumesController = async (req, res) => {
  try {
    const resumes = await getAllResumes(req.user.id);

    res.status(200).json({
      success: true,
      resumes,
    });
  } catch (error) {
    console.error("Get Resumes Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch resumes.",
    });
  }
};

/**
 * Get Single Resume
 * GET /api/resume/:id
 */
export const getResumeController = async (req, res) => {
  try {
    const resume = await getResumeById(req.params.id, req.user.id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    res.status(200).json({
      success: true,
      resume,
    });
  } catch (error) {
    console.error("Get Resume Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch resume.",
    });
  }
};

/**
 * Update Resume
 * PUT /api/resume/:id
 */
export const updateResumeController = async (req, res) => {
  try {
    const resume = await updateResume(
      req.params.id,
      req.user.id,
      req.body
    );

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Resume updated successfully.",
      resume,
    });
  } catch (error) {
    console.error("Update Resume Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update resume.",
    });
  }
};

/**
 * Delete Resume
 * DELETE /api/resume/:id
 */
export const deleteResumeController = async (req, res) => {
  try {
    const resume = await deleteResume(req.params.id, req.user.id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Resume deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Resume Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete resume.",
    });
  }
};