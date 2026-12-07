import json
import os
import unittest
from unittest.mock import patch

from services.legal_chat import LegalAssistantNotConfigured, LegalChatAssistant


class FakeResponse:
    def __init__(self, payload):
        self.payload = json.dumps(payload).encode("utf-8")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def read(self):
        return self.payload


class LegalChatTests(unittest.TestCase):
    @patch.dict(os.environ, {"OPENAI_API_KEY": "test-key", "OPENAI_MODEL": "test-model"})
    @patch("services.legal_chat.urlopen")
    def test_sends_document_history_language_and_retrieved_sources(self, mock_urlopen):
        mock_urlopen.return_value = FakeResponse(
            {"choices": [{"message": {"content": "Let me clarify one detail first."}}]}
        )
        assistant = LegalChatAssistant()
        history = [
            {"role": "user", "content": "I received a property notice."},
            {"role": "assistant", "content": "Which state is this in?"},
        ]
        references = [
            {
                "title": "The Transfer of Property Act, 1882",
                "url": "https://indiacode.gov.in/handle/123456789/123",
                "year": "1882",
            }
        ]

        reply = assistant.respond(
            "The tenant must vacate within 15 days.",
            "It is jointly owned.",
            history,
            "ta-IN",
            references,
            "",
        )

        request = mock_urlopen.call_args.args[0]
        payload = json.loads(request.data.decode("utf-8"))
        self.assertEqual(reply, "Let me clarify one detail first.")
        self.assertEqual(payload["messages"][0]["role"], "system")
        self.assertIn("entirely in Tamil", payload["messages"][0]["content"])
        self.assertIn("Transfer of Property Act", payload["messages"][0]["content"])
        self.assertEqual(payload["messages"][1:3], history)
        self.assertIn("<document>", payload["messages"][-1]["content"])
        self.assertIn("It is jointly owned.", payload["messages"][-1]["content"])

    @patch.dict(os.environ, {}, clear=True)
    def test_requires_an_explicit_provider_key(self):
        assistant = LegalChatAssistant()

        with self.assertRaises(LegalAssistantNotConfigured):
            assistant.respond("", "I received a notice.", [], "en-IN", [], "")


if __name__ == "__main__":
    unittest.main()
