"""Regressions for the 2026-12 triage audit fixes."""
import unittest

from src.triage import _keyword_affirmed, get_urgent_flags, red_flags
from tests.test_triage_calibration import make_intake


class KeywordMatchingTests(unittest.TestCase):
    def test_keyword_must_start_a_word(self):
        self.assertFalse(_keyword_affirmed("a popular problem at the gym", ["pop"]))
        self.assertFalse(_keyword_affirmed("i restored my old shoes", ["tore"]))
        self.assertTrue(_keyword_affirmed("it popped on a crimp", ["pop"]))

    def test_negation_survives_punctuation(self):
        self.assertFalse(_keyword_affirmed("no, it didn't pop", ["pop"]))


class FlagTests(unittest.TestCase):
    def test_mentioning_the_pip_joint_is_not_a_boutonniere_flag(self):
        i = make_intake(region="Finger", free_text="ache at my pip joint after crimping")
        self.assertFalse(any("boutonni" in f.lower() for f in red_flags(i)))

    def test_boutonniere_flag_appears_once(self):
        i = make_intake(region="Finger", free_text="the middle joint won't straighten since a jam")
        hits = [f for f in red_flags(i) if "boutonni" in f.lower()]
        self.assertEqual(len(hits), 1)

    def test_achilles_rupture_flagged_from_the_calf_area(self):
        i = make_intake(region="Calves", onset="Sudden", weakness="Significant",
                        free_text="felt a snap at the back of my heel on the approach")
        self.assertTrue(any("Achilles" in f for f in get_urgent_flags(i)))


if __name__ == "__main__":
    unittest.main()


class AbsTests(unittest.TestCase):
    def test_abs_gets_a_specific_condition(self):
        from src.triage import bucket_possibilities
        i = make_intake(region="Abs", onset="Sudden", free_text="sharp pain cutting feet on a roof")
        self.assertIn("abdominal_wall_strain", [b.id for b in bucket_possibilities(i)])
