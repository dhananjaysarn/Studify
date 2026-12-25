import json
import re

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .style import style_rule
from . import usage as ai_usage
from .models import Conversation, Message
from .services import generate_ai_response, generate_verified_response
from .context import StudentContextService


# Answers where a wrong detail hurts a student are checked by several AI services and merged into one final answer.
# Override with AI_VERIFY_TASKS="a,b" (empty = none). Any request can also ask for it with "verify": true.
def verify_wanted(task: str, flag) -> bool:
    import os
    if str(flag).lower() in ("1", "true", "yes"):
        return True
    tasks = os.getenv("AI_VERIFY_TASKS", "paper_answers,doubt,exam_questions,career_roadmap,interview_feedback")
    return task in {t.strip() for t in tasks.split(",") if t.strip()}


class AIConfigurationError(Exception):
    pass


def generate_with_gemini(prompt: str, previous_interaction_id: str = "", verify: bool = False) -> tuple[str, str]:
    try:
        if verify:
            return generate_verified_response(prompt, previous_interaction_id)
        return generate_ai_response(prompt, previous_interaction_id)
    except (ValueError, OSError) as exc:
        raise AIConfigurationError("AI service is temporarily unavailable.") from exc


class AIBudgetMixin:
    """Binds the signed-in student to every AI call made while serving the request, and refuses when today's token allowance is used up."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        ai_usage.bind(request.user)
        try:
            ai_usage.check_quota(request.user)
        except ai_usage.QuotaExceeded as exc:
            from rest_framework.exceptions import Throttled

            raise Throttled(detail=str(exc)) from exc


class UsageView(APIView):
    """GET /ai/usage/ - the student's own token use; admins can add ?scope=all for the whole site, including estimated cost."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        from accounts.permissions import get_role

        days = min(90, max(1, int(request.query_params.get("days", 30) or 30))) if str(request.query_params.get("days", "30")).isdigit() else 30
        if request.query_params.get("scope") == "all":
            if get_role(request.user) not in ("admin", "super_admin"):
                return Response({"message": "Admins only."}, status=status.HTTP_403_FORBIDDEN)
            return Response(ai_usage.summary(None, days))
        return Response(ai_usage.summary(request.user.id, days))


class ChatView(AIBudgetMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)
    throttle_scope = "ai"

    def post(self, request):
        message = str(request.data.get("message", "")).strip()
        if not message:
            return Response({"message": "Message is required."}, status=status.HTTP_400_BAD_REQUEST)
        if len(message) > 8000:
            return Response({"message": "Message is too long."}, status=status.HTTP_400_BAD_REQUEST)

        conversation_id = request.data.get("conversation_id")
        if conversation_id:
            conversation = Conversation.objects.filter(id=conversation_id, student=request.user).first()
            if conversation is None:
                return Response({"message": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)
        else:
            conversation = Conversation.objects.create(student=request.user, title=message[:80])

        student_message = Message.objects.create(conversation=conversation, role="student", content=message)
        history = list(conversation.messages.order_by("-created_at").values("role", "content")[:12])
        conversation_prompt = "\n".join(f"{item['role']}: {item['content']}" for item in reversed(history))
        context = StudentContextService(request.user).build(request.data.get("context_areas"))
        user_context = str(request.data.get("context_text", "")).strip()[:4000]
        prompt = f"Authorized student context:\n{context}\n"
        if user_context:
            prompt += f"\nUser-provided context:\n{user_context}\n"
        prompt += f"\n{conversation_prompt}{style_rule(request.data)}"
        try:
            provider_result = generate_with_gemini(
                "You are Studify's educational assistant. Answer clearly and safely. "
                "Do not claim access to information that is not in the conversation.\n\n" + prompt,
                conversation.provider_interaction_id,
                verify=str(request.data.get("verify", "")).lower() in ("1", "true", "yes"),
            )
        except AIConfigurationError as exc:
            # Nothing was answered: remove what this attempt saved so a retry does not leave duplicate questions or empty chats.
            student_message.delete()
            if not conversation_id:
                conversation.delete()
            return Response({"message": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        if isinstance(provider_result, tuple):
            answer, interaction_id = provider_result
        else:
            answer, interaction_id = provider_result, ""
        assistant = Message.objects.create(conversation=conversation, role="assistant", content=answer)
        conversation.provider_interaction_id = interaction_id
        conversation.save(update_fields=("provider_interaction_id", "updated_at"))
        return Response({
            "conversation_id": str(conversation.id),
            "message": {
                "id": str(assistant.id),
                "role": assistant.role,
                "content": assistant.content,
                "created_at": assistant.created_at,
                "structured": {},
                "actions": [],
            },
        }, status=status.HTTP_201_CREATED)


class ConversationListView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        conversations = Conversation.objects.filter(student=request.user)
        return Response([
            {
                "id": str(item.id),
                "title": item.title,
                "created_at": item.created_at,
                "updated_at": item.updated_at,
            }
            for item in conversations
        ])


class ConversationDetailView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self, request, conversation_id):
        return Conversation.objects.filter(id=conversation_id, student=request.user).first()

    def get(self, request, conversation_id):
        conversation = self.get_object(request, conversation_id)
        if conversation is None:
            return Response({"message": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response({
            "id": str(conversation.id),
            "title": conversation.title,
            "messages": [
                {
                    "id": str(message.id),
                    "role": message.role,
                    "content": message.content,
                    "structured": message.structured,
                    "created_at": message.created_at,
                }
                for message in conversation.messages.all()
            ],
        })

    def delete(self, request, conversation_id):
        conversation = self.get_object(request, conversation_id)
        if conversation is None:
            return Response({"message": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)
        conversation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


FORMAT_RULES = {
    "auto": "Pick the clearest format for the question.",
    "flash_notes": "Reply as flash notes: 5-8 crisp bullets, key terms first.",
    "short": "Reply as a short answer: 2-4 sentences.",
    "long": "Reply as a detailed long answer with intro, explanation, example and conclusion.",
    "steps": "Reply step by step.",
    "eli5": "Explain simply, like to a beginner, with an everyday analogy.",
    "flashcards": "Also produce 4-8 flashcards in 'cards'.",
    "quiz": "Also produce a 3-5 question MCQ quiz in 'quiz'.",
}

TASK_PROMPTS = {
    "assist": 'Act as a warm, conversational study/career mentor for the page the student is on. Use the page data given. JSON: {"answer": str, "bullets": [str], "cards": [{"front": str, "back": str}], "quiz": [{"q": str, "options": [str], "answer_index": int, "explanation": str}], "follow_ups": [str], "actions": [{"label": str, "route": "/learn|/grow|/career|/discover|/profile"}]} (leave unused fields empty)',
    "doubt": 'Explain the student\'s doubt step by step at their level. JSON: {"answer": str, "steps": [str], "example": str, "sources": [str]}',
    "quiz": 'Create an MCQ quiz. JSON: {"questions": [{"q": str, "options": [str,str,str,str], "answer_index": int, "explanation": str}]}',
    "flashcards": 'Create flashcards. JSON: {"cards": [{"front": str, "back": str}]}',
    "study_plan": 'Create a day-by-day study plan fitting the stated hours and exam date. JSON: {"days": [{"day": str, "blocks": [{"time": str, "topic": str, "activity": str}]}], "tips": [str]}',
    "syllabus": 'List the standard syllabus units and topics for this course/semester with the most exam-relevant topics flagged. JSON: {"units": [{"name": str, "topics": [str], "important": [str]}], "note": str}',
    "repeated_topics": 'List the most frequently examined topics and typical problem types for this subject, with a worked solution outline for each. JSON: {"topics": [{"topic": str, "frequency": "high|medium|low", "problem_type": str, "solution_outline": str}]}',
    "paper_answers": 'Answer each given exam question in the requested style (flash = 1-2 lines, easy = simple short, long = detailed exam answer). JSON: {"answers": [{"q": str, "answer": str}]}',
    "results_tips": 'Analyse the marks and give specific, actionable ways to improve. JSON: {"summary": str, "weak_subjects": [str], "tips": [str]}',
    "career_roadmap": 'Give a skill-gap analysis and month-wise roadmap for the target role. JSON: {"industry": str, "required_skills": [str], "gaps": [str], "roadmap": [{"month": str, "focus": str, "outcomes": [str]}], "resume_tips": [str]}',
    "interview_questions": 'Give technical, HR and role-specific interview questions. JSON: {"technical": [str], "hr": [str], "role_specific": [str]}',
    "interview_feedback": 'Evaluate the candidate\'s answer honestly. JSON: {"score": int, "strengths": [str], "improvements": [str], "better_answer": str}',
}

SAFETY_RULES = (
    "You are Studify's study assistant. Be accurate. Base answers on well-established, "
    "verifiable knowledge (NCERT, university syllabi, MIT OCW, official documentation). "
    "Never invent exam papers, URLs, statistics, or past-paper content; if unsure, say so in a 'note'. "
    "Adapt depth to the learner profile and recent learner signals. "
    "Respond with ONLY valid JSON matching the schema, no markdown fences."
)


def parse_model_json(text: str):
    """Models often wrap JSON in ```fences``` or add a sentence before/after it. Returns a dict, or None when there is none."""
    cleaned = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    try:
        value = json.loads(cleaned)
        return value if isinstance(value, dict) else None
    except json.JSONDecodeError:
        pass
    decoder = json.JSONDecoder()
    for match in list(re.finditer(r"\{", cleaned))[:25]:
        try:
            value, _ = decoder.raw_decode(cleaned[match.start():])
        except json.JSONDecodeError:
            continue
        if isinstance(value, dict):
            return value
    return None


class ToolView(AIBudgetMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)
    throttle_scope = "ai"  # every call costs money: cap per student

    def post(self, request):
        task = str(request.data.get("task", ""))
        if task not in TASK_PROMPTS:
            return Response({"message": "Unknown task."}, status=status.HTTP_400_BAD_REQUEST)
        payload = json.dumps(request.data.get("input", {}))[:6000]
        learner = json.dumps(request.data.get("learner", {}))[:3000]
        from storage import docstore
        recent = docstore.find(request.user.id, "activity", limit=15)
        signals = json.dumps([{"type": r["data"].get("type"), "detail": r["data"].get("detail")} for r in recent] or request.data.get("signals", []))[:2000]
        extra = ""
        if task == "assist":
            fmt = FORMAT_RULES.get(str(request.data.get("format", "auto")), FORMAT_RULES["auto"])
            extra = (f"\nCurrent page: {str(request.data.get('page', ''))[:40]}\nPage data: {json.dumps(request.data.get('page_data', {}), default=str)[:3500]}"
                     f"\nConversation so far: {json.dumps(request.data.get('history', []))[:3000]}\nFormat instruction: {fmt}")
        context = StudentContextService(request.user).build(None)
        prompt = (
            f"{SAFETY_RULES}\n\nTask schema: {TASK_PROMPTS[task]}\n\n"
            f"Learner profile: {learner}\nRecent learner signals: {signals}\n"
            f"Account context: {json.dumps(context, default=str)[:3000]}\n\nInput: {payload}{extra}{style_rule(request.data)}"
        )
        try:
            if verify_wanted(task, request.data.get("verify")):
                text, _ = generate_verified_response(prompt)
            else:
                text, _ = generate_ai_response(prompt)
        except (ValueError, OSError):
            return Response({"message": "AI service is temporarily unavailable."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        result = parse_model_json(text)
        if result is None:
            result = {"answer": text}
        return Response({"task": task, "result": result})


TASK_PROMPTS["exam_questions"] = (
    'Create a realistic exam practice set of the MOST IMPORTANT, most frequently examined questions for the given subject/topics/difficulty. '
    'Mix single-answer (radio), multiple-answer (checkbox) and true/false. Every question must have an unambiguous correct answer. '
    'JSON: {"questions": [{"q": str, "type": "single|multi|truefalse", "options": [str], "answers": [int], "marks": int, "topic": str, "explanation": str}], "note": str}'
)


MAX_IMAGE_BYTES = 4 * 1024 * 1024
MAGIC = {b"\xff\xd8\xff": "image/jpeg", b"\x89PNG\r\n\x1a\n": "image/png", b"RIFF": "image/webp"}


def sniff_image(data: bytes):
    """Trust the bytes, not the filename or the client's content-type."""
    for sig, mime in MAGIC.items():
        if data.startswith(sig):
            return mime if mime != "image/webp" or data[8:12] == b"WEBP" else None
    return None


class PhotoDoubtView(AIBudgetMixin, APIView):
    """Photo of a question -> step-by-step explanation."""
    permission_classes = (permissions.IsAuthenticated,)
    throttle_scope = "photo"

    def post(self, request):
        from .services import generate_ai_response_with_image

        file = request.FILES.get("image")
        if file is None:
            return Response({"message": "Attach a photo of the question."}, status=status.HTTP_400_BAD_REQUEST)
        if file.size > MAX_IMAGE_BYTES:
            return Response({"message": "Photo is too large. Use one under 4 MB."}, status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        data = file.read()
        mime = sniff_image(data)
        if mime is None:
            return Response({"message": "Use a JPG, PNG or WebP photo."}, status=status.HTTP_400_BAD_REQUEST)
        fmt = FORMAT_RULES.get(str(request.data.get("format", "steps")), FORMAT_RULES["steps"])
        extra = str(request.data.get("question", ""))[:500]
        prompt = (f"{SAFETY_RULES.split(' Respond with ONLY')[0]} The image is a student's question (textbook, notes or exam). "
                  f"Read it carefully. If any part is unreadable, say exactly which part instead of guessing. "
                  f"Solve it step by step and state the final answer clearly. {fmt} Student note: {extra}")
        try:
            answer = generate_ai_response_with_image(prompt, data, mime)
        except (ValueError, OSError):
            return Response({"message": "AI service is temporarily unavailable."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"answer": answer})


class StatusView(APIView):
    """GET /api/v1/ai/status/  -> which AI providers are configured and healthy (no AI call, no quota used).
    Add ?ping=1 to also send one tiny test question (cached for 60 seconds). Error details are for staff only."""

    permission_classes = (permissions.IsAuthenticated,)
    throttle_scope = "ai"

    def get(self, request):
        from django.core.cache import cache

        from .services import _last_used, describe_providers

        providers = describe_providers()
        body = {"providers": [{k: v for k, v in p.items() if request.user.is_staff or k not in ("last_error", "models")} for p in providers],
                "last_used": _last_used["name"] or None}
        if request.query_params.get("ping") == "1":
            cached = cache.get("ai-ping")
            if cached is None:
                try:
                    text, _ = generate_ai_response("Reply with the single word: OK")
                    cached = {"ok": True, "reply": text[:60]}
                except (ValueError, OSError) as exc:
                    cached = {"ok": False, "error": str(exc)[:300] if request.user.is_staff else "AI service is temporarily unavailable."}
                cache.set("ai-ping", cached, 60)
            body.update(cached)
            return Response(body, status=status.HTTP_200_OK if cached["ok"] else status.HTTP_503_SERVICE_UNAVAILABLE)
        body["ok"] = any(p["active"] and p["cooldown_seconds"] == 0 for p in providers)
        return Response(body)
