import json
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse
from urllib.error import URLError

from services.legal_retrieval import IndiaCodeRetriever


class FakeResponse:
    def __init__(self, payload):
        self.payload = json.dumps(payload).encode("utf-8")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def read(self):
        return self.payload


def india_code_item(title, state, handle):
    return {
        "_embedded": {
            "indexableObject": {
                "handle": handle,
                "metadata": {
                    "dc.title": [{"value": title}],
                    "dc.date.act_year": [{"value": "1881"}],
                    "dc.identifier.act_number": [{"value": "26"}],
                    "dc.identifier.act_name": [
                        {"value": "The Negotiable Instruments Act, 1881"}
                    ],
                    "dc.identifier.collection": [{"value": "SECTION"}],
                    "dc.identifier.section_number": [{"value": "138"}],
                    "dc.identifier.state_name": [{"value": state}],
                },
            }
        }
    }


def india_code_payload(title):
    return {
        "_embedded": {
            "searchResult": {
                "_embedded": {
                    "objects": [
                        india_code_item(title, "Chhattisgarh", "123456789/99999"),
                        india_code_item(title, "CENTRAL", "123456789/12345"),
                    ]
                }
            }
        }
    }


class LegalRetrievalTests(unittest.TestCase):
    @patch("services.legal_retrieval.urlopen")
    def test_retrieves_official_act_metadata_without_sending_document_text(self, mock_urlopen):
        title = "Dishonour of cheque for insufficiency, etc., of funds in the account."
        mock_urlopen.return_value = FakeResponse(india_code_payload(title))
        retriever = IndiaCodeRetriever()

        references, warning = retriever.retrieve(
            "What does this cheque notice mean?",
            "Cheque returned unpaid. [PHONE REDACTED]",
        )

        request = mock_urlopen.call_args.args[0]
        params = parse_qs(urlparse(request.full_url).query)
        self.assertEqual(warning, "")
        self.assertEqual(
            references[0]["title"],
            "Section 138 — Dishonour of cheque for insufficiency, etc., of funds in the account. "
            "(The Negotiable Instruments Act, 1881)",
        )
        self.assertEqual(
            references[0]["url"],
            "https://indiacode.gov.in/handle/123456789/12345",
        )
        self.assertEqual(references[0]["year"], "1881")
        self.assertEqual(references[0]["jurisdiction"], "Central")
        self.assertNotIn("PHONE", params["query"][0])
        self.assertEqual(params["embed"], ["objects", "objects.indexableObject"])

    @patch("services.legal_retrieval.urlopen")
    def test_reports_when_india_code_is_unavailable(self, mock_urlopen):
        mock_urlopen.side_effect = URLError("unavailable")

        references, warning = IndiaCodeRetriever().retrieve("cheque notice")

        self.assertEqual(references, [])
        self.assertIn("could not be reached", warning)

    @patch("services.legal_retrieval.urlopen")
    def test_does_not_query_for_an_unmatched_topic(self, mock_urlopen):
        references, warning = IndiaCodeRetriever().retrieve("Can you help me?")

        self.assertEqual(references, [])
        self.assertEqual(warning, "")
        mock_urlopen.assert_not_called()


if __name__ == "__main__":
    unittest.main()
