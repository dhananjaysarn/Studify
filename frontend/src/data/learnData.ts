import type {
  ExternalResource,
  ImportantQuestion,
  PaperAttempt,
  PaperQuestion,
  PracticalLab,
  QuestionPaper,
} from "../types";

// ============================================================
// 1. REUSABLE QUESTION BANK FOR EXAMS & SOLVERS
// ============================================================

export const questionBank: PaperQuestion[] = [
  // OS - Questions
  {
    id: "q-os-1",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Deadlock",
    question: "Which of the following is NOT one of the Coffman conditions required for a deadlock to occur?",
    type: "MCQ",
    marks: 2,
    difficulty: "Easy",
    options: [
      "Mutual Exclusion",
      "Hold and Wait",
      "Preemptive Resource Allocation",
      "Circular Wait",
    ],
    correctAnswer: 2,
    modelAnswer: "Preemptive Resource Allocation is NOT a Coffman condition. The required condition is 'No Preemption' (resources cannot be forcibly taken away from a process).",
    explanation: "The four Coffman conditions are: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. If preemption is allowed, deadlock is prevented.",
    keywords: ["Coffman conditions", "No preemption", "Mutual exclusion", "Hold and wait", "Circular wait"],
    frequency: 4,
    recurrenceLabel: "Asked in: 2025, 2024, 2023 (High recurrence)",
    yearsAsked: [2025, 2024, 2023],
  },
  {
    id: "q-os-2",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Process Scheduling",
    question: "In CPU scheduling, Convoy Effect is primarily associated with which scheduling algorithm?",
    type: "MCQ",
    marks: 2,
    difficulty: "Easy",
    options: [
      "Round Robin (RR)",
      "First-Come First-Served (FCFS)",
      "Shortest Job First (SJF)",
      "Priority Scheduling",
    ],
    correctAnswer: 1,
    modelAnswer: "First-Come First-Served (FCFS) scheduling suffers from the Convoy Effect, where small processes wait behind a long CPU-bound process.",
    explanation: "When a CPU-intensive process occupies the CPU under non-preemptive FCFS, all I/O-bound processes sit idle in the ready queue, dragging down CPU and device utilization.",
    keywords: ["Convoy effect", "FCFS", "CPU-bound", "I/O bound", "non-preemptive"],
    frequency: 3,
    recurrenceLabel: "Asked in: 2024, 2022",
    yearsAsked: [2024, 2022],
  },
  {
    id: "q-os-3",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Deadlock",
    question: "Explain the four necessary conditions for deadlock occurrence with real-world computer resource examples.",
    type: "ShortAnswer",
    marks: 4,
    difficulty: "Medium",
    modelAnswer: "A deadlock happens if and only if four Coffman conditions hold simultaneously:\n1. Mutual Exclusion: At least one resource must be held in a non-shareable mode (e.g. Printer, write-lock on a database file).\n2. Hold and Wait: A process currently holding at least one resource is waiting to acquire additional resources held by others.\n3. No Preemption: Resources cannot be forcibly seized; they are released only voluntarily by the holding process upon task completion.\n4. Circular Wait: A closed chain of processes exists such that P0 waits for P1, P1 waits for P2, and Pn waits for P0.",
    explanation: "Each condition must be stated clearly with an operational example. For 4 marks, provide the 4 bullet points with definitions and an example.",
    keywords: ["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait", "Resource allocation graph"],
    rubric: [
      { criterion: "Listing and naming all 4 conditions", marks: 2, description: "0.5 mark for each correctly identified condition" },
      { criterion: "Concise definition & examples", marks: 2, description: "Concrete examples like printer, tape drive, or lock" },
    ],
    answerStructureTip: "4 Marks: Definition + 4 bullet points with names, conditions, and real resource examples.",
    frequency: 5,
    recurrenceLabel: "Asked in: 2025, 2024, 2023, 2022 (High recurrence)",
    yearsAsked: [2025, 2024, 2023, 2022],
  },
  {
    id: "q-os-4",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Deadlock",
    question: "Describe Banker's Algorithm for Deadlock Avoidance. State the data structures used (Available, Max, Allocation, Need) and explain the Safety Algorithm with a Resource Allocation Graph (RAG) context.",
    type: "LongAnswer",
    marks: 6,
    difficulty: "Exam Level",
    modelAnswer: "Banker's Algorithm is a deadlock avoidance algorithm for systems with multiple instances of each resource type.\n\nData Structures (for n processes and m resources):\n1. Available[m]: Vector indicating available units of resource type Rj.\n2. Max[n][m]: Matrix defining maximum demand of process Pi for resource Rj.\n3. Allocation[n][m]: Matrix defining currently allocated instances of Rj to Pi.\n4. Need[n][m]: Matrix where Need[i][j] = Max[i][j] - Allocation[i][j].\n\nSafety Algorithm Steps:\n1. Let Work = Available and Finish[i] = false for all i.\n2. Find an index i such that Finish[i] == false and Need[i] <= Work. If no such i exists, go to step 4.\n3. Work = Work + Allocation[i]; Finish[i] = true; repeat step 2.\n4. If Finish[i] == true for all i, the system is in a SAFE state; otherwise, UNSAFE.\n\nResource-Request Algorithm checks if Request <= Need and Request <= Available before pretending to allocate.",
    explanation: "This is a frequent 6-mark MSBTE question. The answer must present all 4 data structures, the Need calculation, and step-by-step pseudo-code for the Safety check.",
    keywords: ["Banker's algorithm", "Available", "Max", "Allocation", "Need", "Safety algorithm", "Safe sequence"],
    diagramRecommended: true,
    diagramDescription: "Resource Allocation Graph (RAG) showing circular wait versus safe assignment edges.",
    rubric: [
      { criterion: "Objective & concept definition", marks: 1 },
      { criterion: "4 Data structures and Need matrix equation", marks: 2 },
      { criterion: "Safety algorithm procedural steps", marks: 2 },
      { criterion: "Safe state vs Unsafe state distinction", marks: 1 },
    ],
    answerStructureTip: "6 Marks: Objective (1m) + Data structures (2m) + Safety procedure steps (2m) + Safe state definition (1m).",
    frequency: 4,
    recurrenceLabel: "Asked in: 2024, 2023, 2021",
    yearsAsked: [2024, 2023, 2021],
  },
  {
    id: "q-os-5",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Virtual Memory",
    question: "What is Belady's Anomaly? Which page replacement algorithm suffers from it?",
    type: "ShortAnswer",
    marks: 4,
    difficulty: "Medium",
    modelAnswer: "Belady's Anomaly is the phenomenon in virtual memory where increasing the number of physical page frames results in an INCREASE in the number of page faults for a given memory access pattern.\n\nIt primarily affects First-In, First-Out (FIFO) page replacement. Stack-based algorithms like LRU (Least Recently Used) and Optimal Replacement are immune to Belady's Anomaly because the set of pages in memory for n frames is always a subset of pages in n+1 frames.",
    explanation: "Students must clearly state the paradox: more frames = more faults, cite FIFO, and contrast with stack algorithms like LRU.",
    keywords: ["Belady's Anomaly", "FIFO", "Page fault", "Page frames", "Stack algorithm", "LRU"],
    rubric: [
      { criterion: "Definition of anomaly", marks: 2 },
      { criterion: "Algorithm identification (FIFO)", marks: 1 },
      { criterion: "Contrast with stack algorithms (LRU)", marks: 1 },
    ],
    frequency: 3,
    yearsAsked: [2024, 2022],
  },

  // DBMS - Questions
  {
    id: "q-db-1",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "Normalization",
    question: "A relation is in 2NF if and only if it is in 1NF and no non-prime attribute is dependent on a proper subset of any candidate key. This rule eliminates:",
    type: "MCQ",
    marks: 2,
    difficulty: "Easy",
    options: [
      "Transitive Dependency",
      "Partial Dependency",
      "Multivalued Dependency",
      "Join Dependency",
    ],
    correctAnswer: 1,
    modelAnswer: "2NF eliminates Partial Functional Dependency on composite candidate keys.",
    explanation: "1NF eliminates repeating groups. 2NF eliminates partial dependencies. 3NF eliminates transitive dependencies. BCNF eliminates all dependencies where the determinant is not a candidate key.",
    keywords: ["2NF", "Partial dependency", "Candidate key", "Non-prime attribute"],
    frequency: 5,
    recurrenceLabel: "Asked in: 2025, 2024, 2023 (High recurrence)",
    yearsAsked: [2025, 2024, 2023],
  },
  {
    id: "q-db-2",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "Transactions",
    question: "In database transaction management, which ACID property ensures that once a transaction commits, its updates persist even in the event of a power outage or crash?",
    type: "MCQ",
    marks: 2,
    difficulty: "Easy",
    options: [
      "Atomicity",
      "Consistency",
      "Isolation",
      "Durability",
    ],
    correctAnswer: 3,
    modelAnswer: "Durability guarantees that committed modifications survive system crashes and hardware power failures using write-ahead logging (WAL).",
    explanation: "Atomicity = all-or-nothing; Consistency = schema constraints; Isolation = concurrency independence; Durability = persistence across failures.",
    keywords: ["ACID", "Durability", "Transaction", "WAL", "Persistence"],
    frequency: 4,
    recurrenceLabel: "Asked in: 2024, 2023, 2022",
    yearsAsked: [2024, 2023, 2022],
  },
  {
    id: "q-db-3",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "Normalization",
    question: "Differentiate between 3NF and BCNF with a suitable functional dependency example. Why is BCNF considered stricter?",
    type: "ShortAnswer",
    marks: 4,
    difficulty: "Medium",
    modelAnswer: "Comparison between 3NF and BCNF:\n1. 3NF Condition: For every non-trivial functional dependency X -> Y, either X is a superkey OR Y is a prime attribute (part of a candidate key).\n2. BCNF Condition: For every non-trivial functional dependency X -> Y, X MUST be a superkey without exception.\n\nWhy BCNF is stricter:\nBCNF allows zero functional dependencies where the determinant is not a superkey, even if the right-hand attribute is prime. For example, in relation R(Student, Subject, Teacher) where (Student, Subject) -> Teacher and Teacher -> Subject, the relation is in 3NF (Subject is prime) but NOT in BCNF because Teacher is not a candidate key.",
    explanation: "State the mathematical rule for both, emphasize the 'prime attribute' relaxation in 3NF, and present the classic Student-Subject-Teacher counterexample.",
    keywords: ["3NF", "BCNF", "Superkey", "Prime attribute", "Transitive dependency", "Determinant"],
    rubric: [
      { criterion: "3NF definition & conditions", marks: 1.5 },
      { criterion: "BCNF condition", marks: 1.5 },
      { criterion: "Clarifying example showing difference", marks: 1 },
    ],
    diagramRecommended: true,
    diagramDescription: "Dependency diagram showing determinant X not being a candidate key.",
    answerStructureTip: "4 Marks: Definitions of 3NF & BCNF (2m) + Key difference (1m) + Concrete Schema Example (1m).",
    frequency: 5,
    recurrenceLabel: "Asked in: 2025, 2024, 2023, 2021 (High recurrence)",
    yearsAsked: [2025, 2024, 2023, 2021],
  },
  {
    id: "q-db-4",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "ER Modeling",
    question: "Explain Entity-Relationship (ER) modeling concepts: Entity, Weak Entity, Attributes (Composite, Multivalued, Derived), and Cardinality Ratios (1:1, 1:N, M:N) with standard diagrammatic notations.",
    type: "LongAnswer",
    marks: 6,
    difficulty: "Exam Level",
    modelAnswer: "ER Modeling represents the conceptual structure of a database:\n1. Entity: A real-world object distinguishable from others (represented by Rectangle). Weak Entity cannot be uniquely identified by its own attributes alone and depends on an identifying relationship (Double Rectangle).\n2. Attributes (Ellipse):\n   - Simple/Atomic: indivisible (e.g. Age).\n   - Composite: divided into subparts (e.g. Name -> First, Last).\n   - Multivalued: multiple values per entity (Double Ellipse, e.g. PhoneNumbers).\n   - Derived: computed from stored data (Dashed Ellipse, e.g. Age from DateOfBirth).\n3. Cardinality Constraints:\n   - 1:1 (One-to-One): e.g. Department has one Manager.\n   - 1:N (One-to-Many): e.g. Department employs many Employees.\n   - M:N (Many-to-Many): e.g. Students enroll in many Courses (requires junction table).",
    explanation: "Diagram notations must be mentioned (rectangles, diamonds, ellipses). Cover entity types, 4 attribute types, and 3 cardinality ratios.",
    keywords: ["ER Diagram", "Entity", "Weak Entity", "Multivalued", "Composite", "Derived", "Cardinality", "Diamond relationship"],
    diagramRecommended: true,
    diagramDescription: "ER diagram showing Student, Course, and Department with standard Chen notation.",
    rubric: [
      { criterion: "Entity & Weak Entity explanation + shapes", marks: 1.5 },
      { criterion: "Attribute categories (atomic, composite, multivalued, derived)", marks: 2.5 },
      { criterion: "Cardinality mapping ratios (1:1, 1:N, M:N)", marks: 2 },
    ],
    answerStructureTip: "6 Marks: Entity types (1.5m) + Attribute types with shapes (2.5m) + Cardinality ratios with real tables (2m).",
    frequency: 4,
    recurrenceLabel: "Asked in: 2024, 2023, 2022",
    yearsAsked: [2024, 2023, 2022],
  },

  // Software Testing - Questions
  {
    id: "q-ste-1",
    subjectId: "testing",
    subject: "Software Testing",
    topic: "Black Box Testing",
    question: "If an input field accepts age values between 18 and 60 (inclusive), which set of values represents the Boundary Value Analysis (BVA) test set?",
    type: "MCQ",
    marks: 2,
    difficulty: "Easy",
    options: [
      "10, 20, 30, 70",
      "17, 18, 19, 59, 60, 61",
      "18, 30, 45, 60",
      "0, 18, 60, 100",
    ],
    correctAnswer: 1,
    modelAnswer: "The BVA test set examines min-1, min, min+1, max-1, max, max+1: {17, 18, 19, 59, 60, 61}.",
    explanation: "Boundary Value Analysis tests extremes of input equivalence classes because errors are predominantly clustered at borders.",
    keywords: ["BVA", "Boundary Value Analysis", "Equivalence partitioning", "Test boundary"],
    frequency: 4,
    recurrenceLabel: "Asked in: 2025, 2024, 2022",
    yearsAsked: [2025, 2024, 2022],
  },
  {
    id: "q-ste-2",
    subjectId: "testing",
    subject: "Software Testing",
    topic: "Testing Fundamentals",
    question: "Differentiate between Verification and Validation in Software Engineering. Include the key question each asks and the phase of the STLC.",
    type: "ShortAnswer",
    marks: 4,
    difficulty: "Medium",
    modelAnswer: "Verification vs Validation:\n1. Verification:\n   - Question: 'Are we building the product right?'\n   - Definition: Static analysis evaluating work products (specifications, design documents, code walkthroughs) without executing program code.\n   - Activities: Reviews, walkthroughs, inspections.\n2. Validation:\n   - Question: 'Are we building the right product?'\n   - Definition: Dynamic testing executing actual software build against business requirements.\n   - Activities: Unit testing, integration testing, system testing, user acceptance testing (UAT).",
    explanation: "Must clearly list the core question, whether code execution happens (static vs dynamic), and standard activities for each.",
    keywords: ["Verification", "Validation", "Static testing", "Dynamic testing", "Reviews", "UAT", "Building product right"],
    rubric: [
      { criterion: "Verification explanation & key question", marks: 2 },
      { criterion: "Validation explanation & key question", marks: 2 },
    ],
    answerStructureTip: "4 Marks: Tabular comparison with 4 points: Question, Code Execution, Phase, and Sample Activities.",
    frequency: 4,
    recurrenceLabel: "Asked in: 2024, 2023, 2021",
    yearsAsked: [2024, 2023, 2021],
  },
  {
    id: "q-ste-3",
    subjectId: "testing",
    subject: "Software Testing",
    topic: "STLC",
    question: "Explain the Software Testing Life Cycle (STLC) phases from Requirement Analysis to Test Closure. What are the key deliverables for each phase?",
    type: "LongAnswer",
    marks: 6,
    difficulty: "Exam Level",
    modelAnswer: "Software Testing Life Cycle (STLC) consists of 6 sequential phases:\n1. Requirement Analysis: QA team studies requirements (SRS/user stories) and identifies testable aspects. Deliverable: RTM (Requirement Traceability Matrix).\n2. Test Planning: QA Lead determines test strategy, scope, tooling, estimation, and resource allocation. Deliverable: Test Plan Document.\n3. Test Case Development: Creation of detailed test cases, test data, and verification scripts. Deliverables: Test Cases, Test Data.\n4. Test Environment Setup: Hardware/software configuration replicating production. Deliverable: Ready Test Environment.\n5. Test Execution: Execution of test cases and logging defect bugs in JIRA/Bugzilla. Deliverable: Defect/Bug Reports, Execution Log.\n6. Test Closure: Test summary metrics, defect density, pass/fail rate, and sign-off meeting. Deliverable: Test Summary Report.",
    explanation: "All 6 phases must be stated in chronological order with respective input/output deliverables.",
    keywords: ["STLC", "Requirement Analysis", "Test Planning", "Test Case Development", "Test Execution", "Test Closure", "RTM", "Defect Report"],
    diagramRecommended: true,
    diagramDescription: "Linear STLC chevron lifecycle diagram showing 6 connected stages.",
    rubric: [
      { criterion: "All 6 phases correctly ordered", marks: 3 },
      { criterion: "Explanation of activities per phase", marks: 1.5 },
      { criterion: "Specific deliverables identified (RTM, Test Plan, Defect Report)", marks: 1.5 },
    ],
    answerStructureTip: "6 Marks: Lifecycle diagram/stages (1m) + 6 detailed phases with activities and deliverables (5m).",
    frequency: 5,
    recurrenceLabel: "Asked in: 2025, 2024, 2023 (High recurrence)",
    yearsAsked: [2025, 2024, 2023],
  },
];

// ============================================================
// 2. PREVIOUS YEAR QUESTION PAPERS (CORE FEATURE)
// ============================================================

export const previousYearPapers: QuestionPaper[] = [
  {
    id: "pyp-os-2025",
    title: "Operating Systems Winter Examination 2025",
    subjectId: "os",
    subject: "Operating Systems",
    year: 2025,
    semester: "Semester V",
    examType: "Winter",
    totalMarks: 20,
    durationMinutes: 45,
    board: "MSBTE / Polytechnic Board",
    pattern: "I-Scheme / 22516",
    officialUrl: "https://msbte.org.in/",
    source: "MSBTE Official Question Paper Portal",
    description: "Official MSBTE Diploma pattern paper covering CPU scheduling algorithms, Coffman deadlock conditions, Banker's safety procedure, and paging.",
    questions: [
      questionBank[0], // Deadlock Coffman MCQ (2m)
      questionBank[1], // FCFS Convoy MCQ (2m)
      questionBank[2], // 4 Coffman conditions (4m)
      questionBank[3], // Banker's algorithm (6m)
      questionBank[4], // Belady's Anomaly (4m)
      {
        id: "q-os-6",
        subjectId: "os",
        subject: "Operating Systems",
        topic: "Process Management",
        question: "State the purpose of Process Control Block (PCB) and list any 4 fields stored within it.",
        type: "ShortAnswer",
        marks: 2,
        difficulty: "Easy",
        modelAnswer: "A Process Control Block (PCB) is a kernel data structure containing all information about a specific process. 4 key fields: Process State, Program Counter (PC), CPU Registers, and Memory Management information (base/limit registers).",
        explanation: "Define PCB as data structure and mention at least 4 fields.",
        keywords: ["PCB", "Process Control Block", "Program Counter", "Process State", "CPU Registers"],
        yearsAsked: [2025, 2023],
      },
    ],
  },
  {
    id: "pyp-dbms-2024",
    title: "Database Systems University Annual Examination 2024",
    subjectId: "dbms",
    subject: "Database Systems",
    year: 2024,
    semester: "Semester V",
    examType: "Annual",
    totalMarks: 20,
    durationMinutes: 45,
    board: "State University Board",
    pattern: "Autonomous Curriculum",
    officialUrl: "https://msbte.org.in/",
    source: "University Examination Archive",
    description: "Covers normalization from 1NF to BCNF, ACID transaction guarantees, relational schema decomposition, and ER diagramming.",
    questions: [
      questionBank[5], // 2NF Partial dependency MCQ (2m)
      questionBank[6], // Durability ACID MCQ (2m)
      questionBank[7], // 3NF vs BCNF (4m)
      questionBank[8], // ER Modeling (6m)
      {
        id: "q-db-5",
        subjectId: "dbms",
        subject: "Database Systems",
        topic: "Transactions",
        question: "Explain the difference between Primary Key and Unique Key constraints in SQL with syntax examples.",
        type: "ShortAnswer",
        marks: 4,
        difficulty: "Easy",
        modelAnswer: "Primary Key uniquely identifies each row and NEVER permits NULL values; a table can have only ONE Primary Key. Unique Key prevents duplicate entries but allows one (or multiple depending on RDBMS) NULL value; a table can have MULTIPLE Unique Key constraints.",
        explanation: "Contrast nullability and count per table with SQL DDL snippets.",
        keywords: ["Primary Key", "Unique Key", "NULL", "SQL constraint"],
        yearsAsked: [2024, 2022],
      },
      {
        id: "q-db-6",
        subjectId: "dbms",
        subject: "Database Systems",
        topic: "SQL",
        question: "What is the difference between WHERE and HAVING clauses in SQL?",
        type: "ShortAnswer",
        marks: 2,
        difficulty: "Easy",
        modelAnswer: "WHERE filters rows before any groupings are applied and cannot use aggregate functions directly. HAVING filters grouped rows returned by GROUP BY and works directly with aggregate functions like COUNT(), SUM(), AVG().",
        explanation: "Emphasize row filtering vs aggregate group filtering.",
        keywords: ["WHERE", "HAVING", "GROUP BY", "Aggregate functions"],
        yearsAsked: [2024, 2023],
      },
    ],
  },
  {
    id: "pyp-ste-2023",
    title: "Software Testing Winter Examination 2023",
    subjectId: "testing",
    subject: "Software Testing",
    year: 2023,
    semester: "Semester V",
    examType: "Winter",
    totalMarks: 20,
    durationMinutes: 45,
    board: "MSBTE / Polytechnic Board",
    pattern: "I-Scheme / 22034",
    officialUrl: "https://msbte.org.in/",
    source: "MSBTE Testing Archive",
    description: "Covers Boundary Value Analysis, Equivalence Partitioning, Verification vs Validation, Defect life cycle, and STLC.",
    questions: [
      questionBank[9],  // BVA age MCQ (2m)
      questionBank[10], // Verification vs Validation (4m)
      questionBank[11], // STLC 6 phases (6m)
      {
        id: "q-ste-4",
        subjectId: "testing",
        subject: "Software Testing",
        topic: "Defect Management",
        question: "Describe the Defect Life Cycle (Bug Life Cycle) with key states: New, Assigned, Open, Fixed, Retest, Verified, Closed.",
        type: "ShortAnswer",
        marks: 4,
        difficulty: "Medium",
        modelAnswer: "Defect Life Cycle tracks a bug through its journey:\n1. New: Tester logs defect.\n2. Assigned: Lead assigns bug to developer.\n3. Open: Developer investigates defect.\n4. Fixed: Developer resolves code and deploys patch.\n5. Retest: Tester tests resolution in build.\n6. Verified: Bug is confirmed gone.\n7. Closed: Defect resolved and archived.\nAlternative states: Rejected, Deferred, Duplicate.",
        explanation: "List states chronologically with state transition conditions.",
        keywords: ["Defect life cycle", "New", "Assigned", "Fixed", "Retest", "Verified", "Closed"],
        diagramRecommended: true,
        diagramDescription: "State transition diagram of bug lifecycle.",
        yearsAsked: [2023, 2021],
      },
      {
        id: "q-ste-5",
        subjectId: "testing",
        subject: "Software Testing",
        topic: "Test Levels",
        question: "Which testing type is performed by end-users in their own environment before commercial release?",
        type: "MCQ",
        marks: 2,
        difficulty: "Easy",
        options: ["Alpha Testing", "Beta Testing", "Smoke Testing", "Sanity Testing"],
        correctAnswer: 1,
        modelAnswer: "Beta testing is conducted by real end-users in the external production environment before general availability.",
        explanation: "Alpha testing = internal user testing; Beta testing = external end-user field testing.",
        keywords: ["Beta testing", "Alpha testing", "User Acceptance Testing"],
        yearsAsked: [2023, 2022],
      },
      {
        id: "q-ste-6",
        subjectId: "testing",
        subject: "Software Testing",
        topic: "Regression",
        question: "Define Regression Testing and state when it is triggered.",
        type: "ShortAnswer",
        marks: 2,
        difficulty: "Easy",
        modelAnswer: "Regression Testing re-runs functional and non-functional tests to ensure that recent code commits, bug fixes, or enhancements have not broken previously working functionality.",
        explanation: "Focus on preventing side-effects after modifications.",
        keywords: ["Regression testing", "Bug fix", "Side effects", "Existing features"],
        yearsAsked: [2023, 2020],
      },
    ],
  },
  {
    id: "pyp-os-2024",
    title: "Operating Systems Summer Examination 2024",
    subjectId: "os",
    subject: "Operating Systems",
    year: 2024,
    semester: "Semester V",
    examType: "Summer",
    totalMarks: 20,
    durationMinutes: 45,
    board: "MSBTE / Polytechnic Board",
    pattern: "I-Scheme / 22516",
    officialUrl: "https://msbte.org.in/",
    source: "MSBTE Official Question Paper Portal",
    description: "Previous exam paper testing process synchronization, semaphores, Banker's algorithm, and page replacement.",
    questions: [
      questionBank[0], // Deadlock MCQ
      questionBank[2], // 4 Coffman conditions
      questionBank[3], // Banker's algorithm
      questionBank[4], // Belady's Anomaly
      {
        id: "q-os-7",
        subjectId: "os",
        subject: "Operating Systems",
        topic: "Synchronization",
        question: "Define Semaphore and explain wait() (P) and signal() (V) operations.",
        type: "ShortAnswer",
        marks: 4,
        difficulty: "Medium",
        modelAnswer: "A Semaphore is a synchronization tool consisting of an integer variable accessed only through atomic operations: wait() and signal().\n- wait(S): Decrements S. If S <= 0, process blocks.\n- signal(S): Increments S. If processes were blocked, one is unblocked.",
        explanation: "Include atomic definitions and distinguish Counting vs Binary semaphores.",
        keywords: ["Semaphore", "wait()", "signal()", "Atomic", "Mutual exclusion"],
        yearsAsked: [2024, 2022],
      },
    ],
  },
];

// ============================================================
// 3. IMPORTANT QUESTIONS WITH MARK-ORIENTED STRUCTURES
// ============================================================

export const importantQuestionsList: ImportantQuestion[] = [
  {
    id: "iq-os-1",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Deadlock",
    question: "Explain the four necessary conditions for deadlock occurrence with real-world computer resource examples.",
    marks: 6,
    importance: "Very Important",
    frequency: 5,
    recurrenceLabel: "High recurrence (Asked in 2025, 2024, 2023, 2022)",
    yearsAsked: [2025, 2024, 2023, 2022],
    difficulty: "Exam Level",
    recommendedAnswerLength: "1.5 pages (approx 250 words)",
    shortAnswer: "Deadlock requires 4 Coffman conditions: Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.",
    examAnswer: "A deadlock condition arises when a set of concurrent processes are permanently blocked because each holds resources that another process in the set requires.\n\nNecessary Conditions:\n1. Mutual Exclusion: At least one resource must be held in non-shareable mode (e.g. Dedicated tape drive, write-lock on DB row).\n2. Hold and Wait: A process holds at least one resource and is waiting for another resource held by another process.\n3. No Preemption: Resources cannot be forcibly seized from a process; they can only be released voluntarily.\n4. Circular Wait: A closed loop {P0, P1, ..., Pn} where P0 waits for P1, and Pn waits for P0.\n\nEliminating any ONE condition guarantees prevention.",
    keyPoints: [
      "Must state Coffman conditions by exact name",
      "Mention that all 4 MUST occur simultaneously for deadlock",
      "Give concrete resource examples (printers, locks, memory blocks)",
      "State how deadlock prevention targets breaking at least one condition",
    ],
    example: "Process P1 holds Printer and requests Disk; Process P2 holds Disk and requests Printer. Neither can proceed.",
    diagramRecommended: true,
    diagramSuggestion: "Resource Allocation Graph (RAG) with 2 processes and 2 resources forming a directed cycle.",
    keywords: ["Coffman conditions", "Mutual exclusion", "Hold and wait", "No preemption", "Circular wait", "RAG"],
    answerStructureAdvice: {
      marksLabel: "6 Marks Structure",
      structure: "1 Mark: Formal definition of deadlock\n3 Marks: 4 conditions explained with resource examples\n1 Mark: Circular Resource Allocation Graph (RAG)\n1 Mark: Prevention summary (breaking at least one condition)",
    },
  },
  {
    id: "iq-os-2",
    subjectId: "os",
    subject: "Operating Systems",
    topic: "Deadlock Avoidance",
    question: "Describe Banker's Algorithm for Deadlock Avoidance. State the data structures and safety check steps.",
    marks: 6,
    importance: "Very Important",
    frequency: 4,
    recurrenceLabel: "High recurrence (Asked in 2024, 2023, 2021)",
    yearsAsked: [2024, 2023, 2021],
    difficulty: "Exam Level",
    recommendedAnswerLength: "2 pages with matrices",
    shortAnswer: "Banker's Algorithm tests for safety by simulating maximum possible resource allocations before granting any request.",
    examAnswer: "Banker's Algorithm is a multi-resource deadlock avoidance algorithm. Whenever a process requests resources, the system checks whether granting it keeps the system in a SAFE state where all processes can eventually complete.\n\nData Structures:\n- Available[m]: Available instances per resource.\n- Max[n][m]: Max demand matrix.\n- Allocation[n][m]: Currently allocated instances.\n- Need[n][m] = Max - Allocation.\n\nSafety Algorithm: Initialize Work = Available, Finish[all] = false. Find process i where Finish[i] == false and Need[i] <= Work. If found, Work += Allocation[i], Finish[i] = true, repeat. If all Finish == true, safe.",
    keyPoints: [
      "Banker's algorithm avoids deadlock, does not merely detect it",
      "Need matrix formula: Need[i][j] = Max[i][j] - Allocation[i][j]",
      "Distinction between Safe State and Unsafe State",
      "Safety Algorithm vs Resource Request Algorithm",
    ],
    example: "If System has 10 tape drives, P1 needs 5 and has 2, P2 needs 4 and has 3. Available is 5 drives.",
    diagramRecommended: true,
    diagramSuggestion: "State transition diagram: Safe State (no deadlock) vs Unsafe State (potential deadlock).",
    keywords: ["Banker's algorithm", "Available", "Max", "Allocation", "Need", "Safety algorithm", "Safe sequence"],
    answerStructureAdvice: {
      marksLabel: "6 Marks Structure",
      structure: "1 Mark: Concept of Deadlock Avoidance\n2 Marks: 4 Data structures with sizes and Need equation\n2 Marks: Step-by-step Safety algorithm\n1 Mark: Definition of Safe vs Unsafe states",
    },
  },
  {
    id: "iq-db-1",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "Normalization",
    question: "Explain 1NF, 2NF, 3NF, and BCNF with suitable relational schema decomposition examples.",
    marks: 10,
    importance: "Very Important",
    frequency: 6,
    recurrenceLabel: "High recurrence (Asked in 2025, 2024, 2023, 2022, 2021)",
    yearsAsked: [2025, 2024, 2023, 2022, 2021],
    difficulty: "Exam Level",
    recommendedAnswerLength: "3 pages with tables and FD arrows",
    shortAnswer: "1NF removes repeating groups, 2NF removes partial dependency, 3NF removes transitive dependency, BCNF requires determinants to be superkeys.",
    examAnswer: "Normalization organizes relational tables to minimize data redundancy and prevent insertion, update, and deletion anomalies.\n\n1. First Normal Form (1NF):\n   - Rule: Every attribute must hold atomic (indivisible) values; no repeating groups.\n2. Second Normal Form (2NF):\n   - Rule: Must be in 1NF, and no non-prime attribute may depend on a proper subset of any candidate key (no partial dependency).\n3. Third Normal Form (3NF):\n   - Rule: Must be in 2NF, and no non-prime attribute is transitively dependent on the primary key. (X -> Y: X is superkey OR Y is prime attribute).\n4. Boyce-Codd Normal Form (BCNF):\n   - Rule: Stricter version of 3NF. For every functional dependency X -> Y, X MUST be a superkey.",
    keyPoints: [
      "Define anomalies: Insertion, Deletion, Updation",
      "Show before-and-after table schema for each form",
      "Draw functional dependency arrows",
      "Explain why BCNF is stricter than 3NF",
    ],
    example: "Decomposing StudentCourse(RollNo, CourseId, StudentName, Instructor) into Student(RollNo, StudentName) and Enrollment(RollNo, CourseId).",
    diagramRecommended: true,
    diagramSuggestion: "Functional dependency diagram showing transitive dependency X -> Y -> Z being split into two relations.",
    keywords: ["1NF", "2NF", "3NF", "BCNF", "Atomic", "Partial dependency", "Transitive dependency", "Superkey"],
    answerStructureAdvice: {
      marksLabel: "10 Marks Structure",
      structure: "1 Mark: Normalization goal & 3 anomalies\n2 Marks: 1NF definition + unnormalized table breakdown\n2 Marks: 2NF definition + composite key partial dependency fix\n2.5 Marks: 3NF definition + transitive dependency elimination\n2.5 Marks: BCNF condition + why 3NF can still have anomalies",
    },
  },
  {
    id: "iq-db-2",
    subjectId: "dbms",
    subject: "Database Systems",
    topic: "Transactions",
    question: "Explain ACID properties of database transactions with bank transfer examples.",
    marks: 6,
    importance: "Important",
    frequency: 4,
    recurrenceLabel: "Asked in 2024, 2023, 2022",
    yearsAsked: [2024, 2023, 2022],
    difficulty: "Medium",
    recommendedAnswerLength: "1.5 pages",
    shortAnswer: "ACID = Atomicity (all-or-nothing), Consistency (integrity preserved), Isolation (concurrency control), Durability (persistence after commit).",
    examAnswer: "A transaction is a logical unit of database processing that must satisfy ACID properties:\n1. Atomicity: Either all operations of the transaction succeed or none take effect. Example: In ₹5000 transfer from Account A to B, if debit from A succeeds but credit to B fails, the entire transaction rolls back.\n2. Consistency: The database must transition from one valid state to another, preserving all schema constraints (e.g. account balance >= 0).\n3. Isolation: Multiple concurrent transactions execute without interfering with one another. Intermediate states are invisible to concurrent transactions.\n4. Durability: Once a transaction commits, its updates persist in permanent storage even if a system crash occurs immediately after.",
    keyPoints: [
      "State each letter of ACID explicitly",
      "Use the bank account transfer analogy for all 4 properties",
      "Mention recovery manager role in Atomicity/Durability",
      "Mention concurrency manager (locks/timestamps) role in Isolation",
    ],
    example: "Transferring ₹5,000 from Dhananjay's account to Patil's account.",
    diagramRecommended: true,
    diagramSuggestion: "Transaction state transition: Active -> Partially Committed -> Committed / Failed -> Aborted.",
    keywords: ["ACID", "Atomicity", "Consistency", "Isolation", "Durability", "Rollback", "Commit"],
    answerStructureAdvice: {
      marksLabel: "6 Marks Structure",
      structure: "1 Mark: Definition of Transaction\n4 Marks: 1 mark for each ACID property with banking example\n1 Mark: Transaction State transition diagram",
    },
  },
  {
    id: "iq-ste-1",
    subjectId: "testing",
    subject: "Software Testing",
    topic: "STLC",
    question: "Explain the Software Testing Life Cycle (STLC) with phases, activities, and entry/exit criteria.",
    marks: 6,
    importance: "Very Important",
    frequency: 5,
    recurrenceLabel: "High recurrence (Asked in 2025, 2024, 2023)",
    yearsAsked: [2025, 2024, 2023],
    difficulty: "Exam Level",
    recommendedAnswerLength: "2 pages with flow diagram",
    shortAnswer: "STLC comprises 6 phases: Requirement Analysis, Test Planning, Test Case Dev, Test Env Setup, Test Execution, and Test Closure.",
    examAnswer: "STLC is a systematic series of activities conducted to ensure software quality requirements are fulfilled:\n1. Requirement Analysis: Review SRS, identify testing scope and testable features. Deliverable: RTM.\n2. Test Planning: Determine test strategy, tools, resource schedule, and defect metrics. Deliverable: Test Plan.\n3. Test Case Development: Author test scenarios, test steps, test data, and expected results. Deliverable: Test Case Repository.\n4. Environment Setup: Deploy test servers, database dumps, and network simulator. Deliverable: Working Test Bed.\n5. Test Execution: Execute tests, compare actual vs expected, raise defect tickets. Deliverable: Bug Reports.\n6. Test Closure: Evaluate test cycle results, pass percentages, defect leakage, sign-off. Deliverable: Test Summary Report.",
    keyPoints: [
      "All 6 phases in strict chronological order",
      "Mention entry criteria and exit criteria concept",
      "List key deliverable for each phase (RTM, Test Plan, Bug Report)",
      "Draw linear STLC flowchart",
    ],
    example: "Testing the Studify exam module: analyze marking spec -> write test cases -> execute submissions -> log grading bugs.",
    diagramRecommended: true,
    diagramSuggestion: "Linear 6-stage block diagram with deliverable arrows.",
    keywords: ["STLC", "Requirement Analysis", "Test Planning", "RTM", "Execution", "Closure", "Defect"],
    answerStructureAdvice: {
      marksLabel: "6 Marks Structure",
      structure: "1 Mark: STLC definition and linear phase diagram\n4 Marks: Detailed explanation of all 6 phases with activities\n1 Mark: Specific deliverables per phase (RTM, Test Plan, Bug report)",
    },
  },
  {
    id: "iq-ste-2",
    subjectId: "testing",
    subject: "Software Testing",
    topic: "Black Box Techniques",
    question: "Explain Boundary Value Analysis (BVA) and Equivalence Class Partitioning (ECP) with a concrete input validation example.",
    marks: 6,
    importance: "Important",
    frequency: 4,
    recurrenceLabel: "Asked in 2025, 2024, 2022",
    yearsAsked: [2025, 2024, 2022],
    difficulty: "Medium",
    recommendedAnswerLength: "1.5 pages with test value tables",
    shortAnswer: "ECP divides input domain into valid/invalid partitions; BVA tests the edges and extremes of those partitions.",
    examAnswer: "Equivalence Class Partitioning (ECP) and Boundary Value Analysis (BVA) are black-box test design techniques:\n\n1. Equivalence Class Partitioning (ECP):\n   - Divides the input domain of a program into partitions of data from which test cases can be derived.\n   - Assumption: If one condition in a partition passes/fails, all conditions in that partition will behave identically.\n   - Produces Valid Equivalence Classes and Invalid Equivalence Classes.\n\n2. Boundary Value Analysis (BVA):\n   - Complements ECP by testing extreme boundaries of each partition where maximum defects occur.\n   - Values evaluated: Min, Min+1, Just below min (Min-1), Max, Max-1, Just above max (Max+1).\n\nExample: Student Marks field accepting 0 to 100:\n- Valid ECP: [0 to 100] (e.g. 55)\n- Invalid ECP: < 0 (e.g. -5), > 100 (e.g. 105), Non-numeric (e.g. 'AB')\n- BVA Test Set: -1, 0, 1, 99, 100, 101.",
    keyPoints: [
      "Highlight why boundary errors happen (off-by-one errors in code)",
      "Show test table with valid & invalid classes",
      "List 6 boundary values clearly (Min-1, Min, Min+1, Max-1, Max, Max+1)",
    ],
    example: "Password length requiring 8 to 16 characters: test 7, 8, 9, 15, 16, 17.",
    diagramRecommended: true,
    diagramSuggestion: "Number line partition diagram showing invalid left, valid center, invalid right, and 6 boundary dots.",
    keywords: ["BVA", "ECP", "Black box", "Boundary value", "Equivalence partitioning", "Valid class", "Invalid class"],
    answerStructureAdvice: {
      marksLabel: "6 Marks Structure",
      structure: "1.5 Marks: ECP definition & concept of valid/invalid partitions\n1.5 Marks: BVA definition & 6-point boundary testing rule\n2 Marks: Concrete worked example (e.g. 0-100 marks or 18-60 age)\n1 Mark: Summary comparison table",
    },
  },
];

// ============================================================
// 4. PRACTICALS & LAB WORKBENCHES
// ============================================================

export const practicalLabs: PracticalLab[] = [
  {
    id: "prac-os-1",
    subjectId: "os",
    subject: "Operating Systems",
    title: "Implement Banker's Deadlock Avoidance Algorithm",
    objective: "Simulate Banker's algorithm in C / Python to determine whether a given system state is safe and compute a safe execution sequence.",
    requirements: [
      "Number of processes: n = 5 (P0 to P4)",
      "Number of resource types: m = 3 (A, B, C)",
      "Input: Allocation matrix, Max matrix, and Available vector",
    ],
    problemStatement: "Write a program that takes the Allocation matrix, Max matrix, and Available vector for 5 processes and 3 resources. Calculate the Need matrix (Need = Max - Allocation). Determine if the system is in a safe state. If yes, print the safe sequence. If no, report deadlock unsafe state.",
    expectedOutput: "Need Matrix computed successfully.\nSystem is in a SAFE state.\nSafe sequence is: P1 -> P3 -> P4 -> P0 -> P2",
    steps: [
      "1. Declare Available[3], Max[5][3], and Allocation[5][3].",
      "2. Calculate Need[i][j] = Max[i][j] - Allocation[i][j].",
      "3. Initialize Work = Available, Finish[i] = False.",
      "4. Loop through processes to find Need[i] <= Work and Finish[i] == False.",
      "5. When found, Work = Work + Allocation[i], Finish[i] = True, append to safe sequence.",
      "6. Verify that all Finish entries are True.",
    ],
    starterCode: `# Banker's Safety Algorithm in Python
import numpy as np

processes = ["P0", "P1", "P2", "P3", "P4"]
avail = [3, 3, 2] # Available instances of A, B, C

alloc = [
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2],
    [2, 1, 1],
    [0, 0, 2]
]

max_matrix = [
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2],
    [2, 2, 2],
    [4, 3, 3]
]

def check_safety():
    # Calculate Need = Max - Alloc
    need = []
    for i in range(len(alloc)):
        need.append([max_matrix[i][j] - alloc[i][j] for j in range(3)])
    
    work = list(avail)
    finish = [False] * len(processes)
    safe_seq = []
    
    # Complete the safety check loop
    # TODO: Write condition to find executable process and update work
    return safe_seq

print(check_safety())`,
    sampleSolution: `def check_safety():
    need = [[max_matrix[i][j] - alloc[i][j] for j in range(3)] for i in range(len(alloc))]
    work = list(avail)
    finish = [False] * len(processes)
    safe_seq = []
    
    while len(safe_seq) < len(processes):
        found = False
        for i in range(len(processes)):
            if not finish[i] and all(need[i][j] <= work[j] for j in range(3)):
                for j in range(3):
                    work[j] += alloc[i][j]
                finish[i] = True
                safe_seq.append(processes[i])
                found = True
                break
        if not found:
            return "System is in an UNSAFE state."
            
    return "System is in a SAFE state.\\nSafe sequence: " + " -> ".join(safe_seq)`,
    testCases: [
      { input: "Standard MSBTE 5-process matrices", expected: "Safe sequence: P1 -> P3 -> P4 -> P0 -> P2" },
      { input: "High allocation deadlocked set", expected: "System is in an UNSAFE state." },
    ],
  },
  {
    id: "prac-os-2",
    subjectId: "os",
    subject: "Operating Systems",
    title: "FCFS & SJF Process Scheduling Simulation",
    objective: "Implement First-Come First-Served and Shortest Job First scheduling to calculate Average Waiting Time (AWT) and Average Turnaround Time (ATAT).",
    requirements: ["Process IDs, Arrival Times (AT), Burst Times (BT)", "Generate Gantt Chart text representation"],
    problemStatement: "Given 4 processes with Arrival Times [0, 1, 2, 3] and Burst Times [6, 8, 7, 3], compute completion time, waiting time, and turnaround time for each process under FCFS and SJF. Print the average metrics.",
    expectedOutput: "FCFS Average Waiting Time: 7.0 ms\nSJF (Non-preemptive) Average Waiting Time: 4.5 ms\nSJF improves waiting time by 35.7%",
    steps: [
      "1. Sort processes by arrival time for FCFS.",
      "2. Track current time and compute Completion Time (CT).",
      "3. Compute Turnaround Time: TAT = CT - AT.",
      "4. Compute Waiting Time: WT = TAT - BT.",
      "5. Calculate and display AWT and ATAT.",
    ],
    starterCode: `def fcfs_schedule(processes, burst_times):
    # TODO: Calculate waiting times for FCFS
    pass`,
    testCases: [
      { input: "BT: [6, 8, 7, 3]", expected: "AWT: 7.0 ms" },
    ],
  },
  {
    id: "prac-db-1",
    subjectId: "dbms",
    subject: "Database Systems",
    title: "SQL Stored Procedures & Conditional Triggers",
    objective: "Create a stored procedure in SQL/PLSQL to compute student grades and attach a row-level trigger that audits mark updates.",
    requirements: ["Student table with columns (roll_no, name, marks, grade)", "Audit_Log table (log_id, roll_no, old_marks, new_marks, modified_at)"],
    problemStatement: "1. Write a PL/SQL stored procedure 'Calculate_Grade' that assigns 'A' for marks >= 80, 'B' for >= 60, and 'C' otherwise.\n2. Write an AFTER UPDATE trigger 'trg_Audit_Marks' that inserts a row into Audit_Log whenever a student's marks change.",
    expectedOutput: "Procedure CALCULATE_GRADE compiled successfully.\nTrigger TRG_AUDIT_MARKS created.\n1 row updated in Students.\nAudit entry logged: Roll 101, Old: 72, New: 85.",
    steps: [
      "1. Create Students and Audit_Log DDL tables.",
      "2. Write CREATE OR REPLACE PROCEDURE Calculate_Grade.",
      "3. Write CREATE OR REPLACE TRIGGER trg_Audit_Marks AFTER UPDATE OF marks ON Students FOR EACH ROW.",
      "4. Execute an update statement and verify audit rows.",
    ],
    starterCode: `-- SQL PL/SQL Workbench
CREATE OR REPLACE TRIGGER trg_Audit_Marks
AFTER UPDATE OF marks ON Students
FOR EACH ROW
BEGIN
    -- TODO: Insert :OLD.marks and :NEW.marks into Audit_Log
END;`,
    testCases: [
      { input: "UPDATE Students SET marks = 85 WHERE roll_no = 101;", expected: "Audit_Log updated with old: 72, new: 85" },
    ],
  },
  {
    id: "prac-db-2",
    subjectId: "dbms",
    subject: "Database Systems",
    title: "Schema Normalization from Unnormalized to 3NF",
    objective: "Analyze an unnormalized invoice spreadsheet table and write normalized DDL SQL statements splitting into 1NF, 2NF, and 3NF tables.",
    requirements: ["Input: OrderInvoice(order_id, date, customer_id, customer_name, customer_city, product_id, product_name, unit_price, quantity)"],
    problemStatement: "Identify partial and transitive functional dependencies in the OrderInvoice relation. Write CREATE TABLE statements decomposing it into Customers, Products, Orders, and OrderItems adhering strictly to 3NF with foreign keys.",
    expectedOutput: "Normalized into 4 relations:\n1. Customers(customer_id PK, customer_name, customer_city)\n2. Products(product_id PK, product_name, unit_price)\n3. Orders(order_id PK, date, customer_id FK)\n4. OrderItems(order_id FK, product_id FK, quantity, PK(order_id, product_id))",
    steps: [
      "1. Eliminate repeating items into composite key relation (1NF).",
      "2. Move partial dependencies (product_name on product_id, customer details on customer_id) into separate entity tables (2NF).",
      "3. Eliminate transitive dependencies (3NF).",
      "4. Write standard SQL DDL schema.",
    ],
    starterCode: `-- Write your 3NF DDL Schema here:
CREATE TABLE Customers (
    customer_id INT PRIMARY KEY,
    -- Fill in attributes
);`,
    testCases: [
      { input: "DDL verification", expected: "4 normalized tables with appropriate PK/FK relationships" },
    ],
  },
  {
    id: "prac-ste-1",
    subjectId: "testing",
    subject: "Software Testing",
    title: "Automated Unit Test Suite for Authentication Module",
    objective: "Design and implement automated unit test assertions testing Boundary Value Analysis on user passwords and email validation.",
    requirements: ["Password rules: length between 8 and 20 characters, at least 1 digit, 1 special character", "Email rules: must contain '@' and '.'"],
    problemStatement: "Write test assertion functions validating: 1) Valid password, 2) Boundary length 7 (should fail), 3) Boundary length 8 (should pass), 4) Boundary length 20 (should pass), 5) Boundary length 21 (should fail), 6) Missing special character.",
    expectedOutput: "All 6 automated test cases executed.\nPass: 6 | Fail: 0\nCoverage: 100% boundary conditions verified.",
    steps: [
      "1. Implement validate_credentials(email, password) function.",
      "2. Write unit tests evaluating lower boundary (7, 8, 9).",
      "3. Write unit tests evaluating upper boundary (19, 20, 21).",
      "4. Assert expected Boolean outcomes.",
    ],
    starterCode: `function validatePassword(pwd) {
    if (pwd.length < 8 || pwd.length > 20) return false;
    if (!/\\d/.test(pwd)) return false;
    if (!/[!@#$%^&*]/.test(pwd)) return false;
    return true;
}

// TODO: Write test cases verifying BVA
const tests = [
    { pwd: "Abc!1", expected: false, reason: "Too short (<8)" },
    // Add more test cases here
];`,
    testCases: [
      { input: "Boundary tests (7, 8, 20, 21 chars)", expected: "6 tests passed" },
    ],
  },
];

// ============================================================
// 5. RESOURCE HUB ("BEST LEARNING RESOURCES" - VERIFIED ONLY)
// ============================================================

export const verifiedExternalResources: ExternalResource[] = [
  {
    id: "res-1",
    subjectId: "dbms",
    subject: "Database Systems",
    title: "NPTEL Database Management System (IIT Kharagpur)",
    provider: "NPTEL / SWAYAM (Govt of India)",
    category: "Video Lecture",
    description: "Rigorous 8-week university course by Prof. Partha Pratim Das covering relational algebra, B-trees, normal forms, and transaction ACID properties.",
    url: "https://nptel.ac.in/courses/106/105/106105145/",
    isOfficial: true,
    recommendedReason: "Directly matches your diploma & engineering syllabus; covers formal proofs for normalization and serializability.",
  },
  {
    id: "res-2",
    subjectId: "os",
    subject: "Operating Systems",
    title: "Operating Systems: Three Easy Pieces (OSTEP)",
    provider: "University of Wisconsin-Madison (Remzi Arpaci-Dusseau)",
    category: "Official Documentation",
    description: "Premier freely accessible textbook on virtualization (CPU & Memory), concurrency (locks, semaphores), and persistence (file systems).",
    url: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    isOfficial: true,
    recommendedReason: "Renowned for crystal-clear explanations of deadlock Coffman conditions and Banker's safety algorithms.",
  },
  {
    id: "res-3",
    subjectId: "dbms",
    subject: "Database Systems",
    title: "PostgreSQL Official Documentation: Concurrency & Transactions",
    provider: "PostgreSQL Global Development Group",
    category: "Official Documentation",
    description: "Official reference manual explaining transaction isolation levels (Read Committed, Repeatable Read, Serializable) and MVCC.",
    url: "https://www.postgresql.org/docs/current/mvcc.html",
    isOfficial: true,
    recommendedReason: "Authoritative reference for ACID implementation, row-level locks, and write-ahead logging.",
  },
  {
    id: "res-4",
    subjectId: "testing",
    subject: "Software Testing",
    title: "ISTQB Certified Tester Foundation Level (CTFL) Syllabus",
    provider: "ISTQB Official",
    category: "Reference Standards",
    description: "International standard testing curriculum explaining equivalence partitioning, BVA, static reviews, and defect management.",
    url: "https://www.istqb.org/",
    isOfficial: true,
    recommendedReason: "Globally accepted definitions for Verification vs Validation and black-box test design techniques.",
  },
  {
    id: "res-5",
    subjectId: "os",
    subject: "Operating Systems",
    title: "MIT OpenCourseWare: Operating System Engineering (6.828)",
    provider: "MIT OpenCourseWare",
    category: "Video Lecture",
    description: "Open-access lecture series and labs on kernel architecture, hardware protection, interrupts, and virtual memory.",
    url: "https://ocw.mit.edu/courses/6-828-operating-system-engineering-fall-2012/",
    isOfficial: true,
    recommendedReason: "Deep conceptual mastery of page tables, TLB, and hardware traps for top exam scores.",
  },
  {
    id: "res-6",
    subjectId: "testing",
    subject: "Software Testing",
    title: "GeeksforGeeks Software Testing Portal",
    provider: "GeeksforGeeks",
    category: "Tutorial & Practice",
    description: "Concise exam-oriented articles on STLC phases, test matrices, manual testing types, and automated testing frameworks.",
    url: "https://www.geeksforgeeks.org/software-testing-basics/",
    isOfficial: false,
    recommendedReason: "Quick 5-minute revision summaries with diagrams right before exams.",
  },
  {
    id: "res-7",
    subjectId: "network",
    subject: "Emerging Network Technologies",
    title: "MDN Web Docs: Networking & HTTP Overview",
    provider: "Mozilla Developer Network (MDN)",
    category: "Official Documentation",
    description: "Comprehensive guide to TCP/IP stack, TLS handshake, HTTP/2, HTTP/3, and WebSockets.",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
    isOfficial: true,
    recommendedReason: "Authoritative standard for modern internet protocols and browser-server communication.",
  },
];

// ============================================================
// 6. INITIAL ATTEMPTS HISTORY FOR PROGRESS CHART
// ============================================================

export const initialPaperAttempts: PaperAttempt[] = [
  {
    id: "att-1",
    paperId: "pyp-os-2025",
    paperTitle: "Operating Systems Winter Examination 2025",
    subject: "Operating Systems",
    subjectId: "os",
    date: "Sep 2, 2026",
    timeUsedSeconds: 2150, // ~35 mins
    totalMarks: 20,
    marksObtained: 12,
    percentage: 60,
    accuracy: 65,
    correctCount: 2,
    incorrectCount: 1,
    attemptedCount: 5,
    unattemptedCount: 1,
    estimatedGrade: "B",
    studentAnswers: {
      "q-os-1": "2",
      "q-os-2": "0", // wrong (said RR instead of FCFS)
      "q-os-3": "Coffman conditions are mutual exclusion and circular wait. Sometimes processes wait for resources.",
    },
    evaluations: {
      "q-os-1": { questionId: "q-os-1", marksObtained: 2, maxMarks: 2, status: "correct", feedback: "Correct option selected." },
      "q-os-2": { questionId: "q-os-2", marksObtained: 0, maxMarks: 2, status: "incorrect", feedback: "Selected Round Robin; Convoy effect specifically occurs in FCFS due to long non-preemptive CPU bursts." },
      "q-os-3": { questionId: "q-os-3", marksObtained: 2, maxMarks: 4, status: "partially_correct", feedback: "Only listed 2 of the 4 Coffman conditions. Missed Hold & Wait and No Preemption." },
    },
    strengths: ["Strong recall of basic deadlock definitions", "Good speed on objective questions"],
    weakTopics: ["Process Scheduling (Convoy Effect)", "Deadlock Coffman Conditions completeness"],
    mistakes: ["Confused Convoy Effect with Round Robin time slicing", "Forgot No Preemption condition"],
    recommendations: ["Revise CPU scheduling algorithms table", "Write out all 4 Coffman conditions 3 times before retest"],
  },
  {
    id: "att-2",
    paperId: "pyp-os-2025",
    paperTitle: "Operating Systems Winter Examination 2025",
    subject: "Operating Systems",
    subjectId: "os",
    date: "Sep 5, 2026",
    timeUsedSeconds: 1980, // 33 mins
    totalMarks: 20,
    marksObtained: 15,
    percentage: 75,
    accuracy: 80,
    correctCount: 4,
    incorrectCount: 1,
    attemptedCount: 6,
    unattemptedCount: 0,
    estimatedGrade: "A",
    studentAnswers: {
      "q-os-1": "2",
      "q-os-2": "1", // corrected to FCFS
    },
    evaluations: {
      "q-os-1": { questionId: "q-os-1", marksObtained: 2, maxMarks: 2, status: "correct", feedback: "Correct." },
      "q-os-2": { questionId: "q-os-2", marksObtained: 2, maxMarks: 2, status: "correct", feedback: "Correctly identified FCFS." },
    },
    strengths: ["Fixed FCFS Convoy Effect mistake (+15% score gain)", "Completed within allotted exam time"],
    weakTopics: ["Banker's Algorithm Need Matrix Calculation"],
    mistakes: ["Minor calculation slip in Banker's Available vector"],
    recommendations: ["Practice 2 more Banker's algorithm manual calculations to achieve 90%+"],
  },
];
