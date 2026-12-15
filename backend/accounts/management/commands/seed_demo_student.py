from datetime import date, time, timedelta

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from academics.models import AcademicProfile, AttendanceRecord, Result, Subject, TimetableItem
from assignments.models import Assignment
from career.models import CareerProfile, Certification, Project, ResumeData, Skill
from documents.models import Document
from exams.models import Exam
from learning.models import Note, StudyMaterial
from notifications.models import Notification
from opportunities.models import Opportunity, OpportunityApplication
from productivity.models import Goal, ProductivityTask, RoadmapItem
from accounts.models import UserProfile


User = get_user_model()


class Command(BaseCommand):
    help = "Create or update the complete Studify development student dataset."

    email = "demo@studify.app"
    password = "StudifyDemo2026!"

    @transaction.atomic
    def handle(self, *args, **options):
        user, created = User.objects.get_or_create(
            username=self.email,
            defaults={
                "email": self.email,
                "first_name": "Aarav Mehta",
                "is_active": True,
            },
        )
        user.email = self.email
        user.first_name = "Aarav Mehta"
        user.is_active = True
        user.set_password(self.password)
        user.save()

        today = timezone.localdate()
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.phone = "+91 98765 43210"
        profile.location = "Pune, Maharashtra"
        profile.college = "Government Polytechnic, Pune"
        profile.course = "Computer Engineering"
        profile.semester = "V"
        profile.target_role = "Full-Stack Developer"
        profile.about = (
            "Computer engineering diploma student building accessible, reliable web "
            "products with React, Django, and PostgreSQL."
        )
        profile.avatar = "https://api.dicebear.com/9.x/initials/svg?seed=Aarav%20Mehta"
        profile.save()

        subjects = {}
        subject_data = (
            ("Database Management Systems", "DBMS", "Prof. Patil", 78, "Normalization", "Practice functional dependencies", 12, 9),
            ("Operating Systems", "OSY", "Prof. Shah", 64, "Process Scheduling", "Revise scheduling algorithms", 14, 9),
            ("Software Testing", "STE", "Prof. More", 71, "Test Case Design", "Complete the authentication test set", 10, 7),
            ("Computer Networks", "CN", "Prof. Desai", 58, "Cloud Networking", "Watch the VPC routing lecture", 11, 6),
        )
        for name, code, faculty, progress, topic, action, total, completed in subject_data:
            subject, _ = Subject.objects.update_or_create(
                student=user,
                code=code,
                defaults={
                    "name": name,
                    "faculty": faculty,
                    "progress": progress,
                    "current_topic": topic,
                    "next_action": action,
                    "syllabus_total": total,
                    "syllabus_completed": completed,
                },
            )
            subjects[code] = subject

        AcademicProfile.objects.update_or_create(
            student=user,
            defaults={"semester": "V", "cgpa": "8.20", "attendance_target": 75},
        )
        for code, attended, missed in (("DBMS", 41, 4), ("OSY", 34, 11), ("STE", 40, 5), ("CN", 38, 7)):
            subject = subjects[code]
            for offset in range(attended + missed):
                AttendanceRecord.objects.update_or_create(
                    student=user,
                    subject=subject,
                    session_date=today - timedelta(days=offset * 2 + 1),
                    defaults={"attended": offset < attended},
                )

        timetable = (
            ("Monday", "DBMS", time(9, 0), time(10, 0), "B-204"),
            ("Tuesday", "OSY", time(11, 0), time(12, 0), "A-106"),
            ("Wednesday", "STE", time(10, 0), time(11, 0), "Lab-2"),
            ("Thursday", "CN", time(14, 0), time(15, 0), "B-108"),
        )
        for day, code, start, end, room in timetable:
            TimetableItem.objects.update_or_create(
                student=user,
                subject=subjects[code],
                day=day,
                defaults={"start_time": start, "end_time": end, "room": room, "faculty": subjects[code].faculty},
            )

        for code, marks, grade in (("DBMS", 84, "A"), ("OSY", 76, "A"), ("STE", 72, "B+"), ("CN", 81, "A")):
            Result.objects.update_or_create(
                student=user,
                subject=subjects[code],
                semester="IV",
                defaults={"marks": marks, "total_marks": 100, "grade": grade},
            )

        assignments = (
            ("DBMS Normalization Case Study", "DBMS", 1, "in_progress", "high", 82),
            ("Process Scheduling Comparison", "OSY", 3, "not_started", "high", 0),
            ("Authentication Test Case Design", "STE", 6, "not_started", "medium", 0),
            ("Cloud VPC and Subnet Design", "CN", 10, "not_started", "low", 0),
            ("SQL Audit Trigger Implementation", "DBMS", 14, "completed", "medium", 100),
        )
        for title, code, days, status, priority, progress in assignments:
            Assignment.objects.update_or_create(
                student=user,
                title=title,
                defaults={
                    "description": f"Complete the practical {subjects[code].name} exercise and document your reasoning.",
                    "subject": subjects[code].name,
                    "subject_id": code.lower(),
                    "deadline": timezone.now() + timedelta(days=days),
                    "status": status,
                    "priority": priority,
                    "progress": progress,
                },
            )

        exams = (
            ("Operating Systems", "OSY", 12, time(11, 0), "Mid-term", 58, ["Processes", "Scheduling", "Deadlocks"]),
            ("Database Management Systems", "DBMS", 18, time(10, 0), "Mid-term", 72, ["ER Model", "Normalization", "SQL"]),
        )
        for subject, code, days, exam_time, exam_type, progress, syllabus in exams:
            Exam.objects.update_or_create(
                student=user,
                subject=subject,
                date=today + timedelta(days=days),
                defaults={"subject_id": code.lower(), "time": exam_time, "exam_type": exam_type, "progress": progress, "syllabus": syllabus},
            )

        materials = (
            ("DBMS Normalization Notes", "PDF", "DBMS", "Prof. Patil", True, True, ["exam", "normalization"]),
            ("CPU Scheduling and Concurrency", "Presentation", "OSY", "Prof. Shah", False, True, ["scheduling", "exam"]),
            ("Authentication Testing Patterns", "Reference Link", "STE", "ISTQB", True, False, ["testing", "security"]),
            ("Cloud Networking Fundamentals", "Video", "CN", "NPTEL", False, False, ["cloud", "networks"]),
            ("Operating Systems 2025 PYQ", "Previous Question Paper", "OSY", "College Exam Cell", True, True, ["pyq", "deadlock"]),
            ("Django REST API Patterns", "Notes", "DBMS", "Aarav's study notes", False, True, ["django", "backend"]),
        )
        for title, material_type, subject, source, favorite, saved, tags in materials:
            StudyMaterial.objects.update_or_create(
                student=user,
                title=title,
                defaults={
                    "description": f"Curated development study material for {subject}.",
                    "subject": subject,
                    "material_type": material_type,
                    "source": source,
                    "tags": tags,
                    "favorite": favorite,
                    "saved": saved,
                    "url": "https://developer.mozilla.org/" if material_type == "Reference Link" else "",
                },
            )

        notes = (
            ("Normalization checklist", "DBMS", "A practical checklist for identifying partial and transitive dependencies before decomposition.", ["dbms", "exam"]),
            ("Round Robin quick revision", "OSY", "Use a time quantum of 2ms, draw the ready queue, then calculate waiting and turnaround time.", ["os", "revision"]),
            ("Test design heuristics", "STE", "Combine boundary value analysis with equivalence partitions for high-signal authentication tests.", ["testing"]),
            ("VPC design decisions", "CN", "Keep application servers private and expose only the load balancer through public subnets.", ["cloud", "network"]),
        )
        for title, subject, content, tags in notes:
            Note.objects.update_or_create(
                student=user,
                title=title,
                defaults={"subject": subject, "content": content, "tags": tags, "favorite": title == "Normalization checklist"},
            )

        goals = (
            ("Complete semester DBMS revision", "academic", 72, "in_progress", "high", 21),
            ("Ship Studify portfolio case study", "career", 48, "in_progress", "high", 35),
            ("Practice 30 coding problems", "technical", 40, "in_progress", "medium", 28),
            ("Maintain 85% weekly study consistency", "personal", 80, "on_track", "medium", 14),
        )
        for title, category, progress, status, priority, days in goals:
            Goal.objects.update_or_create(
                student=user,
                title=title,
                defaults={"category": category, "progress": progress, "status": status, "priority": priority, "timeframe": "This semester", "deadline": today + timedelta(days=days)},
            )

        tasks = (
            ("Finish DBMS normalization diagrams", "high", False, 1),
            ("Review OS scheduling flashcards", "medium", False, 2),
            ("Solve one SQL query challenge", "medium", True, 0),
            ("Update portfolio project README", "low", False, 5),
            ("Watch cloud networking lecture", "low", True, 0),
        )
        for title, priority, completed, days in tasks:
            ProductivityTask.objects.update_or_create(
                student=user,
                title=title,
                defaults={"priority": priority, "completed": completed, "due_date": today + timedelta(days=days)},
            )

        roadmap = (
            ("Strengthen SQL and database design", 1, "Completed", -14),
            ("Build production Django APIs", 2, "Current", 18),
            ("Ship and document Studify portfolio", 3, "Planned", 35),
            ("Prepare for full-stack internships", 4, "Planned", 60),
        )
        for title, stage, status, days in roadmap:
            RoadmapItem.objects.update_or_create(
                student=user,
                title=title,
                defaults={"stage": stage, "status": status, "target_date": today + timedelta(days=days), "dependencies": [], "resources": ["Learn", "AI Mentor"]},
            )

        skills = (
            ("Python", "Backend", "Intermediate", 78, "Django APIs and automation projects"),
            ("React", "Frontend", "Intermediate", 74, "Studify dashboard and reusable components"),
            ("Django REST Framework", "Backend", "Intermediate", 68, "Authentication and domain APIs"),
            ("SQL", "Data", "Advanced", 82, "Normalization, joins, and query optimization"),
            ("TypeScript", "Frontend", "Developing", 61, "Typed React feature work"),
            ("Docker", "DevOps", "Developing", 45, "Local API and database environments"),
            ("Git", "Tools", "Intermediate", 76, "Feature branches and review workflow"),
        )
        for name, category, level, progress, evidence in skills:
            Skill.objects.update_or_create(
                student=user,
                name=name,
                defaults={"category": category, "level": level, "progress": progress, "target": 85, "evidence": evidence},
            )

        projects = (
            ("Studify Student OS", "A full-stack student productivity and learning operating system.", ["React", "TypeScript", "Django"], "Full-stack developer", "In progress", 72),
            ("Campus Resource Finder", "Searchable resource directory for diploma students.", ["React", "Django", "PostgreSQL"], "Product engineer", "In progress", 55),
            ("Secure Notes CLI", "A small encrypted notes utility for study workflows.", ["Python", "SQLite"], "Developer", "Completed", 100),
        )
        for name, description, technologies, role, status, progress in projects:
            Project.objects.update_or_create(
                student=user,
                name=name,
                defaults={"description": description, "technologies": technologies, "role": role, "status": status, "progress": progress, "milestones": ["Plan", "Build", "Test", "Document"], "links": []},
            )

        certifications = (
            ("Python for Everybody", "University of Michigan", "Completed", 100, "2025"),
            ("AWS Cloud Practitioner", "Amazon Web Services", "In progress", 42, "2026"),
            ("ISTQB Foundation preparation", "ISTQB", "Planned", 12, "2026"),
        )
        for name, issuer, status, progress, year in certifications:
            Certification.objects.update_or_create(
                student=user,
                name=name,
                defaults={"issuer": issuer, "status": status, "progress": progress, "date": year, "skills": ["Python", "Cloud"] if "AWS" in name else ["Testing"]},
            )

        CareerProfile.objects.update_or_create(
            student=user,
            defaults={
                "role": "Full-Stack Developer",
                "industry": "EdTech & SaaS",
                "readiness": 68,
                "target_date": "June 2027",
                "career_goal": "Earn a full-stack internship and grow into a product-focused software engineer.",
                "match_score": 81,
            },
        )
        ResumeData.objects.update_or_create(
            student=user,
            defaults={
                "summary": "Computer engineering diploma student building dependable full-stack products with React, TypeScript, Django, and SQL.",
                "education": [{"institution": "Government Polytechnic, Pune", "degree": "Diploma in Computer Engineering", "year": "2027"}],
                "achievements": ["Built Studify Student OS", "Maintained 8.2 CGPA", "Completed 120 coding practice problems"],
                "links": [{"label": "GitHub", "url": "https://github.com/aarav-mehta"}, {"label": "LinkedIn", "url": "https://linkedin.com/in/aarav-mehta"}],
            },
        )

        opportunities = (
            ("Frontend Developer Intern", "Microsoft", "Internship", "Hyderabad", "Hybrid", 30, ["React", "TypeScript"], "Build accessible product experiences with a frontend engineering team."),
            ("Google Summer of Code", "Google Open Source", "Internship", "Remote", "Remote", 45, ["Python", "Git"], "Contribute to a real open-source organization with experienced maintainers."),
            ("Smart India Hackathon", "Ministry of Education", "Hackathon", "India", "Hybrid", 22, ["React", "Python"], "Solve a public-impact problem with a multidisciplinary student team."),
            ("AWS Educate Cloud Foundations", "Amazon Web Services", "Course", "Online", "Remote", 90, ["Docker", "Python"], "Build foundational cloud knowledge through guided labs."),
            ("TCS CodeVita", "Tata Consultancy Services", "Competition", "India", "Online", 55, ["Python", "SQL"], "Competitive programming challenge for engineering students."),
            ("Reliance Foundation Scholarship", "Reliance Foundation", "Scholarship", "India", "Online", 18, ["Git"], "Financial support and mentoring for eligible undergraduate students."),
        )
        for title, organization, kind, location, mode, days, required_skills, description in opportunities:
            opportunity, _ = Opportunity.objects.update_or_create(
                title=title,
                organization=organization,
                defaults={
                    "description": description,
                    "opportunity_type": kind,
                    "category": "Technology",
                    "location": location,
                    "mode": mode,
                    "deadline": today + timedelta(days=days),
                    "eligibility": "Current diploma or undergraduate student with a demonstrated interest in technology.",
                    "requirements": ["Updated profile", "Resume", "Relevant project"],
                    "skills": required_skills,
                    "official_url": "https://www.linkedin.com/jobs/",
                    "source": "Studify development catalogue",
                },
            )
            status = "Saved" if title in {"Frontend Developer Intern", "AWS Educate Cloud Foundations"} else "New"
            OpportunityApplication.objects.update_or_create(student=user, opportunity=opportunity, defaults={"status": status, "next_action": "Review requirements and prepare your resume."})

        notifications = (
            ("assignment", "DBMS assignment due soon", "Your normalization case study is due tomorrow. Continue where you left off.", "/learn"),
            ("exam", "OS mid-term preparation", "You have 12 days to review scheduling and deadlocks.", "/learn"),
            ("career", "A strong opportunity match", "The Microsoft frontend internship matches your React and TypeScript skills.", "/discover"),
            ("learning", "Keep your learning streak", "You completed two study tasks this week. Keep the momentum going.", "/grow"),
        )
        for notification_type, title, message, link in notifications:
            Notification.objects.update_or_create(
                student=user,
                title=title,
                defaults={"notification_type": notification_type, "message": message, "link": link, "read": False},
            )

        payload = b"Studify development study plan"
        document = Document.objects.filter(student=user, filename="Semester V Study Plan.txt").first()
        if document is None:
            document = Document(student=user, filename="Semester V Study Plan.txt", content_type="text/plain", size=len(payload))
        if not document.file:
            document.file.save("semester-v-study-plan.txt", ContentFile(payload), save=False)
        document.content_type = "text/plain"
        document.size = len(payload)
        document.subject = "Computer Engineering"
        document.status = "COMPLETED"
        document.summary = "Semester V study plan covering DBMS, operating systems, testing, and networks."
        document.metadata = ["Prioritize DBMS normalization", "Revise OS scheduling", "Practice one SQL problem daily"]
        document.save()

        self.stdout.write(self.style.SUCCESS(
            f"Demo student ready: {self.email} / {self.password} "
            f"({'created' if created else 'updated'})"
        ))
