const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

async function createQuestionPaper() {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontOblique = await doc.embedFont(StandardFonts.HelveticaOblique);

  // Page 1
  let page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  let y = height - 40;

  // Header Banner
  page.drawRectangle({
    x: 30,
    y: y - 50,
    width: width - 60,
    height: 60,
    color: rgb(0.95, 0.97, 1.0),
    borderColor: rgb(0.2, 0.4, 0.8),
    borderWidth: 1.5,
  });

  page.drawText('DELHI PUBLIC ACADEMY - MID-TERM EXAMINATION 2026', {
    x: 75,
    y: y - 18,
    size: 13,
    font: fontBold,
    color: rgb(0.1, 0.2, 0.5),
  });

  page.drawText('CLASS X - SCIENCE (THEORY)', {
    x: 210,
    y: y - 32,
    size: 11,
    font: fontBold,
    color: rgb(0.2, 0.2, 0.2),
  });

  page.drawText('Time Allowed: 1 Hour              Subject Code: 086              Maximum Marks: 20', {
    x: 80,
    y: y - 44,
    size: 9,
    font: fontRegular,
    color: rgb(0.3, 0.3, 0.3),
  });

  y -= 70;

  // General Instructions
  page.drawText('General Instructions:', { x: 35, y, size: 9, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  y -= 12;
  page.drawText('1. This question paper contains 5 compulsory questions totaling 20 marks.', { x: 45, y, size: 8.5, font: fontRegular });
  y -= 11;
  page.drawText('2. Marks for each question are indicated against it. Write concise, conceptually accurate answers.', { x: 45, y, size: 8.5, font: fontRegular });
  y -= 18;

  const questions = [
    {
      num: 'Q1',
      marks: '3 Marks',
      text: 'Explain the process of Photosynthesis in green plants. State the primary site of photosynthesis, the role of Chlorophyll and Stomata, and write the balanced overall chemical equation.',
      criteria: 'Marking Criteria: 1 mark for balanced chemical equation; 1 mark for role of chlorophyll (light absorption); 1 mark for stomatal gas exchange (CO2/O2).',
    },
    {
      num: 'Q2',
      marks: '4 Marks',
      text: 'State Ohm’s Law and define Electric Resistance. A heating coil is connected across a 12 V battery and draws a current of 2.5 A. Calculate the resistance of the coil and predict the current if the voltage is increased to 24 V.',
      criteria: 'Marking Criteria: 1.5 marks for Ohm’s law statement & formula (V=IR); 1.5 marks for R = 12/2.5 = 4.8 Ohms; 1 mark for I = 24/4.8 = 5.0 A.',
    },
    {
      num: 'Q3',
      marks: '4 Marks',
      text: 'Describe the functions of the following secretions in the Human Digestive System:\n(a) Hydrochloric Acid (HCl) and Pepsin in the stomach.\n(b) Bile juice secreted by the liver in the small intestine.',
      criteria: 'Marking Criteria: 2 marks for stomach secretions (HCl creates acidic medium & kills microbes, Pepsin digests proteins); 2 marks for Bile juice (emulsification of fats & makes medium alkaline).',
    },
    {
      num: 'Q4',
      marks: '4 Marks',
      text: 'Compare Mendeleev’s Periodic Table with the Modern Periodic Table on the following parameters:\n(a) Fundamental basis of classification\n(b) Explanation of the position of Isotopes\n(c) Resolution of anomalies in atomic masses',
      criteria: 'Marking Criteria: 1.5 marks for atomic mass vs atomic number; 1.5 marks for position of isotopes; 1 mark for resolution of anomalies like Co and Ni.',
    },
    {
      num: 'Q5',
      marks: '5 Marks',
      text: 'State the Laws of Refraction of light and write Snell’s Law with its mathematical formula. When an object is placed at 2F1 in front of a Convex Lens, state the nature, position, and relative size of the image formed with a neat ray diagram description.',
      criteria: 'Marking Criteria: 2 marks for laws of refraction and Snell’s law (sin i / sin r = constant); 3 marks for image properties at 2F1 (Real, Inverted, Same size, formed at 2F2).',
    },
  ];

  for (const q of questions) {
    // Question Box
    page.drawRectangle({
      x: 30,
      y: y - 82,
      width: width - 60,
      height: 80,
      color: rgb(0.99, 0.99, 1.0),
      borderColor: rgb(0.8, 0.85, 0.9),
      borderWidth: 1,
    });

    page.drawText(`${q.num}. [${q.marks}]`, {
      x: 40,
      y: y - 18,
      size: 10,
      font: fontBold,
      color: rgb(0.1, 0.3, 0.7),
    });

    const lines = q.text.split('\n');
    let lineY = y - 32;
    for (const l of lines) {
      page.drawText(l, { x: 40, y: lineY, size: 8.5, font: fontRegular, color: rgb(0.15, 0.15, 0.15) });
      lineY -= 11;
    }

    page.drawText(q.criteria, {
      x: 40,
      y: y - 72,
      size: 7.5,
      font: fontOblique,
      color: rgb(0.4, 0.5, 0.6),
    });

    y -= 95;
  }

  // Footer
  page.drawText('--- End of Question Paper ---  Page 1 of 1', {
    x: 210,
    y: 20,
    size: 8,
    font: fontRegular,
    color: rgb(0.5, 0.5, 0.5),
  });

  return await doc.save();
}

async function createStudentAnswerSheet() {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.TimesRoman);
  const fontHand = await doc.embedFont(StandardFonts.TimesRomanItalic);

  // Page 1
  let page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  // Draw lined notebook background
  for (let lineY = 40; lineY < height - 60; lineY += 22) {
    page.drawLine({
      start: { x: 30, y: lineY },
      end: { x: width - 30, y: lineY },
      thickness: 0.5,
      color: rgb(0.85, 0.9, 0.95),
    });
  }

  // Vertical margin line (red)
  page.drawLine({
    start: { x: 75, y: 30 },
    end: { x: 75, y: height - 30 },
    thickness: 1,
    color: rgb(0.9, 0.6, 0.6),
  });

  let y = height - 45;

  // Student details header
  page.drawText('ANSWER SHEET', { x: 230, y, size: 13, font: fontBold, color: rgb(0.1, 0.1, 0.3) });
  y -= 18;

  page.drawText('Name: Rohan Sharma        Roll No: 10142        Class: X - B        Subject: Science', {
    x: 85,
    y,
    size: 9,
    font: fontBold,
    color: rgb(0.2, 0.2, 0.4),
  });
  y -= 26;

  // Answer 1
  page.drawText('Ans 1.', { x: 40, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.6) });
  page.drawText('Photosynthesis is the biochemical process by which green plants synthesize organic food', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('(glucose) from carbon dioxide and water in the presence of sunlight and chlorophyll.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Site of Photosynthesis: Chloroplasts containing green pigment chlorophyll.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Role of Chlorophyll: Traps solar energy from sunlight.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Role of Stomata: Microscopic pores on leaf surface that facilitate exchange of CO2 and O2.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Balanced Chemical Equation: 6CO2 + 6H2O --(Sunlight/Chlorophyll)--> C6H12O6 + 6O2', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 26;

  // Answer 2
  page.drawText('Ans 2.', { x: 40, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.6) });
  page.drawText('Ohm’s Law: At constant physical conditions like temperature, the potential difference (V)', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('across the ends of a conductor is directly proportional to the electric current (I) flowing through it.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Mathematical formula: V = I * R, where R is resistance.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Resistance: The opposition offered by a conductor to the flow of electric charges. (Unit: Ohm)', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Numerical Calculation: Given V = 12 V, I = 2.5 A.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Resistance R = V / I = 12 / 2.5 = 4.8 Ohms.', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('When voltage V = 24 V: New Current I = V / R = 24 / 4.8 = 5.0 A.', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 26;

  // Answer 3
  page.drawText('Ans 3.', { x: 40, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.6) });
  page.drawText('(a) Stomach Secretions:', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('1. Hydrochloric Acid (HCl): Creates an acidic pH medium required for activating the enzyme pepsin,', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('and kills harmful bacteria entering with ingested food.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('2. Pepsin: Protein-digesting enzyme that breaks complex proteins into smaller peptones and proteoses.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('(b) Bile Juice (Secreted by liver):', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('1. Emulsification of Fats: Breaks large fat globules into smaller droplets for lipase action.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('2. Makes acidic chyme alkaline so that pancreatic enzymes can act efficiently.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 26;

  // Answer 4
  page.drawText('Ans 4.', { x: 40, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.6) });
  page.drawText('Comparison of Mendeleev vs Modern Periodic Table:', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('1. Basis: Mendeleev classified elements based on Atomic Mass, whereas Modern table is based', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('on Atomic Number (number of protons/electrons).', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('2. Position of Isotopes: In Mendeleev’s table, isotopes posed a serious problem because they had', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('different atomic masses but similar chemical properties. In Modern table, all isotopes have the same', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('atomic number, so they occupy the exact same slot.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('3. Anomalies: Mendeleev placed Cobalt (58.9) before Nickel (58.7). Modern table resolved this anomaly', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('because Cobalt has atomic number 27 and Nickel has 28.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 26;

  // Answer 5
  page.drawText('Ans 5.', { x: 40, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.6) });
  page.drawText('Laws of Refraction:', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('1. Incident ray, refracted ray, and the normal to the interface at the point of incidence all lie in the same plane.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('2. Snell’s Law: The ratio of sine of angle of incidence to the sine of angle of refraction is constant', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('for a given pair of media: sin(i) / sin(r) = constant (refractive index n).', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Convex Lens Image Formation (Object at 2F1):', { x: 85, y, size: 9, font: fontBold, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Position of Image: At 2F2 on the other side of the lens.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Nature of Image: Real and Inverted.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('• Relative Size: Same size as the object (Magnification m = -1).', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('Ray diagram description: One ray parallel to principal axis passes through F2; second ray through optical', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });
  y -= 14;
  page.drawText('center O passes undeviated. Both meet exactly at 2F2.', { x: 85, y, size: 9, font: fontHand, color: rgb(0.05, 0.05, 0.4) });

  return await doc.save();
}

async function main() {
  console.log('Generating matching Question Paper and Student Answer Sheet...');

  const qpBytes = await createQuestionPaper();
  const asBytes = await createStudentAnswerSheet();

  // Save to Downloads folder
  const downloadsDir = 'c:\\Users\\Priya\\Downloads';
  const qpPathDownloads = path.join(downloadsDir, 'Science_Class10_Question_Paper.pdf');
  const asPathDownloads = path.join(downloadsDir, 'Science_Class10_Student_Answer_Sheet.pdf');

  fs.writeFileSync(qpPathDownloads, qpBytes);
  fs.writeFileSync(asPathDownloads, asBytes);

  // Also save to server/uploads folder
  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  fs.writeFileSync(path.join(uploadsDir, 'Science_Class10_Question_Paper.pdf'), qpBytes);
  fs.writeFileSync(path.join(uploadsDir, 'Science_Class10_Student_Answer_Sheet.pdf'), asBytes);

  console.log('✅ Question Paper saved to:', qpPathDownloads);
  console.log('✅ Student Answer Sheet saved to:', asPathDownloads);
}

main().catch(console.error);
