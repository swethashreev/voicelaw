class RiskAssessor:
    def __init__(self):
        pass
        
    def assess_risk(self, text: str, legal_context: str, classification: dict = None) -> dict:
        """
        Determines danger level.
        Returns 'High danger' (Red), 'Medium danger' (Yellow), 'Low danger' (Green),
        or 'Non-Legal Document' (Info/Neutral) for academic certificates, receipts, etc.
        """
        # If document is not a legal case or notice
        if classification and not classification.get("is_legal", True):
            doc_type = classification.get("detected_type", "Educational / Non-Legal Document")
            return {
                "level": "Non-Legal Document",
                "color": "Info",
                "title": "NO CLEAR LEGAL NOTICE IDENTIFIED",
                "action": f"An automated check classified this as {doc_type} and did not identify a clear legal dispute. This check can be wrong; verify any official instructions or deadlines with a qualified adviser.",
                "is_legal": False
            }

        text_lower = text.lower()
        context_lower = legal_context.lower()
        
        if "arrest" in text_lower or "criminal" in text_lower or "fir" in text_lower or "police" in text_lower:
            return {
                "level": "High danger",
                "color": "Red",
                "title": "HIGH ATTENTION · HUMAN REVIEW SUGGESTED",
                "action": "The text mentions police or criminal-process terms. This automated check cannot assess your legal position; contact a qualified lawyer or legal-aid service promptly and do not ignore official dates.",
                "is_legal": True
            }
        elif "bail" in text_lower or "court notice" in text_lower or "dishonour" in context_lower or "138" in text_lower:
            return {
                "level": "Medium danger",
                "color": "Yellow",
                "title": "POTENTIALLY TIME-SENSITIVE · CHECK THE NOTICE",
                "action": "Check the exact deadline and date of service shown in the document. Deadlines vary by matter; ask a qualified adviser whether a response is required and by when.",
                "is_legal": True
            }
        else:
            return {
                "level": "Low danger",
                "color": "Green",
                "title": "ROUTINE REVIEW · CHECK DATES AND DETAILS",
                "action": "Review the claims and keep supporting records. This keyword-based check may miss urgency, so verify all stated dates and instructions before deciding what to do.",
                "is_legal": True
            }
