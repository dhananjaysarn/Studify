import type { OpportunityType } from "../types";

/** Text for the button that opens an opportunity's official page. */
export function getExternalActionLabel(type: OpportunityType): string {
  switch (type) {
    case "Hackathon": return "Register Officially";
    case "Course": return "Enroll Officially";
    case "Certification": return "Visit Official Website";
    case "Scholarship":
    case "Job":
    case "Internship":
    case "Competition":
    default: return "Apply Officially";
  }
}
