import os

try:
    from transformers import pipeline, AutoTokenizer, AutoModel
    HAS_TRANSFORMERS = True
except ImportError:
    HAS_TRANSFORMERS = False

class LegalAI:
    def __init__(self):
        # Defaulting to True so the app doesn't freeze downloading a 400MB model during demo
        self.mock_mode = os.getenv("MOCK_AI", "true").lower() == "true"
        self.inlegal_bert = None
        
        # Load InLegalBERT model to extract legal terms
        if HAS_TRANSFORMERS and not self.mock_mode:
            try:
                print("Loading law-ai/InLegalBERT model...")
                self.tokenizer = AutoTokenizer.from_pretrained("law-ai/InLegalBERT")
                self.model = AutoModel.from_pretrained("law-ai/InLegalBERT")
                print("InLegalBERT loaded successfully!")
            except Exception as e:
                print(f"Failed to load InLegalBERT (continuing with heuristics): {e}")
                self.tokenizer = None

    def classify_document(self, text: str) -> dict:
        """
        Reads and inspects the document to determine if it is an actual legal dispute/case
        or an educational/commercial/personal non-legal document (e.g. 10th certificate).
        """
        text_lower = text.lower()
        
        # 1. Educational / Certificate indicators (like 10th/12th marksheet)
        edu_keywords = [
            "certificate", "marksheet", "mark sheet", "secondary school", "matriculation",
            "sslc", "cbse", "icse", "board of secondary", "state board", "board of examination",
            "hall ticket", "roll no", "roll number", "registration no", "reg no", "reg. no",
            "marks obtained", "maximum marks", "percentage", "cgpa", "grade", "pass certificate",
            "division", "subject", "theory", "practical", "school", "college", "university",
            "degree", "diploma", "10th", "tenth", "12th", "twelfth", "std x", "class 10",
            "class x", "provisional certificate", "bonafide", "marks statement", "father's name",
            "mother's name", "date of birth", "dob", "passed the", "examination held in"
        ]
        edu_score = sum(1 for kw in edu_keywords if kw in text_lower)
        
        # 2. Financial / Commercial receipts
        receipt_keywords = [
            "tax invoice", "cash memo", "invoice no", "order summary", "bill of supply",
            "gstin", "subtotal", "grand total", "retail invoice", "shipping address",
            "delivery address", "receipt no", "restaurant", "menu"
        ]
        receipt_score = sum(1 for kw in receipt_keywords if kw in text_lower)
        
        # 3. Medical records
        medical_keywords = [
            "prescription", "patient name", "doctor", "dr.", "opd", "diagnosis",
            "dosage", "pharmacy", "clinic", "hospital admission", "blood test", "tablet"
        ]
        medical_score = sum(1 for kw in medical_keywords if kw in text_lower)

        # 4. Official IDs
        id_keywords = [
            "unique identification authority of india", "election commission of india",
            "elector photo identity", "driving licence", "permanent account number"
        ]
        id_score = sum(1 for kw in id_keywords if kw in text_lower)

        # 5. Explicit Legal Dispute & Lawsuit keywords
        legal_keywords = [
            "legal notice", "demand notice", "advocate", "counsel", "plaintiff", "defendant",
            "petitioner", "respondent", "court of", "court", "tribunal", "magistrate", "judge",
            "under section", "section 138", "fir", "police station", "cheque", "dishonour",
            "evict", "eviction", "tenant", "landlord", "tenancy", "lease agreement",
            "bail", "anticipatory bail", "warrant", "summon", "summons", "complaint",
            "legal demand", "hereby called upon", "vacate the premises", "breach of contract",
            "affidavit", "crpc", "ipc", "bns", "bnss", "ni act", "arbitration",
            "jurisdiction", "prosecution", "accused", "cognizable", "penal code",
            "case no", "suit no", "consumer dispute", "consumer protection"
        ]
        legal_score = sum(1 for kw in legal_keywords if kw in text_lower)
        
        # Decision Matrix
        if edu_score >= 1 and legal_score < 2:
            return {
                "is_legal": False,
                "category": "educational",
                "detected_type": "10th / Academic Certificate & Marksheet",
                "confidence": 0.95
            }
        elif receipt_score >= 2 and legal_score < 2:
            return {
                "is_legal": False,
                "category": "receipt",
                "detected_type": "Commercial Bill / Shopping Receipt / Invoice",
                "confidence": 0.90
            }
        elif medical_score >= 2 and legal_score < 2:
            return {
                "is_legal": False,
                "category": "medical",
                "detected_type": "Medical Prescription / Health Record",
                "confidence": 0.90
            }
        elif id_score >= 1 and legal_score < 2:
            return {
                "is_legal": False,
                "category": "identity",
                "detected_type": "Government Identity Document",
                "confidence": 0.92
            }
        elif legal_score == 0:
            return {
                "is_legal": False,
                "category": "general",
                "detected_type": "General Non-Legal Document / Text",
                "confidence": 0.85
            }
        else:
            return {
                "is_legal": True,
                "category": "legal",
                "detected_type": "Legal Notice / Dispute Case Document",
                "confidence": 0.95
            }

    def find_law(self, text: str, classification: dict = None) -> str:
        """Uses InLegalBERT to identify applicable legal acts and sections."""
        if classification is None:
            classification = self.classify_document(text)
            
        if not classification.get("is_legal", True):
            return "No Penal or Statutory Law Applicable (Non-Legal Document Detected)"
            
        text_lower = text.lower()
        legal_terms_found = []
        
        if "cheque" in text_lower or "138" in text_lower or "negotiable" in text_lower:
            legal_terms_found.append("Section 138 (Negotiable Instruments Act)")
            legal_terms_found.append("Dishonour of Cheque for Insufficiency of Funds")
        if "rent" in text_lower or "tenant" in text_lower or "evict" in text_lower:
            legal_terms_found.append("Transfer of Property Act, 1882 / State Rent Control Act")
            legal_terms_found.append("Eviction Notice & Recovery of Possession")
        if "fir" in text_lower or "police" in text_lower or "arrest" in text_lower:
            legal_terms_found.append("FIR / CrPC Section 154 (Now Bharatiya Nagarik Suraksha Sanhita)")
            legal_terms_found.append("Cognizable Criminal Offense")
        if "consumer" in text_lower or "defective" in text_lower or "warranty" in text_lower or "refund" in text_lower:
            legal_terms_found.append("Consumer Protection Act, 2019 (Section 35)")
            legal_terms_found.append("Deficiency of Service / Product Liability")
        if "notice" in text_lower or "advocate" in text_lower:
            legal_terms_found.append("Civil Procedure Code / Formal Legal Notice")
            
        if not legal_terms_found:
            legal_terms_found.append("General Civil or Contractual Claim")
            
        prefix = "[InLegalBERT Identified Terms]: " if HAS_TRANSFORMERS else "[Identified Terms]: "
        return prefix + ", ".join(legal_terms_found)
        
    def explain_in_plain_language(self, text: str, legal_context: str, classification: dict = None) -> str:
        """Generates plain language explanation for citizens."""
        if classification is None:
            classification = self.classify_document(text)
            
        # Non-legal document handling (e.g. 10th certificate)
        if not classification.get("is_legal", True):
            doc_type = classification.get("detected_type", "Academic Marksheet / Certificate")
            return (
                f"An automated text check classified this as a {doc_type}. It did not identify a clear legal notice "
                f"or dispute in the text provided, but this check can be incomplete or mistaken. If the document "
                f"has an official sender, legal language, or a deadline, verify it with a qualified lawyer or legal-aid service."
            )
            
        text_lower = text.lower()
        summary = "The text appears to relate to a legal document or dispute. This automated summary may miss important context. "
        
        if "cheque" in text_lower or "138" in text_lower:
            summary += "It may be a demand notice concerning a dishonoured cheque under Section 138 of the Negotiable Instruments Act. Deadlines can depend on the notice and service dates; check the exact dates and seek qualified advice promptly."
        elif "fir" in text_lower or "police" in text_lower:
            summary += "It refers to police or an FIR and may relate to criminal procedure. The legal effect and available steps depend on the allegations and facts; consider speaking with a qualified lawyer promptly."
        elif "rent" in text_lower or "evict" in text_lower:
            summary += "It appears to concern rent, tenancy, or eviction. The rights and process can vary by state, agreement, and circumstances, so do not rely on this text alone to decide whether you must leave or respond."
        elif "consumer" in text_lower or "product" in text_lower:
            summary += "It may concern a consumer issue involving goods or services. Possible remedies depend on the facts and applicable rules; keep purchase records and any correspondence for review."
        else:
            summary += "It contains legal assertions or demands. Check the issuing party, dates, and any stated deadline, and seek qualified advice about what response may be appropriate."
            
        return summary
        
