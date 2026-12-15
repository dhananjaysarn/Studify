from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import CareerProfile, Certification, InterviewAttempt, Project, ResumeData, Skill
from .serializers import CertificationSerializer, CareerProfileSerializer, ProjectSerializer, ResumeSerializer, SkillSerializer


class CareerProfileView(viewsets.ViewSet):
    permission_classes = (permissions.IsAuthenticated,)

    def retrieve(self, request, pk=None):
        profile, _ = CareerProfile.objects.get_or_create(student=request.user)
        return Response(CareerProfileSerializer(profile).data)

    def partial_update(self, request, pk=None):
        profile, _ = CareerProfile.objects.get_or_create(student=request.user)
        serializer = CareerProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ResumeView(viewsets.ViewSet):
    permission_classes = (permissions.IsAuthenticated,)

    def retrieve(self, request, pk=None):
        resume, _ = ResumeData.objects.get_or_create(student=request.user)
        return Response(ResumeSerializer(resume).data)

    def partial_update(self, request, pk=None):
        resume, _ = ResumeData.objects.get_or_create(student=request.user)
        serializer = ResumeSerializer(resume, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class OwnedModelViewSet(viewsets.ModelViewSet):
    permission_classes = (permissions.IsAuthenticated,)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)


class SkillViewSet(OwnedModelViewSet):
    serializer_class = SkillSerializer

    def get_queryset(self):
        return Skill.objects.filter(student=self.request.user)


class ProjectViewSet(OwnedModelViewSet):
    serializer_class = ProjectSerializer

    def get_queryset(self):
        return Project.objects.filter(student=self.request.user)


class CertificationViewSet(OwnedModelViewSet):
    serializer_class = CertificationSerializer

    def get_queryset(self):
        return Certification.objects.filter(student=self.request.user)


INTERVIEW_QUESTIONS = (
    {"id": "technical-deadlock", "category": "technical", "difficulty": "medium", "question": "Explain deadlock and how it can be prevented."},
    {"id": "technical-react", "category": "technical", "difficulty": "medium", "question": "How does React reconciliation reduce unnecessary DOM work?"},
    {"id": "hr-teamwork", "category": "hr", "difficulty": "easy", "question": "Tell us about a time you solved a difficult team problem."},
    {"id": "role-fullstack", "category": "roleSpecific", "difficulty": "hard", "question": "How would you design a reliable React and Django application?"},
)


class InterviewQuestionView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        category = request.query_params.get("category")
        questions = [item for item in INTERVIEW_QUESTIONS if not category or item["category"] == category]
        return Response(questions)


class InterviewAttemptView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        attempts = InterviewAttempt.objects.filter(student=request.user)
        return Response([
            {
                "id": item.id,
                "question_id": item.question_id,
                "category": item.category,
                "difficulty": item.difficulty,
                "answer": item.answer,
                "score": item.score,
                "feedback": item.feedback,
                "submitted_at": item.submitted_at,
            }
            for item in attempts
        ])

    def post(self, request):
        question_id = str(request.data.get("question_id", "")).strip()
        answer = str(request.data.get("answer", "")).strip()
        question = next((item for item in INTERVIEW_QUESTIONS if item["id"] == question_id), None)
        if question is None:
            return Response({"message": "Interview question not found."}, status=status.HTTP_404_NOT_FOUND)
        if not answer:
            return Response({"message": "Answer is required."}, status=status.HTTP_400_BAD_REQUEST)
        score = min(100, max(10, min(90, len(answer) // 8)))
        feedback = "Good structure. Add a concrete example and measurable outcome."
        if len(answer) >= 240:
            score = min(100, score + 10)
            feedback = "Strongly structured answer with enough detail. Add one measurable outcome to make it more persuasive."
        attempt = InterviewAttempt.objects.create(
            student=request.user,
            question_id=question["id"],
            category=question["category"],
            difficulty=question["difficulty"],
            answer=answer,
            score=score,
            feedback=feedback,
        )
        return Response({
            "id": attempt.id,
            "score": attempt.score,
            "feedback": attempt.feedback,
            "submitted_at": attempt.submitted_at,
        }, status=status.HTTP_201_CREATED)
