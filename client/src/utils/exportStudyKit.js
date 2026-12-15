import jsPDF from "jspdf";
import toast from "react-hot-toast";

export const exportStudyKit = ({
  fileName = "Study Kit",
  summary = "",
  notes = "",
  mcqs = "",
  interview = "",
}) => {
  try {
    const pdf = new jsPDF();

    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    let y = 20;

    const addTitle = (title) => {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(18);
      pdf.text(title, margin, y);
      y += 10;
    };

    const addSection = (heading, content) => {
      if (!content) return;

      if (y > 250) {
        pdf.addPage();
        y = 20;
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.text(heading, margin, y);
      y += 8;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      const lines = pdf.splitTextToSize(
        content,
        pageWidth - margin * 2
      );

      lines.forEach((line) => {
        if (y > 280) {
          pdf.addPage();
          y = 20;
        }

        pdf.text(line, margin, y);
        y += 6;
      });

      y += 8;
    };

    addTitle("Ladora Nexus Study Kit");

    addSection("AI Summary", summary);
    addSection("Study Notes", notes);
    addSection("MCQs", mcqs);
    addSection("Interview Questions", interview);

    pdf.save(`${fileName}.pdf`);

    toast.success("Study Kit exported successfully!");
  } catch (error) {
    console.error(error);
    toast.error("Failed to export Study Kit.");
  }
};