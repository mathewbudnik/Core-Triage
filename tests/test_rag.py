"""Section-level retrieval, passage fallback answers, and LLM provider choice."""
import unittest
from unittest import mock

from src import llm
from src.render import format_citations, passages_answer
from src.retriever import DocChunk, TfidfRetriever, load_kb, split_sections

ARTICLE = """# Finger Injuries

## Overview

Fingers get hurt crimping.

---

## A2 Pulley Rupture

### Grading

A pop on a crimp, pain at the base of the finger.
"""


class SplitSectionsTests(unittest.TestCase):
    def test_splits_on_h2_and_keeps_h3_inside(self):
        chunks = split_sections("finger.md", ARTICLE)
        self.assertEqual([c.section for c in chunks], ["Overview", "A2 Pulley Rupture"])
        self.assertTrue(all(c.title == "Finger Injuries" for c in chunks))
        self.assertIn("### Grading", chunks[1].text)
        self.assertNotIn("---", chunks[0].text)

    def test_title_found_after_a_leading_disclaimer(self):
        text = "> Educational only.\n\n# Calf Injuries\n\n## Overview\n\nTight calves."
        chunks = split_sections("calves.md", text)
        self.assertEqual(chunks[0].title, "Calf Injuries")
        self.assertNotIn("# Calf Injuries", chunks[-1].text.split("\n\n", 1)[1])

    def test_article_without_sections_is_one_chunk(self):
        chunks = split_sections("plain.md", "# Plain\n\nJust text.")
        self.assertEqual(len(chunks), 1)
        self.assertEqual(chunks[0].section, "")

    def test_real_kb_finds_the_pulley_section(self):
        retriever = TfidfRetriever(load_kb("kb"))
        top = [c.source for c, _ in retriever.query("pulley pop while crimping", k=3)]
        self.assertIn("finger_pulley.md", top)


class CitationAndFallbackTests(unittest.TestCase):
    def test_citations_list_each_article_once(self):
        a = DocChunk("finger.md", "x", "Finger", "A2")
        b = DocChunk("finger.md", "y", "Finger", "A4")
        c = DocChunk("elbow.md", "z", "Elbow", "Overview")
        cites = format_citations([(a, 0.5), (b, 0.4), (c, 0.3)])
        self.assertEqual(cites, ["finger.md (relevance 0.50)", "elbow.md (relevance 0.30)"])

    def test_passages_answer_quotes_section_with_heading(self):
        chunk = split_sections("finger.md", ARTICLE)[1]
        text = passages_answer([(chunk, 0.4)])
        self.assertIn("**Finger Injuries: A2 Pulley Rupture**", text)
        self.assertIn("pain at the base of the finger", text)

    def test_passages_answer_with_no_match_asks_for_detail(self):
        chunk = DocChunk("finger.md", "x", "Finger", "A2")
        self.assertIn("couldn't find anything", passages_answer([(chunk, 0.0)]))


class ProviderTests(unittest.TestCase):
    def _client_with(self, env):
        with mock.patch.dict("os.environ", env, clear=True):
            return llm.make_client()

    def test_groq_key_wins_and_adds_reasoning_headroom(self):
        client = self._client_with({"GROQ_API_KEY": "gsk_test", "OPENAI_API_KEY": "sk_test"})
        self.assertIn("groq.com", str(client.base_url))
        opts = llm.request_options(max_tokens=100)
        self.assertEqual(opts["model"], llm.GROQ_DEFAULT_MODEL)
        self.assertGreater(opts["max_tokens"], 100)
        self.assertEqual(opts["extra_body"], {"reasoning_effort": "low"})

    def test_openai_key_uses_openai_models(self):
        self._client_with({"OPENAI_API_KEY": "sk_test"})
        self.assertEqual(llm.request_options(100)["model"], "gpt-4o")
        self.assertEqual(llm.request_options(100, light=True)["model"], "gpt-4o-mini")

    def test_no_key_means_no_client(self):
        self.assertIsNone(self._client_with({}))
        self.assertIsNone(llm.provider())

    def test_llm_model_overrides_default(self):
        self._client_with({"GROQ_API_KEY": "gsk_test", "LLM_MODEL": "qwen/some-model"})
        self.assertEqual(llm.request_options(100), {"model": "qwen/some-model", "max_tokens": 100})


if __name__ == "__main__":
    unittest.main()
