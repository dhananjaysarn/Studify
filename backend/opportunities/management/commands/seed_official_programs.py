from django.core.management.base import BaseCommand

from opportunities.models import Opportunity

# Program-level entries that point students to the OFFICIAL site. No deadlines, amounts or eligibility rules are
# stated here because they change every year; last_verified is left empty so the app shows "not verified yet".
PROGRAMS = [
    ("National Scholarship Portal (NSP)", "Government of India", "Scholarship", "https://scholarships.gov.in", "Central and state scholarship schemes are applied for here. Check the portal for the current cycle."),
    ("AICTE student development schemes", "AICTE", "Scholarship", "https://www.aicte-india.org/schemes/students-development-schemes", "Scholarships for technical-education students. Check AICTE for current schemes and eligibility."),
    ("SWAYAM free online courses", "Government of India (MoE)", "Course", "https://swayam.gov.in", "Free university-level courses with optional proctored certification exams."),
    ("NPTEL courses and certification", "IITs and IISc", "Certification", "https://nptel.ac.in", "Free engineering and science courses; certification exams run on published dates."),
    ("Smart India Hackathon", "Ministry of Education", "Hackathon", "https://www.sih.gov.in", "National hackathon for students. Registration windows are announced on the official site."),
    ("Google Summer of Code", "Google", "Internship", "https://summerofcode.withgoogle.com", "Paid open-source programme for students and beginners. Timeline is published each year."),
    ("MLH hackathons", "Major League Hacking", "Hackathon", "https://mlh.io", "Season list of student hackathons, many online."),
    ("Internshala internships", "Internshala", "Internship", "https://internshala.com", "Internship and fresher job listings in India."),
]


class Command(BaseCommand):
    help = "Add official program links (idempotent). They show as 'not verified yet' until staff verify them."

    def handle(self, *args, **opts):
        made = 0
        for title, org, kind, url, note in PROGRAMS:
            _, created = Opportunity.objects.get_or_create(title=title, organization=org, defaults={
                "opportunity_type": kind, "official_url": url, "description": note, "source": "Official website", "mode": "Online"})
            made += created
        self.stdout.write(self.style.SUCCESS(f"{made} added, {len(PROGRAMS) - made} already present."))
