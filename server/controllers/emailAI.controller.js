import { generateEmail } from "../services/emailAI.service.js";

/**
 * Generate AI Email
 * POST /api/email/generate
 */
export const generateEmailController = async (req, res) => {
  try {
    const {
      recipient,
      purpose,
      context,
      tone,
      language,
    } = req.body;

    // Purpose is the minimum required field
    if (!purpose || !purpose.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email purpose is required.",
      });
    }

    const generatedEmail = await generateEmail({
      recipient: recipient?.trim() || "",
      purpose: purpose.trim(),
      context: context?.trim() || "",
      tone: tone?.trim() || "Professional",
      language,
    });

    // ==========================
    // Extract Subject
    // ==========================
    const subjectMatch = generatedEmail.match(
      /SUBJECT:\s*(.*?)(?:\r?\n|$)/i
    );

    const subject = subjectMatch
      ? subjectMatch[1].trim()
      : "";

    // ==========================
    // Extract Body
    // ==========================
    const bodyMatch = generatedEmail.match(
      /BODY:\s*([\s\S]*)/i
    );

    const body = bodyMatch
      ? bodyMatch[1].trim()
      : generatedEmail;

    return res.status(200).json({
      success: true,
      message: "Email generated successfully.",
      email: {
        subject,
        body,
      },
    });
  } catch (error) {
    console.error(
      "Email AI Controller Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to generate email.",
    });
  }
};