import re

class PrivacyFilter:
    def __init__(self):
        # Pattern-based redaction is limited to common identifiers, not names or addresses.
        self.aadhaar_pattern = r'\b\d{4}\s?\d{4}\s?\d{4}\b'
        self.phone_pattern = r'\b(?:\+?91|0)?[6-9]\d{9}\b'
        self.pan_pattern = r'\b[A-Z]{5}\d{4}[A-Z]\b'
        self.email_pattern = r'\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b'
        
    def anonymize(self, text: str) -> str:
        """Redacts common Indian identifier and contact patterns."""
        text = re.sub(self.aadhaar_pattern, '[AADHAAR REDACTED]', text)
        text = re.sub(self.phone_pattern, '[PHONE REDACTED]', text)
        text = re.sub(self.pan_pattern, '[PAN REDACTED]', text, flags=re.IGNORECASE)
        text = re.sub(self.email_pattern, '[EMAIL REDACTED]', text, flags=re.IGNORECASE)
        return text
