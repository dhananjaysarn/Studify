"""The student's two answer choices: how much detail, and how hard the language is."""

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


def style_rule(data) -> str:
    detail, level = DETAIL.get(str(data.get("detail", ""))), LEVEL.get(str(data.get("level", "")))
    if not (detail or level):
        return ""
    return ("\n\nAnswer style chosen by the student (this overrides other length or wording instructions, "
            f"but keep any required output format): {detail or ''} {level or ''}")
