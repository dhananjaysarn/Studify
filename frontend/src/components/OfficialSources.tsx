type Src = { name: string; url: string; note: string };
const GROUPS: Record<string, { title: string; items: Src[] }> = {
  scholarships: { title: "Scholarships: official portals", items: [
    { name: "National Scholarship Portal (India)", url: "https://scholarships.gov.in", note: "Central & state government scholarships, apply online" },
    { name: "AICTE scholarships", url: "https://www.aicte-india.org/schemes/students-development-schemes", note: "Pragati, Saksham and other technical-education schemes" },
    { name: "Buddy4Study", url: "https://www.buddy4study.com", note: "Searchable list of scholarships with deadlines" }] },
  papers: { title: "Question papers & syllabus: official boards", items: [
    { name: "MSBTE (diploma, Maharashtra)", url: "https://msbte.org.in", note: "Official syllabus (I-Scheme/K-Scheme) and model answers" },
    { name: "NPTEL", url: "https://nptel.ac.in", note: "Free IIT/IISc course material and exam practice" },
    { name: "SWAYAM", url: "https://swayam.gov.in", note: "Government MOOCs with certificates" }] },
  material: { title: "Trusted free study material", items: [
    { name: "MIT OpenCourseWare", url: "https://ocw.mit.edu", note: "Full university course notes and assignments" },
    { name: "OpenStax", url: "https://openstax.org", note: "Free peer-reviewed textbooks" },
    { name: "Internet Archive", url: "https://archive.org", note: "Free-to-borrow and public-domain books" }] },
};
export default function OfficialSources({ group }: { group: keyof typeof GROUPS }) {
  const g = GROUPS[group];
  return (
    <section className="mb-6 rounded-2xl border p-4">
      <h3 className="font-semibold">{g.title}</h3>
      <p className="text-xs opacity-70">Verified official sites. Studify links to them and does not copy their content.</p>
      <ul className="mt-3 space-y-2">{g.items.map((s) => (
        <li key={s.url} className="text-sm"><a href={s.url} target="_blank" rel="noreferrer" className="font-medium underline">{s.name}</a><span className="block text-xs opacity-70">{s.note}</span></li>))}</ul>
    </section>
  );
}
