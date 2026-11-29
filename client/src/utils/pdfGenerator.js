import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generate a formal, professional PDF Examination Evaluation Report
 */
export function generateEvaluationReportPDF({ student, evaluations, summary }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let currentY = 18;

  // Colors
  const primaryColor = [37, 99, 235]; // Royal Blue
  const secondaryColor = [30, 41, 59]; // Slate 800
  const accentColor = [16, 185, 129]; // Emerald 500
  const lightBg = [248, 250, 252]; // Slate 50
  const borderColor = [226, 232, 240]; // Slate 200

  // 1. Header Banner
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 6, 'F');

  // Title & Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...secondaryColor);
  doc.text('HANDWRITTEN EXAMINATION EVALUATION REPORT', margin, currentY);
  currentY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `AI-Assisted Handwritten Answer Paper Assessment  •  Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`,
    margin,
    currentY
  );
  currentY += 10;

  // 2. Student & Examination Information Box
  doc.setFillColor(...lightBg);
  doc.setDrawColor(...borderColor);
  doc.roundedRect(margin, currentY, pageWidth - margin * 2, 34, 2, 2, 'FD');

  const col1X = margin + 5;
  const col2X = margin + (pageWidth - margin * 2) / 2 + 5;
  let infoY = currentY + 7;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('STUDENT INFORMATION', col1X, infoY);
  doc.text('EXAMINATION DETAILS', col2X, infoY);
  infoY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  doc.text(`Name: `, col1X, infoY);
  doc.setFont('helvetica', 'bold');
  doc.text(`${student.name || 'N/A'}`, col1X + 16, infoY);
  doc.setFont('helvetica', 'normal');

  doc.text(`Exam: `, col2X, infoY);
  doc.setFont('helvetica', 'bold');
  doc.text(`${student.examName || 'Examination'}`, col2X + 16, infoY);
  doc.setFont('helvetica', 'normal');
  infoY += 6;

  doc.text(`Roll No: `, col1X, infoY);
  doc.text(`${student.rollNumber || 'N/A'}`, col1X + 16, infoY);

  doc.text(`Subject: `, col2X, infoY);
  doc.text(`${student.subject || 'N/A'}`, col2X + 16, infoY);
  infoY += 6;

  doc.text(`Class/Grade: `, col1X, infoY);
  doc.text(`${student.grade || 'N/A'}`, col1X + 22, infoY);

  doc.text(`Date: `, col2X, infoY);
  doc.text(`${student.date || new Date().toISOString().split('T')[0]}`, col2X + 16, infoY);

  currentY += 40;

  // 3. Performance Summary Metrics
  const totalMax = summary.totalMaxMarks || 0;
  const totalAwarded = summary.totalAwardedMarks || 0;
  const percentage = summary.percentage || 0;

  let gradeLetter = 'F';
  if (percentage >= 90) gradeLetter = 'A+ (Outstanding)';
  else if (percentage >= 80) gradeLetter = 'A (Excellent)';
  else if (percentage >= 70) gradeLetter = 'B (Very Good)';
  else if (percentage >= 60) gradeLetter = 'C (Good)';
  else if (percentage >= 50) gradeLetter = 'D (Pass)';
  else gradeLetter = 'F (Needs Improvement)';

  const cardWidth = (pageWidth - margin * 2 - 12) / 4;
  const metricCards = [
    { label: 'Marks Awarded', value: `${totalAwarded} / ${totalMax}`, highlight: true },
    { label: 'Percentage', value: `${percentage}%`, highlight: true },
    { label: 'Performance Grade', value: gradeLetter.split(' ')[0], highlight: false },
    { label: 'Total Questions', value: `${summary.totalQuestions || evaluations.length}`, highlight: false },
  ];

  metricCards.forEach((c, i) => {
    const cardX = margin + i * (cardWidth + 4);
    doc.setFillColor(c.highlight ? 239 : 248, c.highlight ? 246 : 250, c.highlight ? 255 : 252);
    doc.setDrawColor(...borderColor);
    doc.roundedRect(cardX, currentY, cardWidth, 18, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(c.label, cardX + cardWidth / 2, currentY + 6, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(c.highlight ? 37 : 30, c.highlight ? 99 : 41, c.highlight ? 235 : 59);
    doc.text(c.value, cardX + cardWidth / 2, currentY + 14, { align: 'center' });
  });

  currentY += 24;

  // 4. Question-wise Score Table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('Question-Wise Evaluation Breakdown', margin, currentY);
  currentY += 4;

  const tableData = evaluations.map((item) => [
    `Q${item.questionNumber}`,
    item.maxMarks != null ? `${item.maxMarks}` : '-',
    item.suggestedMarks != null ? `${item.suggestedMarks}` : '-',
    item.teacherAwardedMarks != null ? `${item.teacherAwardedMarks}` : `${item.suggestedMarks || 0}`,
    `${item.wordCount || 0} words`,
    item.conceptualAccuracy || 'Moderate',
    item.correctPoints ? `${item.correctPoints.length} valid` : '-',
    item.missingPoints && item.missingPoints.length > 0 ? `${item.missingPoints.length} missing` : 'None',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Question', 'Max', 'AI Score', 'Final Marks', 'Word Count', 'Accuracy', 'Correct Points', 'Missing']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      halign: 'center',
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold' },
      5: { halign: 'center' },
    },
    margin: { left: margin, right: margin },
  });

  currentY = doc.lastAutoTable.finalY + 10;

  // Check if we need page break before detailed cards
  if (currentY > pageHeight - 40) {
    doc.addPage();
    currentY = 20;
  }

  // 5. Detailed Question Feedback Section
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('Detailed Answer Analysis & Examiner Feedback', margin, currentY);
  currentY += 6;

  evaluations.forEach((evalItem, idx) => {
    // Check if space is low on current page
    if (currentY > pageHeight - 55) {
      doc.addPage();
      currentY = 20;
    }

    const cardHeight = 44;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderColor);
    doc.roundedRect(margin, currentY, pageWidth - margin * 2, cardHeight, 2, 2, 'FD');

    // Header strip for question
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, currentY, pageWidth - margin * 2, 8, 2, 2, 'FD');

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...secondaryColor);
    doc.text(
      `Question ${evalItem.questionNumber}   [Marks Awarded: ${evalItem.teacherAwardedMarks ?? evalItem.suggestedMarks} / ${evalItem.maxMarks}]`,
      margin + 4,
      currentY + 5.5
    );

    let innerY = currentY + 13;

    // Student OCR excerpt
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text('Student Handwritten Answer (OCR):', margin + 4, innerY);
    innerY += 4;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const answerSnippet = evalItem.studentAnswer
      ? evalItem.studentAnswer.length > 220
        ? evalItem.studentAnswer.substring(0, 220) + '...'
        : evalItem.studentAnswer
      : '(No answer written)';
    const splitAnswer = doc.splitTextToSize(answerSnippet, pageWidth - margin * 2 - 8);
    doc.text(splitAnswer, margin + 4, innerY);
    innerY += splitAnswer.length * 3.5 + 2;

    // Evaluation feedback
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text('Examiner Evaluation Reason: ', margin + 4, innerY);
    const reasonWidth = doc.getTextWidth('Examiner Evaluation Reason: ');

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const reasonText = evalItem.reasonForMarks || evalItem.aiFeedback || 'Conceptual criteria met.';
    const splitReason = doc.splitTextToSize(reasonText, pageWidth - margin * 2 - 8 - reasonWidth);
    doc.text(splitReason, margin + 4 + reasonWidth, innerY);

    currentY += cardHeight + 6;
  });

  // Footer / Teacher Signature Box
  if (currentY > pageHeight - 35) {
    doc.addPage();
    currentY = 20;
  } else {
    currentY = Math.max(currentY + 6, pageHeight - 35);
  }

  doc.setDrawColor(...borderColor);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 6;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Evaluator / Teacher Signature: _________________________________', margin, currentY + 8);
  doc.text('Date of Verification: _____________________', pageWidth - margin - 70, currentY + 8);

  // Save PDF
  const filename = `${(student.name || 'Student').replace(/[^a-zA-Z0-9]/g, '_')}_Exam_Evaluation_${student.subject || 'Subject'}.pdf`;
  doc.save(filename);
}
