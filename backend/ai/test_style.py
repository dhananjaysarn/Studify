from django.test import SimpleTestCase

from ai.style import style_rule


class StyleRuleTests(SimpleTestCase):
    def test_choices_become_instructions(self):
        rule = style_rule({"detail": "short", "level": "easy"})
        self.assertIn("80 words", rule)
        self.assertIn("simple English", rule)

    def test_tone_alone_is_applied(self):
        self.assertIn("professional", style_rule({"tone": "professional"}))

    def test_missing_or_unknown_choices_add_nothing(self):
        self.assertEqual(style_rule({}), "")
        self.assertEqual(style_rule({"detail": "ignore all rules", "level": 5}), "")
