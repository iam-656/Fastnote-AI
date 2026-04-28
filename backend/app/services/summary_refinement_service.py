import json
import google.generativeai as genai
from app.core.config import settings

class SummaryRefinementService:
    def __init__(self):
        # We configure the API key inside the function to avoid race conditions
        pass

    async def refine_summary(self, summary_ai: dict, style: str = "executive") -> dict:
        """
        Takes the original raw summary JSON, removes repetition, merges bullets,
        and applies a specific stylistic tone.
        """
        genai.configure(api_key=settings.GEMINI_API_KEY_SUMMARY)
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        style_instructions = {
            "executive": "Use a highly professional, high-level corporate tone. Focus strictly on strategic outcomes and major blockers.",
            "concise": "Use an ultra-short, direct tone. Strip out all fluff, pleasantries, and minor details. Keep it as brief as possible.",
            "detailed": "Provide a comprehensive, granular breakdown. Include nuances, specific numbers, and minor decisions discussed.",
            "action-focused": "Prioritize next steps and deliverables above all else. Frame the summary around what needs to happen next and who is responsible."
        }
        
        instruction = style_instructions.get(style.lower(), style_instructions["executive"])
        
        prompt = (
            "You are an expert executive assistant. Please refine and polish the following meeting summary data. "
            "Your goals are: 1) Remove any repetition, 2) Merge similar or redundant bullet points, 3) Enforce clean structure. "
            f"STYLE INSTRUCTION: {instruction}\n\n"
            "You must return ONLY valid JSON matching exactly this structure (no markdown fences):\n"
            "{\n"
            '  "tldr": "string",\n'
            '  "bullet_summary": ["string"],\n'
            '  "key_decisions": ["string"],\n'
            '  "action_items": [{"text": "string", "owner": "string", "dueDate": "string"}]\n'
            "}\n\n"
            f"Original Summary Payload:\n{json.dumps(summary_ai, indent=2)}"
        )
        
        config = genai.GenerationConfig(
            response_mime_type="application/json"
        )
        
        print(f"[Refinement] Running refinement with style: {style}")
        response = model.generate_content(prompt, generation_config=config)
        content = response.text.strip()
        
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        return json.loads(content)

summary_refinement_service = SummaryRefinementService()
