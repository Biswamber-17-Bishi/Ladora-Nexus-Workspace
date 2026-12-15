import Translation from "../models/Translation.js";
import { translateText } from "../services/translator.service.js";

export const translate = async (req, res) => {
  try {
    const {
      text,
      sourceLanguage = "auto",
      targetLanguage,
      save = true,
    } = req.body;

    if (!text || !targetLanguage) {
      return res.status(400).json({
        success: false,
        message: "Text and target language are required.",
      });
    }

    const translatedText = await translateText(
      text,
      sourceLanguage,
      targetLanguage
    );

    // Some modules (e.g. dataset answers) use this endpoint internally and
    // should not clutter the user's translation history.
    if (!save) {
      return res.status(200).json({
        success: true,
        translation: {
          sourceLanguage,
          targetLanguage,
          originalText: text,
          translatedText,
        },
      });
    }

    const translation = await Translation.create({
      user: req.user._id,
      sourceLanguage,
      targetLanguage,
      originalText: text,
      translatedText,
    });

    res.status(200).json({
      success: true,
      translation,
    });
  } catch (error) {
    console.error("Translation Error:", error);

    res.status(500).json({
      success: false,
      message: "Translation failed.",
    });
  }
};

export const getTranslationHistory = async (req, res) => {
  try {
    const history = await Translation.find({
      user: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      history,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch translation history.",
    });
  }
};

export const deleteTranslation = async (req, res) => {
  try {
    const translation = await Translation.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!translation) {
      return res.status(404).json({
        success: false,
        message: "Translation not found.",
      });
    }

    await translation.deleteOne();

    res.json({
      success: true,
      message: "Translation deleted successfully.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete translation.",
    });
  }
};