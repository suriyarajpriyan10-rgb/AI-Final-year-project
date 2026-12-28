import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RecommendedProject } from '../types';

interface PdfExportPayload {
  title: string;
  project_meta: {
    project_id: string;
    organization: string;
    author: string;
  };
  generated_at: string;
  using_sample_profile: boolean;
  student: {
    full_name: string;
    college_name: string;
    department: string;
    year_of_study: string;
    preferred_domain: string;
    preferred_difficulty: string;
    career_goal: string;
    technical_skills: string[];
    programming_languages: string[];
    academic_interests: string[];
  };
  recommendations: RecommendedProject[];
}

export function downloadRecommendationsPdf(payload: PdfExportPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(16, 24, 40);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AI Final Year Project Selector', 40, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Project ID: ${payload.project_meta.project_id}  |  ${payload.project_meta.organization}  |  ${payload.project_meta.author}`,
    40,
    58
  );
  doc.text(
    `Generated: ${new Date(payload.generated_at).toLocaleString()}`,
    40,
    74
  );

  // Student Profile Summary
  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Student Profile Summary', 40, 118);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const profileRows = [
    ['Student Name', payload.student.full_name || 'N/A', 'Preferred Domain', payload.student.preferred_domain || 'Any'],
    ['Department', payload.student.department || 'N/A', 'Difficulty', payload.student.preferred_difficulty || 'Any'],
    ['College', payload.student.college_name || 'N/A', 'Year of Study', payload.student.year_of_study || 'N/A'],
    ['Career Goal', payload.student.career_goal || 'Not specified', 'Profile Source', payload.using_sample_profile ? 'Sample Preview' : 'Registered Account'],
    ['Technical Skills', payload.student.technical_skills.join(', ') || 'None listed', 'Languages', payload.student.programming_languages.join(', ') || 'None listed'],
  ];

  autoTable(doc, {
    startY: 128,
    body: profileRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [30, 41, 59], lineColor: [226, 232, 240] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 88 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 88 },
    },
    margin: { left: 40, right: 40 },
  });

  const afterProfileY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 240;

  // Recommendations Table
  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Top ${payload.recommendations.length} Recommended Projects`, 40, afterProfileY + 28);

  const recRows = payload.recommendations.map((r) => [
    `#${r.rank}`,
    `${r.project_id}\n${r.title}`,
    `${r.domain}\n${r.difficulty} · ${r.duration}`,
    `${r.match_score}%`,
    r.explanation.matching_skills.slice(0, 4).join(', ') || 'Semantic match',
    r.explanation.skills_to_learn.slice(0, 3).join(', ') || 'Ready',
  ]);

  autoTable(doc, {
    startY: afterProfileY + 38,
    head: [['Rank', 'Project', 'Domain & Scope', 'Match', 'Matching Skills', 'Skills to Learn']],
    body: recRows,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 5, textColor: [30, 41, 59], valign: 'top' },
    columnStyles: {
      0: { cellWidth: 32, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 160 },
      2: { cellWidth: 96 },
      3: { cellWidth: 42, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 95 },
      5: { cellWidth: 90 },
    },
    margin: { left: 40, right: 40 },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 500;

  // Detailed Explanations section
  let currentY = afterTableY + 26;
  if (currentY > 740) {
    doc.addPage();
    currentY = 46;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(16, 24, 40);
  doc.text('Recommendation Explanations', 40, currentY);
  currentY += 18;

  for (const r of payload.recommendations.slice(0, 10)) {
    const lines = doc.splitTextToSize(r.explanation.summary, pageWidth - 96);
    const blockHeight = 22 + lines.length * 11;
    if (currentY + blockHeight > 790) {
      doc.addPage();
      currentY = 46;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(16, 24, 40);
    doc.text(`${r.rank}. ${r.title} (${r.match_score}%)`, 40, currentY);
    currentY += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(lines, 48, currentY);
    currentY += lines.length * 11 + 8;
  }

  const filename = `ai-project-recommendations-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
