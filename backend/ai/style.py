"""The student's answer choices: detail, language difficulty and tone."""

DETAIL = {
    "short": "At most 80 words: the direct answer and up to 3 short points.",
    "medium": "About 150 to 200 words: the answer, key points and one small example.",
    "detailed": "A full explanation with headings, key points and examples, up to 500 words.",
}
LEVEL = {
    "easy": "Use very simple English for a student whose first language is not English: short sentences, everyday words, "
            "explain any technical word in brackets, and use one real-life example.",
    "normal": "Use clear, normal English and explain difficult terms.",
    "exam": "Use correct technical terms and the wording expected in a diploma or degree exam answer.",
}


TONE = {
    "friendly": "Tone: warm and encouraging, like a helpful senior student.",
    "professional": "Tone: polite and professional, like a good teacher. No slang or emojis.",
    "serious": "Tone: serious and to the point. No jokes, praise or emojis.",
    "human": "Tone: natural and conversational, the way a person talks, without stiff phrases. Never claim to be a human.",
}


def style_rule(data) -> str:
    detail, level = DETAIL.get(str(data.get("detail", ""))), LEVEL.get(str(data.get("level", "")))
    tone = TONE.get(str(data.get("tone", "")))
    if not (detail or level or tone):
        return ""
    return ("\n\nAnswer style chosen by the student (this overrides other length or wording instructions, "
            f"but keep any required output format): {detail or ''} {level or ''} {tone or ''}")
