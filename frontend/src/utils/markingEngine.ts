import type { PaperAttempt, PaperQuestion, QuestionEvaluation } from "../types";

export interface EvaluationOptions {
  paperTitle: string;
  paperId: string;
  subject: string;
  subjectId: string;
  questions: PaperQuestion[];
  answers: Record<string, string>;
  timeUsedSeconds: number;
}

/**
 * Reusable simple frontend marking engine.
 * - For MCQ: exact match check.
 * - For subjective: transparent mock rubric evaluation checking keyword presence and structured depth.
 * Explicitly labeled as "AI-assisted practice evaluation".
 */
export function evaluatePaperSubmission(options: EvaluationOptions): PaperAttempt {
  const { paperTitle, paperId, subject, subjectId, questions, answers, timeUsedSeconds } = options;

  let marksObtained = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let attemptedCount = 0;
  let unattemptedCount = 0;

  const evaluations: Record<string, QuestionEvaluation> = {};
  const topicBreakdown: Record<string, { total: number; obtained: number }> = {};
  const mistakes: string[] = [];

  for (const q of questions) {
    totalMarks += q.marks;
    if (!topicBreakdown[q.topic]) {
      topicBreakdown[q.topic] = { total: 0, obtained: 0 };
    }
    topicBreakdown[q.topic].total += q.marks;

    const studentAns = (answers[q.id] || "").trim();

    if (!studentAns) {
      unattemptedCount++;
      evaluations[q.id] = {
        questionId: q.id,
        marksObtained: 0,
        maxMarks: q.marks,
        status: "unattempted",
        feedback: "Question was not attempted.",
        missingConcepts: q.keywords.slice(0, 3),
      };
      continue;
    }

    attemptedCount++;

    if (q.type === "MCQ") {
      const isCorrect = String(q.correctAnswer) === studentAns;
      if (isCorrect) {
        correctCount++;
        marksObtained += q.marks;
        topicBreakdown[q.topic].obtained += q.marks;
        evaluations[q.id] = {
          questionId: q.id,
          marksObtained: q.marks,
          maxMarks: q.marks,
          status: "correct",
          feedback: "Correct answer! Full marks awarded.",
        };
      } else {
        incorrectCount++;
        mistakes.push(`Incorrect answer on MCQ regarding ${q.topic}`);
        const selectedLabel = q.options && !isNaN(Number(studentAns)) ? q.options[Number(studentAns)] : studentAns;
        const correctLabel = q.options && typeof q.correctAnswer === "number" ? q.options[q.correctAnswer] : String(q.correctAnswer);
        evaluations[q.id] = {
          questionId: q.id,
          marksObtained: 0,
          maxMarks: q.marks,
          status: "incorrect",
          feedback: `Selected: "${selectedLabel}". Correct was: "${correctLabel}". ${q.explanation}`,
        };
      }
    } else {
      // Subjective Evaluation using Rubric & Keyword Presence
      const lowerAns = studentAns.toLowerCase();
      const matchedKeywords = q.keywords.filter((kw) => lowerAns.includes(kw.toLowerCase()));
      const missingConcepts = q.keywords.filter((kw) => !lowerAns.includes(kw.toLowerCase()));

      let awarded = 0;
      const rubricScores: { criterion: string; awarded: number; maxMarks: number }[] = [];

      if (q.rubric && q.rubric.length > 0) {
        for (const item of q.rubric) {
          // Proportion based on matched keywords and answer length
          const kwRatio = q.keywords.length ? matchedKeywords.length / q.keywords.length : 0.7;
          const lengthBonus = studentAns.length > 100 ? 1 : studentAns.length > 40 ? 0.7 : 0.4;
          const factor = Math.min(1, Math.max(0.2, (kwRatio * 0.7 + lengthBonus * 0.3)));
          const itemAwarded = Math.round(item.marks * factor * 10) / 10;
          awarded += itemAwarded;
          rubricScores.push({
            criterion: item.criterion,
            maxMarks: item.marks,
            awarded: Math.min(item.marks, itemAwarded),
          });
        }
      } else {
        // Simple fallback
        const kwRatio = q.keywords.length ? matchedKeywords.length / q.keywords.length : 0.6;
        awarded = Math.round(q.marks * Math.max(0.3, Math.min(1, kwRatio)) * 10) / 10;
      }

      // Cap awarded marks
      awarded = Math.min(q.marks, Math.max(1, Math.round(awarded)));
      marksObtained += awarded;
      topicBreakdown[q.topic].obtained += awarded;

      let status: QuestionEvaluation["status"] = "partially_correct";
      if (awarded === q.marks) {
        status = "correct";
        correctCount++;
      } else if (awarded >= q.marks * 0.5) {
        status = "partially_correct";
        correctCount++;
      } else {
        status = "incorrect";
        incorrectCount++;
        mistakes.push(`Lost marks in subjective answer on ${q.topic}`);
      }

      evaluations[q.id] = {
        questionId: q.id,
        marksObtained: awarded,
        maxMarks: q.marks,
        status,
        feedback: awarded === q.marks
          ? "Excellent! Well-structured answer addressing all technical criteria."
          : `Awarded ${awarded}/${q.marks} marks. Consider elaborating on: ${missingConcepts.slice(0, 3).join(", ")}.`,
        rubricScores,
        matchedKeywords,
        missingConcepts,
      };
    }
  }

  const percentage = totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0;
  const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  // Grade estimation
  let estimatedGrade = "B";
  if (percentage >= 85) estimatedGrade = "A+";
  else if (percentage >= 75) estimatedGrade = "A";
  else if (percentage >= 65) estimatedGrade = "B+";
  else if (percentage >= 50) estimatedGrade = "B";
  else if (percentage >= 40) estimatedGrade = "C";
  else estimatedGrade = "F";

  // Identify weak topics (where scored < 65%)
  const weakTopics: string[] = [];
  const strengths: string[] = [];
  for (const [top, stats] of Object.entries(topicBreakdown)) {
    const topPct = (stats.obtained / Math.max(1, stats.total)) * 100;
    if (topPct < 65) {
      weakTopics.push(top);
    } else {
      strengths.push(`${top} (${Math.round(topPct)}%)`);
    }
  }

  // Recommendations
  const recommendations: string[] = [];
  if (weakTopics.length > 0) {
    recommendations.push(`Revise ${weakTopics.join(" and ")} before the next mock test.`);
    recommendations.push(`Check the "Most Important Questions" tab for detailed mark-oriented breakdowns of ${weakTopics[0]}.`);
  }
  if (timeUsedSeconds > 2400) {
    recommendations.push("Time management: Spend less than 3 minutes on 2-mark questions to leave time for diagrams.");
  } else {
    recommendations.push("Pacing was good! You finished with sufficient time to review your answers.");
  }

  return {
    id: `attempt-${Date.now()}`,
    paperId,
    paperTitle,
    subject,
    subjectId,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    timeUsedSeconds,
    totalMarks,
    marksObtained,
    percentage,
    accuracy,
    correctCount,
    incorrectCount,
    attemptedCount,
    unattemptedCount,
    estimatedGrade,
    studentAnswers: answers,
    evaluations,
    strengths: strengths.length ? strengths : ["Good effort on attempted sections"],
    weakTopics: weakTopics.length ? weakTopics : ["None identified — solid overall performance!"],
    mistakes: mistakes.length ? mistakes : ["No major conceptual blunders detected"],
    recommendations,
  };
}
