import { jsPDF } from 'jspdf';

function addWrappedText(doc, text, x, y, maxWidth, lineHeight = 6) {
  const lines = doc.splitTextToSize(String(text || ''), maxWidth);
  let cursorY = y;
  lines.forEach((line) => {
    if (cursorY > 275) {
      doc.addPage();
      cursorY = 20;
    }
    doc.text(line, x, cursorY);
    cursorY += lineHeight;
  });
  return cursorY;
}

export function exportSummaryToPdf({ title, summary, keyPoints = [], definitions = [], examNotes = [] }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const maxWidth = 174;
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(79, 70, 229);
  doc.text('Snap & Study – AI Summary', 18, y);
  y += 8;

  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  y = addWrappedText(doc, `Document: ${title || 'Study Material'}`, 18, y, maxWidth, 6);
  y += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Summary', 18, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  y = addWrappedText(doc, summary, 18, y, maxWidth, 5.5);
  y += 5;

  if (keyPoints.length > 0) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Important Learning Points', 18, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    keyPoints.forEach((pt, idx) => {
      y = addWrappedText(doc, `${idx + 1}. ${pt}`, 18, y, maxWidth, 5.5);
      y += 1.5;
    });
    y += 4;
  }

  if (definitions.length > 0) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Key Definitions', 18, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    definitions.forEach((item) => {
      y = addWrappedText(doc, `• ${item.term}: ${item.definition}`, 18, y, maxWidth, 5.5);
      y += 1.5;
    });
    y += 4;
  }

  if (examNotes.length > 0) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Exam Preparation Notes', 18, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    examNotes.forEach((note, idx) => {
      y = addWrappedText(doc, `${idx + 1}. ${note}`, 18, y, maxWidth, 5.5);
      y += 1.5;
    });
  }

  const safeName = (title || 'summary').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}-summary.pdf`);
}

export function exportQuizToPdf({ title, quiz }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const maxWidth = 174;
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(79, 70, 229);
  doc.text('Snap & Study – Practice Quiz', 18, y);
  y += 8;

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  y = addWrappedText(doc, `Document: ${title || 'Study Material'}`, 18, y, maxWidth, 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const scoreText =
    quiz.score !== null && quiz.score !== undefined
      ? `Difficulty: ${quiz.difficulty.toUpperCase()} | Score: ${quiz.score} / ${quiz.totalQuestions}`
      : `Difficulty: ${quiz.difficulty.toUpperCase()} | Total Questions: ${quiz.totalQuestions}`;
  y = addWrappedText(doc, scoreText, 18, y, maxWidth, 6);
  y += 4;

  quiz.questions.forEach((q, idx) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    y = addWrappedText(doc, `Q${idx + 1}. ${q.question}`, 18, y, maxWidth, 5.5);
    y += 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    q.options.forEach((opt, optIdx) => {
      const letter = String.fromCharCode(65 + optIdx);
      const isCorrect = q.correctAnswer === optIdx;
      const isSelected = q.selectedAnswer === optIdx;
      let marker = '';
      if (q.correctAnswer !== undefined) {
        if (isCorrect) marker = ' [Correct]';
        else if (isSelected) marker = ' [Your Answer]';
      }
      y = addWrappedText(doc, `   ${letter}) ${opt}${marker}`, 18, y, maxWidth, 5);
    });

    if (q.explanation) {
      y += 1;
      doc.setTextColor(71, 85, 105);
      y = addWrappedText(doc, `   Explanation: ${q.explanation}`, 18, y, maxWidth, 5);
      doc.setTextColor(15, 23, 42);
    }
    y += 4;
  });

  const safeName = (title || 'quiz').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}-quiz.pdf`);
}
