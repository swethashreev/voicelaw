import unittest

from services.privacy_filter import PrivacyFilter


class PrivacyFilterTests(unittest.TestCase):
    def test_redacts_common_identifiers_and_contact_patterns(self):
        source = "Aadhaar 1234 5678 9012; phone 9876543210; PAN ABCDE1234F; me@example.in"

        scrubbed = PrivacyFilter().anonymize(source)

        self.assertIn("[AADHAAR REDACTED]", scrubbed)
        self.assertIn("[PHONE REDACTED]", scrubbed)
        self.assertIn("[PAN REDACTED]", scrubbed)
        self.assertIn("[EMAIL REDACTED]", scrubbed)
        self.assertNotIn("1234 5678 9012", scrubbed)
        self.assertNotIn("9876543210", scrubbed)
        self.assertNotIn("ABCDE1234F", scrubbed)
        self.assertNotIn("me@example.in", scrubbed)


if __name__ == "__main__":
    unittest.main()
