import json
import time
from typing import Optional
from urllib.parse import urlencode
from urllib.request import Request, urlopen


INDIA_CODE_API = "https://indiacode.gov.in/server/api/discover/search/objects"
INDIA_CODE_ITEM_URL = "https://indiacode.gov.in/handle"

SECTION_SEARCHES = (
    (
        "The Negotiable Instruments Act, 1881",
        (
            "cheque",
            "dishonour",
            "dishonor",
            "section 138",
            "138",
            "காசோலை",
            "चेक",
            "చెక్",
            "ചെക്ക്",
            "ಚೆಕ್",
        ),
        (("Dishonour of cheque for insufficiency",),),
    ),
    (
        "The Consumer Protection Act, 2019",
        (
            "consumer",
            "refund",
            "warranty",
            "defective",
            "service provider",
            "நுகர்வோர்",
            "उपभोक्ता",
            "వినియోగదారు",
            "ഉപഭോക്തൃ",
            "ಗ್ರಾಹಕ",
        ),
        (("Manner in which complaint shall be made",),),
    ),
    (
        "The Transfer of Property Act, 1882",
        (
            "jointly owned",
            "joint ownership",
            "co-owner",
            "coowner",
            "வாரிசு",
            "கூட்டு உரிமை",
            "संयुक्त मालिक",
            "సహ యాజమాన్యం",
            "സംയുക്ത ഉടമസ്ഥത",
            "ಜಂಟಿ ಮಾಲೀಕತ್ವ",
        ),
        (
            ("Transfer by one co-owner",),
            ("Transfer by co-owners of share in common property",),
        ),
    ),
    (
        "The Transfer of Property Act, 1882",
        (
            "landlord",
            "tenant",
            "rent",
            "lease",
            "eviction",
            "vacate",
            "வாடகை",
            "किराया",
            "అద్దె",
            "വാടക",
            "ಬಾಡಿಗೆ",
        ),
        (
            ("Duration of certain leases",),
            ("Waiver of notice to quit",),
        ),
    ),
    (
        "The Bharatiya Nagarik Suraksha Sanhita, 2023",
        (
            "fir",
            "police",
            "arrest",
            "bail",
            "cognizable",
            "காவல்",
            "கைது",
            "பிணை",
            "पुलिस",
            "गिरफ्तार",
            "जमानत",
            "పోలీసు",
            "అరెస్టు",
            "జామీను",
            "പോലീസ്",
            "അറസ്റ്റ്",
            "ಜಾಮೀನು",
            "ಬಂಧನ",
        ),
        (("Information in cognizable cases",),),
    ),
)


class IndiaCodeRetriever:
    def __init__(self, timeout: float = 8.0, cache_seconds: int = 3600):
        self.timeout = timeout
        self.cache_seconds = cache_seconds
        self._cache: dict[str, tuple[float, Optional[dict]]] = {}

    @staticmethod
    def _metadata_value(metadata: dict, key: str) -> str:
        values = metadata.get(key, [])
        if not values:
            return ""
        if isinstance(values, list):
            return str(values[0].get("value", "")).strip()
        return str(values).strip()

    def _find_section(self, act_name: str, section_title: str) -> Optional[dict]:
        cache_key = f"{act_name}|{section_title}"
        cached = self._cache.get(cache_key)
        if cached and cached[0] > time.monotonic():
            return cached[1]

        params = urlencode(
            [
                ("page", "0"),
                ("size", "20"),
                ("query", f"dc.title:{section_title}"),
                ("dsoType", "ITEM"),
                ("embed", "objects"),
                ("embed", "objects.indexableObject"),
            ]
        )
        request = Request(
            f"{INDIA_CODE_API}?{params}",
            headers={"Accept": "application/hal+json"},
        )
        with urlopen(request, timeout=self.timeout) as response:
            payload = json.loads(response.read().decode("utf-8"))

        results = (
            payload.get("_embedded", {})
            .get("searchResult", {})
            .get("_embedded", {})
            .get("objects", [])
        )
        selected = None
        for result in results:
            item = result.get("_embedded", {}).get("indexableObject", {})
            metadata = item.get("metadata", {})
            title = self._metadata_value(metadata, "dc.title")
            source_act = self._metadata_value(metadata, "dc.identifier.act_name")
            collection = self._metadata_value(metadata, "dc.identifier.collection")
            jurisdiction = self._metadata_value(metadata, "dc.identifier.state_name")
            section_number = self._metadata_value(metadata, "dc.identifier.section_number")
            handle = item.get("handle", "")
            if (
                source_act.casefold() != act_name.casefold()
                or collection.upper() != "SECTION"
                or jurisdiction.upper() != "CENTRAL"
                or section_title.casefold() not in title.casefold()
                or not section_number
                or not handle
            ):
                continue
            selected = {
                "title": f"Section {section_number} — {title} ({source_act})",
                "url": f"{INDIA_CODE_ITEM_URL}/{handle}",
                "act_number": self._metadata_value(metadata, "dc.identifier.act_number"),
                "year": self._metadata_value(metadata, "dc.date.act_year"),
                "jurisdiction": "Central",
            }
            break

        self._cache[cache_key] = (time.monotonic() + self.cache_seconds, selected)
        return selected

    def retrieve(self, question: str, document_text: str = "") -> tuple[list[dict], str]:
        search_text = f"{question}\n{document_text}".casefold()
        relevant_searches = [
            (act_name, section_titles)
            for act_name, keywords, section_titles in SECTION_SEARCHES
            if any(keyword.casefold() in search_text for keyword in keywords)
        ][:4]
        if not relevant_searches:
            return [], ""

        references = []
        try:
            for act_name, section_titles in relevant_searches:
                for (section_title,) in section_titles:
                    section = self._find_section(act_name, section_title)
                    if section and section not in references:
                        references.append(section)
        except (OSError, TimeoutError, ValueError, json.JSONDecodeError):
            return [], (
                "India Code could not be reached for this turn. Do not present any provision, "
                "citation, or current-law status as verified."
            )

        if not references:
            return [], (
                "No matching central section record was retrieved from India Code. Do not invent "
                "a provision or treat the topic match as evidence that a specific section applies."
            )
        return references, ""
