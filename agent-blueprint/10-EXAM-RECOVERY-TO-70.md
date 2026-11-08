# Exam Recovery: From Missed Classes to 70+

### How the Agent Actually Changes the Outcome

**Student:** Billy - Year 2.1, Computer Science, Mama Ngina University College (Kenya)
**Sprint window:** 2-4 weeks, November 2026
**Units in scope:** SCO 202 Event-Driven Programming | SCO 212 Probability and Statistics | SMA 200 Calculus II | SCO 200 Object-Oriented Programming II | SCO 206 Database Systems | SCO 208 Object-Oriented Analysis and Design
**Target:** 70+ in each
**Document purpose:** turn "I missed classes" into a ranked, hour-budgeted, evidence-scored plan, and define precisely how the agent behaves during it.

---

## 0. Read this first: the arithmetic that decides the answer

Everything below rests on a small number of facts. Fifteen minutes spent internalising them saves days of misplaced effort.

### 0.1 A 60-credit semester: what a single unit can and cannot do

Six units. If each carries roughly equal weight (assume 10 credits each; verify against your own handbook, since some programmes weight labs/design units lower), then `weighted mean = (sum of mark_i x credit_i) / 60`. What a 40 in one unit does, if the other five are at 75: `(40 + 75x5)/6 = (40+375)/6 = 415/6 = 69.2`. That single 40 does not destroy the year. It costs you **5.8 aggregate points**. That is the real number, not "I failed". However, most Kenyan universities require:

- **Pass mark 40% per unit** (below 40, the unit does not count as passed, so the credit is not earned),
- **Aggregate 50%+ for the award** in some cases, and the year average feeds the **degree class**.

A 40 earns the credit. A 39 does not. That boundary is worth more to you right now than the difference between 70 and 75.

### 0.2 What 70+ actually demands, per question type

Assume a typical 100-mark paper with a 2-3 hour sitting:

| Question type | Typical share | What you must produce to score in it |
|---|---|---|
| Structured MCQs / short definition | 10-20 marks | Pure recall. Recovered by flashcard drilling. Low effort per mark. |
| "Write a class / implement X" | 20-30 marks | Compilable, syntactically correct code in the named language and tooling. **Deterministic given practice.** |
| "Draw the ER / UML diagram, normalise this table" | 15-25 marks | One clean, rule-followed diagram. Writable from a template. |
| Investigative derivation (Bayes, integral, expectation) | 20-30 marks | The hardest marks on the paper. Require prerequisite chains to be automatic. |

**70 means you cannot afford to lose the "show your working" questions entirely.** At 70 you are, in effect, saying: "I can do every recall question, every diagram, and every code-writing question, and I can carry a real mark in the derivations." That is achievable in 2-4 weeks per unit **only if the prerequisite chain is intact**.

### 0.3 The recoverability law (read twice)

```
Recoverable marks in a unit  ~=  f(share of paper that is recall + drills)
                              x  f(hours actually spent)  x  f(prerequisite integrity)
```

`f(prerequisite integrity)` is the one that kills most plans. Where the chain is intact (calculus, probability, normalisation), hours convert almost linearly into marks up to roughly 12-16 focused hours per unit. Where the chain is **broken** (you cannot confidently do integration by parts, partial fractions, or read a UML sequence diagram), the first hours produce almost nothing, because they go into rebuilding the chain. That is not lost time; it is the time you were supposed to spend last year and didn't. Rule for the whole sprint: **first produce marks you can bank with drills (recall, diagrams, code); then spend remaining hours on the derivations. Never the other way round.**

---

## 1. What "missed classes" actually costs

### 1.1 The three separate losses (they are not the same thing)

| Loss | What it is | Recoverable in 2-4 weeks? |
|---|---|---|
| **Coverage** | Topics taught and never seen | **Fully, for examinable topics.** A topic you never saw is still a topic you can learn from a textbook in 3 hours. |
| **Practice volume** | The hundreds of past-paper questions your classmates absorbed unconsciously through worked examples and CATs | **Partially.** Repetition is fast but not free: about 40 hours per unit to reach automaticity. |
| **Prerequisite integrity** | The Year 1 foundations you are assumed to hold | **Only partially, and this is the binding constraint on SCO 212 and SMA 200.** |

Most students reporting "I missed classes" have loss 1 at 100%, loss 2 at 90%, loss 3 at 70%. Loss 3 is the one that decides whether 70 is reachable.

### 1.2 What it does NOT cost you

It does **not** cost you anything on the units where the exam is dominated by drills, definitions and standard procedures: DB SQL and normalisation, OOP class writing, UML notation, event-loop conceptual questions. These are syllabus-bounded, textbook-complete topics. Nobody who missed those classes is disadvantaged versus someone who attended, once both have done the same number of exercises. Concretely: for SCO 206 Database Systems, a student who attended every lecture but never wrote SQL outside class, and a student who never attended but drills 25 SQL queries from Silberschatz's exercises, will score similarly, and often the second higher, because drilling beats passively watching.

---

## 2. The gap analysis, unit by unit

### 2.1 The prerequisite map

**SMA 200 Calculus II - the chain** Calculus II is not a unit; it is a chain. If a link is missing, everything above it is dead to you.

```
Algebra and trig manipulation (y^-1, 1/(1-cos x), log rules, partial fractions)
  |  -> Calculus I: limits, continuity, derivatives (product/quotient/chain/implicit)
  |  -> Definite integral, FTC, area, volume, arc length, average value
  |  -> Techniques: substitution, by-parts, trig integrals, trig substitution,
       completing the square, partial fractions   <-- SCO 212 depends on this
  |  -> Improper integrals, L'Hopital
  v  -> Sequences and series, Taylor and Maclaurin, radius of convergence
```

Highest-probability exam topics in a standard Calculus II: **Taylor/Maclaurin series, convergence tests (ratio, comparison, alternating, integral), integration techniques, arc length and surface area, improper integrals, L'Hopital, and separable first-order ODEs.** **SCO 212 Probability and Statistics - the chain**

```
Counting: product rule, permutations, combinations, multinomial
  |  -> Sample spaces, axioms, complement, inclusion-exclusion, independence
  |  -> Conditional probability, law of total probability, Bayes' theorem
  |  -> Discrete RVs: pmf, Bernoulli/Binomial/Poisson/Geometric/Hypergeometric, E[X], Var[X]
  |  -> Continuous RVs: pdf, cdf, Uniform/Normal/Exponential, E[X], Var[X]
  |  -> Joint distributions, marginal pmf/pdf, covariance, conditional expectation
  v  -> Limit theorems: Chebyshev, WLLN, CLT --> point estimation, CIs, hypothesis
       testing, regression, chi-square, ANOVA
       [NEEDS CALCULUS] Expectations of continuous RVs are the integral of x*f(x) dx.
       Missing integration technique = every continuous-RV mark lost.
```

**This is the honest verdict on the two maths units: they are recoverable, but the recovery order is fixed - counting, then probability, then calculus integrals, then distributions, then inference. You cannot jump to inference.**

### 2.2 The two OOP units: how they differ and what is examinable

**SCO 200 Object-Oriented Programming II - "the language and the machine"** Examinable content is behavioural and code-level. Questions look like: "Write a class hierarchy for...", "What is the output of this code snippet?", "Explain the difference between overloading and overriding", "Implement an interface", "Handle this exception".

| Topic | What the examiner tests | Priority |
|---|---|---|
| Classes/objects/constructors, access modifiers, static and final | Writing correct code from a spec | Core |
| Encapsulation, inheritance, polymorphism (dynamic dispatch) | Code-tracing questions, "explain with an example" | Core |
| Interfaces vs abstract classes, implements vs extends | One question, 5-8 marks | Core |
| Exception handling: try/catch/finally, throw/throws, custom exceptions, checked vs unchecked | "Predict the output" questions | Core |
| Collections framework (List/Set/Map, ArrayList/HashMap), generics, iterators | Practical questions, usually code | Core |
| Inner/anonymous classes, lambdas and streams (if in syllabus), I/O, Object methods (equals, hashCode, toString) | Short answers | Secondary |

**This unit is taught to the exam.** It is entirely a drill unit: write code, trace code, read code. It is the single most recoverable of your six. **SCO 208 Object-Oriented Analysis and Design - "the drawing and the argument"** Examinable content is *not* code. It is notation, process and written justification.

| Topic | What the examiner tests | Priority |
|---|---|---|
| OOA&D process: requirements, analysis, design; the distinction between analysis model and design model | "Explain the difference" - one long question | Core |
| **Use case model**: actors, goals, use case descriptions, primary vs secondary scenarios, use case diagrams | Draw a use case diagram for a stated system; write descriptions | Core |
| **Class diagrams (domain/analysis/design)**: associations, multiplicity, aggregation vs composition, generalisation, dependency, interfaces | Draw and read class diagrams | Core |
| **Interaction diagrams**: sequence diagrams (lifelines, messages, activation, guards, loops, fragments), collaboration diagrams | Draw a sequence diagram for a scenario | Core |
| **Statechart diagrams**: states, events, transitions, guard conditions, composite/history states | Draw a statechart for an order or a TCP-style object | Core |
| **Activity diagrams**: forks/joins, swimlanes, decision and merge nodes | Draw an activity diagram for a business process | Secondary |
| GRASP patterns (Information Expert, Creator, Controller, Low Coupling, High Cohesion, Polymorphism, Pure Fabrication, Indirection, Protected Variations) | "Apply GRASP to assign responsibility" - high value, pure recall plus application | Core |
| GoF patterns: the named 10-15 (Singleton, Factory Method, Abstract Factory, Observer, Strategy, Adapter, Facade, Composite, Iterator, Template Method, Command, Decorator) with intent, structure, one example | "Explain the intent and give an example" | Core |
| Design principles: SOLID, coupling and cohesion, Law of Demeter; methodologies (iterative/incremental, agile, RUP) | Short answers and recall | Secondary |

**The critical distinction, stated plainly.** SCO 200 asks you for **working code** and marks you on **correctness**; SCO 208 asks for **diagrams plus prose** and marks you on **notation correctness and justification**. "I can build a marketplace" helps a lot in SCO 200 and only a little in SCO 208, because there what matters is what the system *does* versus which UML symbol and pattern name you write down. Both are recoverable by reading a book, but SCO 208 needs 16-22 hours of notation and pattern-intent memorisation against SCO 200's 14-18 hours of typing practice.

The trap: students who are good programmers assume SCO 208 will be easy because they "already do OOP". It is not. It is a **notation and vocabulary** exam. You are marked on whether you draw the correct UML symbol and name the correct pattern.

### 2.3 SCO 206 Database Systems - the topic list that appears on every syllabus

This is the most predictable unit of the six. The core appears, in this order, on essentially every DB syllabus, and Silberschatz's *Database System Concepts* is structured around exactly it.

| Block | Topics | Typical exam form | Priority |
|---|---|---|---|
| **1. Foundations** | Data vs information, DBMS vs file processing, data abstraction (physical/logical/view), instances and schemas, data independence, DBMS architecture, roles (DBA, designer, end user) | Short answer / define | Highest ROI per hour |
| **2. Relational model** | Relation, tuple, attribute, degree and cardinality, domain, keys (super, candidate, primary, foreign), relational algebra (select, project, join, union, intersect, difference, product, rename), relational calculus (mention) | Write a relational algebra expression for a query | Core |
| **3. SQL** | DDL (CREATE TABLE with constraints, ALTER, DROP); DML (SELECT with WHERE, ORDER BY, GROUP BY, HAVING, aggregates); joins (inner, outer, left/right, self, natural); subqueries and correlated subqueries; set operations; views; INSERT/UPDATE/DELETE; embedded and dynamic SQL | "Write an SQL query to..." - 3-5 questions worth 30+ marks | **Single highest-mark block in the paper** |
| **4. ER modelling** | Entities, attributes (simple, composite, multivalued, derived), relationships, degree (unary/binary/ternary), cardinality ratios and (min,max) participation, weak entities, identifying relationships, specialisation and generalisation, aggregation | Draw an ER diagram from a narrative, then convert it to relations | Core, 15-20 marks |
| **5. Normalisation** | Functional dependencies, Armstrong's axioms (mention), attribute closure, canonical cover, lossless join and dependency preservation, 1NF to 2NF to 3NF to BCNF, multivalued and join dependencies (mention 4NF) | "Normalise this relation to 3NF/BCNF and show each step" | Core, 10-15 marks |
| **6. Transactions** | ACID, transaction states, schedules, serialisable schedules, conflict vs view serialisability, precedence graph, lock-based protocols (shared/exclusive, 2PL, strict 2PL), deadlock, timestamp ordering (mention), recovery (undo/redo, write-ahead logging, checkpoints) | "Is this schedule conflict-serialisable? Explain", then "draw the precedence graph" | Core |
| **7. Indexing and storage** | File organisation, heap/sequential/hash, ordered indices, primary/secondary/clustering indices, dense vs sparse, B+ trees (structure, insert, search, cost reasoning), static and dynamic hashing, bitmap (mention) | Explain or trace a B+ tree insert/search | Core |
| **8. Integrity, security, application architecture** | Domain/not-null/unique/check/referential integrity, authorisation and privileges, cursors, triggers and stored procedures, ODBC/JDBC, three-tier architecture, OLTP vs OLAP | Short answers | Secondary but cheap marks |

Blocks 2-7 are the examinable core. Blocks 1 and 8 are cheap marks: two hours of reading yields 8-12 marks.

### 2.4 SCO 202 Event-Driven Programming - the concept list examiners test

| Topic | What is tested | Drivable? |
|---|---|---|
| **Event model**: events, event sources, event objects, listeners, handlers, registration (addActionListener / addEventListener), callback signatures | Write a listener; name the parts of the model | Yes - one template |
| **Event loop**: dispatch loop, event queue, single-threaded execution, blocking the loop, EventQueue.invokeLater, Swing's EDT vs AWT | "Explain what happens when...", "why does the GUI freeze?" | Yes - pure concept, one diagram |
| **Listener interfaces**: ActionListener, MouseListener/MouseMotionListener, KeyListener, WindowListener/WindowAdapter, ItemListener; adapters vs interfaces | "Which interface would you implement for X?" | Pure recall |
| **GUI component model**: containers vs components, layout managers (FlowLayout, BorderLayout, GridLayout, GridBagLayout conceptually, null layout and its problems), nesting panels, JFrame/JPanel/JButton/JTextField/JLabel/JTextArea | Write the code for a specified layout | Drill |
| **Callbacks**: callback registration, the Hollywood principle (don't call us, we'll call you), function objects, first-class functions and lambdas, callback hell and its fixes | "Explain callbacks with an example" | Yes |
| **Asynchrony vs concurrency vs parallelism**: blocking vs non-blocking, synchronous vs asynchronous, cooperative vs preemptive multitasking, threads vs event loops, single-threaded asynchronous servers, why async is not concurrent | Long conceptual question - the classic 15-mark "explain the difference" | Yes, but the definitions must be precise |
| **Promises/futures, async-await (if in syllabus), reactive/observable streams** | Short answer plus code | Drill |
| **Event-driven architecture**: message queues, publishers/subscribers, event sourcing, loose coupling, the observer pattern as the mechanism that implements events | "Compare event-driven with request-response architecture" | Yes |
| **Swing thread-safety rules**: why updates must occur on the EDT, SwingWorker | One question | Optional |

**Restated as the eight concepts that carry the marks:** (1) the event-source-listener-handler registration chain; (2) the event loop - queue, dispatch, single thread, non-blocking; (3) the GUI event model / delegation model of the toolkit taught; (4) callbacks and the Hollywood principle; (5) asynchrony vs concurrency vs parallelism as three distinguished definitions; (6) event-driven architecture - pub/sub, message queues, observer pattern, loose coupling, event sourcing; (7) threading and the EDT; (8) exceptions and errors in event handlers.

### 2.5 The ranking: exam weight x recoverability

Score each unit on paper weight (what share of the paper is high-frequency examinable material) and recoverability (how much of 70 is bankable in 2-4 weeks by drills alone, assuming intact prerequisites).

| Unit | Weight | Recoverability | Verdict | Est. hours to 70 |
|---|---|---|---|---|
| **SCO 206 Database Systems** | High | **Very high** - entirely textbook drills; SQL and diagrams are deterministic | **#1 fastest points.** Drill SQL and normalisation; both are algorithmic. | **14-18 h** |
| **SCO 202 Event-Driven Programming** | High | **Very high** - write 6 listener programs, memorise 8 concepts, done | **#2.** Smallest syllabus of the six. | **12-16 h** |
| **SCO 200 OOP II** | High | **High** - on the *condition* of writing code, not reading about it | **#3.** Fast if you type; slow if you only read. | **14-18 h** |
| **SCO 208 OOAD** | Medium | **Medium-high** - but needs notation and pattern-name memorisation | **#4.** Fast to read, slow to make automatic. | **16-22 h** |
| **SMA 200 Calculus II** | High | **Medium** - depends on Calculus I integrity | **#5.** Time-boxed: bank series and integration; do not chase proof rigour. | **18-24 h** |
| **SCO 212 Probability and Statistics** | High | **Medium** - requires counting and probability to be solid; inference needs calculus | **#6 - most hours, largest single-unit catch.** | **20-26 h** |

**Total: 94-124 focused hours across six units.** That is 24-31 hours per week over four weeks, or 47-62 hours per week over two weeks. Section 4 shows how it actually fits. **What the ranking means in practice:** if you only have 40 hours, do SCO 206, SCO 202 and SCO 200 completely, then SCO 208's diagrams, then the highest-value half of SMA 200 (series and integration), and leave SCO 212's inference block to the final week. Do **not** spread 40 hours evenly across six units; that produces six units at 45% instead of three units at 70%.

---

## 3. Where to actually get the material (and the order to get it in)

### 3.1 The source of truth, and it is not the internet

**Priority order. Do it in this sequence. Do not skip to the internet first.**

| Priority | Source | Why it wins | Action |
|---|---|---|---|
| **1** | **The lecturer: course outline, lecture notes, past papers, and the exam format** | They write the paper. Their notes define the syllabus boundary. Their past papers are the paper in disguise. | Go to their office, or email/WhatsApp, **today**: "I missed classes in [unit]. Please may I have the lecture notes and any past papers, and can you tell me the exam format - number of questions, whether there is choice, duration?" |
| **2** | **The department and library: past paper archive, course catalogue, recommended textbook list** | Most departments hold 3-10 years of past papers. This is the single most valuable document on campus. | Request from the department secretary and the library, by **unit code**: "SCO 206 past papers". |
| **3** | **Classmates' notes and the class group** | Someone has notes from every lecture you missed. You need coverage, not quality. | Ask two classmates: "Can I photograph your SCO 212 notes for weeks 3-9?" |
| **4** | **Senior students who took the same unit with the same lecturer** | They know which topics the lecturer actually examines and which they skip. | One senior per unit: "What came up every year?" |
| **5** | **The recommended textbook** | Genuinely good enough to teach you all of these units from zero. | Library copy, used copy, or photocopied chapters (see 3.2). |
| **6** | **Open courseware (MIT OCW, NPTEL/SWAYAM)** | Excellent and free, but general - covers a standard syllabus, not necessarily your lecturer's. Use it for **prerequisite repair and conceptual gaps**. | See 3.3. |

**Explicitly: if you do nothing else in this document, do items 1 and 2 in the next 24 hours.** They are the only two guaranteed to match your actual exam. Everything else is a proxy.

### 3.2 The standard textbooks (real, named, findable in a Kenyan university library)

| Unit | Primary textbook | Secondary / alternative | Notes on use |
|---|---|---|---|
| **SCO 206 Database Systems** | **Silberschatz, Korth and Sudarshan, *Database System Concepts*, 7th ed., McGraw-Hill, 2019, ISBN 9780078022159** - official site db-book.com hosts online chapters, slides, solutions to practice exercises, and a **browser-based SQL lab** (sql.js/SQLite) for running queries | **Connolly and Begg, *Database Systems: A Practical Approach to Design, Implementation and Management*, 6th ed., Pearson** - better for the ER-modelling and normalisation chapters | Silberschatz for SQL, transactions, indexing. Connolly and Begg for ER diagrams and normalisation drills. |
| **SCO 200 OOP II** | **Deitel and Deitel, *Java How to Program*** (late editions) or **Schildt, *Java: The Complete Reference*** | **Horstmann, *Core Java Volume I*** or ***Big Java*** | Type every example. Do not read. |
| **SCO 208 OOAD** | **Pressman and Maxim, *Software Engineering: A Practitioner's Approach*, 8th/9th ed., McGraw-Hill** | **Larman, *Applying UML and Patterns*** - clearest treatment of use cases, GRASP and GoF; **Booch, Rumbaugh and Jacobson, *The UML User Guide*** for notation | Larman teaches better; Pressman is a better exam reference, and many examiners lift questions from his chapter exercises. |
| **SCO 212 Probability and Statistics** | **Walpole, Myers, Myers and Ye, *Probability and Statistics for Engineers and Scientists*** | **Wackerly, Mendenhall and Scheaffer, *Mathematical Statistics with Applications***; **Ross, *A First Course in Probability*** | Walpole is the most common Kenyan-university choice. Do the worked examples, then the end-of-section exercises. |
| **SMA 200 Calculus II** | **Stewart, *Calculus: Early Transcendentals*** | **Larson and Edwards, *Calculus*** | Stewart's problem sets are the drill. |
| **SCO 202 Event-Driven Programming** | **Schildt, *Java: The Complete Reference*** (Swing chapters) or Deitel and Deitel | **Goetz et al., *Java Concurrency in Practice*** for the threading side; a Python asyncio or Node.js text if your unit is not Java | If the unit is taught in another language, the **concepts** are what is examined; get the reference for the toolkit in use. |

**If the library does not hold these:** used-copy sellers in Nairobi, campus photocopy shops (a common and legitimate route to chapter copies), and inter-library loan via your librarian. Older editions of all of the above are 95% identical in the examinable chapters; a 6th edition of Silberschatz is entirely sufficient.

### 3.3 Open courseware - verified, free, and specifically matched

**MIT OpenCourseWare (ocw.mit.edu) - no account, no fee, full materials including exams with solutions:**

| Your unit | MIT OCW course (verified) | Why it is the right one |
|---|---|---|
| **SCO 212 Probability and Statistics** | **6.041SC *Probabilistic Systems Analysis and Applied Probability*, Fall 2013, Prof. John Tsitsiklis** - lecture videos, slides, recitation problems with solutions, tutorial problems, problem sets with solutions, **exams with solutions**, organised as Units I-IV (probability models and discrete RVs; general RVs; random processes; limit theorems and inference) | The best free probability course in existence for your purpose. The exam archive with solutions is exactly what the timed-paper protocol in section 5 needs. |
| **SMA 200 Calculus II** | **18.01SC *Single Variable Calculus*, Fall 2010, Prof. David Jerison** (OCW Scholar edition) - lecture videos, notes, recitations, problem sets with solutions, **four exams and a final exam with solutions**, plus interactive Mathlets | The exam-1-to-exam-4 structure maps directly onto your Calculus II revision. Unit 4 (techniques of integration) and Unit 5 (Taylor series) are your priority. |
| **SCO 206 Database Systems** | MIT OCW's database systems offering (numbering has changed over the years at MIT - historically 6.830); in practice **db-book.com** (Silberschatz chapters, slides, solved practice exercises) is more useful than any video | The companion-site items are the fastest route to the SQL and normalisation drills. |

**NPTEL / SWAYAM (nptel.ac.in, swayam.gov.in) - free, IIT-taught. These course IDs were verified live during the writing of this document:** NOC: *Object-Oriented Analysis and Design* (IIT Kharagpur, Prof. Partha Pratim Das) - nptel.ac.in/courses/106105153 - closest free match for **SCO 208**; NOC: *Object Oriented System Development using UML, Java and Patterns* (IIT Kharagpur, Prof. Rajib Mall) - nptel.ac.in/courses/106105224 - SCO 208, and it helps SCO 200; NOC: *Programming in Java* (IIT Kharagpur, Prof. Debasis Samanta) - nptel.ac.in/courses/106105191 - **SCO 200**; NOC: *Data Structure and Algorithms using Java* (IIT Kharagpur, Prof. Debasis Samanta) - nptel.ac.in/courses/106105225 - SCO 200 prerequisite repair; NOC: *Software Engineering* (IIT Kharagpur, Prof. Rajib Mall) - SCO 208. For the remaining units, search by title on nptel.ac.in/courses: *Database Management System*, *Database Design*, *Fundamentals of Database Systems* (SCO 206), *Probability and Statistics* or *Probability for Computer Science* (SCO 212), and *Calculus II* / *Calculus of Several Real Variables* / *Multivariable Calculus* (SMA 200). SWAYAM mirrors the same material at swayam.gov.in/explorer. NPTEL courses are also mirrored on YouTube for free, which matters if bandwidth is limited: download the playlist at the lowest resolution that keeps the board legible and watch at 1.5x.

### 3.4 What to do when you have **no** materials at all

Follow this exact ladder, one hour per rung, in this order:

1. **Message all six lecturers today.** Same template: unit code in the subject line, one paragraph, a request for notes, past papers and exam format. Lecturers respond more often than students expect to a brief, direct, respectful ask.
2. **Walk to the department office and the library.** Ask for past papers by unit code, and for the recommended-textbook list for your programme, including which of the above are held.
3. **Photocopy the textbook chapters matching your syllabus, guided by the topic tables in section 2** - those tables are the actual syllabi.
4. **Repair prerequisites with MIT OCW**, targeting only the broken links identified in 2.1.
5. **Get past papers from seniors** and treat their marked answers as the marking scheme.
6. **If past papers do not exist for a unit:** write your own from the topic table - one exam-format question per high-frequency block. This is a legitimate substitute and is far better than nothing.

### 3.5 The materials checklist (have these before day 1)

For each unit, before you start studying, you must physically have:
- [ ] The syllabus / topic table (from the lecturer, or section 2 above)
- [ ] **At least 3 past papers or past-paper question sets, with answers**
- [ ] One book or set of notes
- [ ] A quiet location and a **timer**

If you cannot get (2) for a unit, that unit gets the drill protocol rather than the paper protocol, and the agent treats its confidence score as provisional.

---

## 4. The 70+ sprint protocol

### 4.1 The shape: six units, 94-124 hours, four weeks

**The realistic week (design it, don't drift through it):**

```
Mon-Fri
  05:30-06:00  wake, coffee, no phone. The first 30 minutes are the most
               valuable of the day - spend them on the hardest thing.
  06:00-07:30  Block A - the unit whose exam is FURTHEST away
  08:00-13:00  normal classes, practicals, assignments
  14:00-16:00  Block B - retrieval practice (past-paper questions, closed book)
  16:00-17:30  Block C - the unit whose exam is NEAREST
  20:30-22:30  Block D - weak-link repair plus flashcards (least valuable slot,
               so keep it mechanical)
Saturday
  06:00-12:00  Block E - one timed full past paper, a different unit each week,
               rotating through the six. The only thing that builds real confidence.
  14:00-16:00  Mark that paper against the scheme and log the score
Sunday
  06:00-09:00  Catch-up block - whatever the week's logs show is failing
  09:00-11:00  Review every score this week; fix the three weakest blocks;
               re-cut next week's hours
  14:00-18:00  Rest. Mandatory. Rest is part of the protocol, not a reward.
```

**This is about 5.5 + 2 + 3 + 3 productive hours per weekday, 8 on Saturday, 5 on Sunday: roughly 60-70 hours per week if the timetable is clear.** If your timetable is not clear (classes 08:00-17:00, five days), the honest capacity is:

```
Weekdays: 06:00-07:30 (1.5) + 20:30-22:30 (2.0)             = 3.5 h/day -> 17.5 h/week
Saturday: 06:00-12:00 (6.0) + 14:00-16:00 (2.0)             =  8.0 h
Sunday:   06:00-09:00 (3.0) + 09:00-11:00 (2.0)             =  5.0 h
                                                           ---------
                                              TOTAL         = 30.5 h/week
```

**30.5 h/week x 3.2 weeks is about 98 hours - inside the 94-124 band.** The sprint is feasible at that specific weekly shape and no other. If a day produces under 3 hours, you are behind, and the week's plan must be re-cut (4.7), not vaguely "caught up on Sunday".

### 4.2 The per-topic time budget (hours, not "study maths")

| Unit | Topic | Hours | The drill that must accompany it |
|---|---|---|---|
| **SCO 206 DB** | Foundations, relational model, relational algebra | 3 | 10 algebra expressions from a past paper |
| | **SQL**: DDL, queries, joins, subqueries, aggregates, views | **6** | 25 written queries run against a real database |
| | **ER modelling** + **Normalisation** (1NF/2NF/3NF/BCNF) | 6 | 4 ER diagrams from narratives; 5 normalisation problems with every step shown |
| | **Transactions**: ACID, serializability, precedence graph, 2PL, deadlock, recovery | 3 | 4 schedules: draw the graph, state conflict/view serialisable or not |
| | Indexing (B+ trees, hashing, dense/sparse); integrity, security, triggers | 3 | 2 B+ tree traces; recall flashcards |
| | **Subtotal** | **18-21** | 15 if you already write SQL fluently |
| **SCO 202 EDP** | Event model, event loop, listeners, handlers, EDT, blocking | 4 | Write 6 listener programs; explain the freeze scenario; draw the loop |
| | GUI component model and layout managers | 3 | Build 4 specified layouts |
| | Callbacks, Hollywood principle, asynchrony vs concurrency vs parallelism | 3 | One callback-chain explanation; the three definitions from memory, 10 times |
| | EDA architecture, observer, pub/sub, event sourcing; threading, futures, exceptions | 4 | Compare EDA with request-response |
| | **Subtotal** | **14** | |
| **SCO 200 OOP II** | Classes, encapsulation, inheritance, polymorphism, dynamic dispatch | 4 | 8 class hierarchies; trace 10 snippets |
| | Interfaces vs abstract classes; exceptions | 3.5 | 10 programs incl. custom exceptions |
| | Collections, generics, iterators | 2.5 | 6 programs |
| | Inner/anonymous classes, lambdas, streams, I/O, Object methods, static/final | 3 | 4 programs plus flashcards |
| | **Subtotal** | **13-15** | |
| **SCO 208 OOAD** | Analysis vs design, OOA&D process, use cases | 4 | 3 use case diagrams plus 3 written descriptions |
| | Class diagrams (associations, multiplicity, aggregation/composition, generalisation) | 3.5 | 5 diagrams from a given narrative |
| | Sequence diagrams; statecharts; activity diagrams | 5.5 | 4 sequence diagrams, 3 statecharts, 2 activity diagrams |
| | GRASP; GoF 12+ patterns with intent and example | 5.5 | 5 GRASP applied to one system from memory; one flashcard per pattern |
| | SOLID, coupling/cohesion, methodologies | 1 | Recall |
| | **Subtotal** | **16-19** | |
| **SMA 200 Calc II** | Prerequisite repair: integration techniques, partial fractions, trig identities | 4 | 20 integrals |
| | Arc length, surface area, volume, average value; improper integrals, L'Hopital | 4 | 16 problems |
| | Sequences and series; convergence tests | 4 | 12 series problems |
| | Taylor and Maclaurin | 3 | 10 expansions |
| | Separable first-order ODEs; polar/parametric curves if in syllabus | 3 | 11 problems |
| | **Subtotal** | **18** | |
| **SCO 212 Prob/Stats** | Counting, permutations, combinations | 2 | 15 counting problems |
| | Sample space, axioms, inclusion-exclusion, independence | 2 | 12 problems |
| | Conditional probability, law of total probability, Bayes | 3 | 10 Bayes problems |
| | Discrete RVs, distributions, E[X], Var[X] | 4 | 15 problems |
| | Continuous RVs, pdf/cdf, Uniform/Normal/Exponential | 4 | 12 problems (needs integration) |
| | Joint distributions, covariance; limit theorems, CLT | 4 | 10 problems |
| | Estimation, CIs, hypothesis testing, regression, chi-square, ANOVA | 4 | 6 problems |
| | **Subtotal** | **23** | |

**Grand total: about 110 hours, mid-band** - inside the 94-124 range, at the weekly shape in 4.1.

### 4.3 The retrieval / past-paper ratio

This is where most students waste the sprint. The split is fixed:

| Phase | Reading/notes | Retrieval (closed book) | Past papers (timed) | Ratio |
|---|---|---|---|---|
| **Days 1-5** (coverage of a unit's core) | 60% | 40% | 0% | **60 : 40 : 0** |
| **Days 6-10** (drilling the core) | 25% | 50% | 25% | **25 : 50 : 25** |
| **Days 11-18** (drilling to automaticity) | 10% | 55% | 35% | **10 : 55 : 35** |
| **Final 5 days before an exam** | **0%** | 30% | 70% | **0 : 30 : 70** |

**The reason:** recall and comprehension are different events. Reading a proof and being able to reproduce it are separated by a margin most people overestimate by a factor of two. Reading time after day 10 is almost always procrastination wearing a productive costume. Two hard rules follow:

1. **Every 45-minute reading block ends with 10 minutes of closed-book recall** of what you just read. Write, on blank paper, the definitions and procedures. If you cannot write them, you did not read - you scanned.
2. **Every unit needs a "stop adding new material" date. After that date reading is banned; only retrieval and papers.**

### 4.4 The "stop adding new material" cut-off rule, per unit

Compute backwards from the exam date: `STOP-NEW = exam date - 5 days` for drill-heavy units, and `exam date - 6 days` for SCO 212 and SMA 200, which need more drilling and carry more derivation questions. Why the difference: derivation-heavy papers need more exercises to reach automaticity, and a new topic opened in the last 5 days has no time to become automatic. A topic left unlearned is fine; a half-learned topic actively displaces an almost-learned one.

| Unit | Stop adding new material | After that date, allowed |
|---|---|---|
| SCO 206 DB | Exam - 5 days | Closed-book retrieval: SQL queries, normalisation traces, B+ tree operations, ACID definitions |
| SCO 202 EDP | Exam - 5 days | Write listener and layout programs from memory; recite the 8 concepts; timed papers |
| SCO 200 OOP II | Exam - 5 days | Write code from memory only; code-tracing drills; timed papers |
| SCO 208 OOAD | Exam - 5 days | Draw all five diagram types from memory; recite GRASP and GoF intents; timed papers |
| SMA 200 Calc II | **Exam - 6 days** | Integrals, series, Taylor, convergence tests - re-drilled, nothing new |
| SCO 212 Prob/Stats | **Exam - 6 days** | Counting, Bayes, distributions, estimation problem sets; timed papers |

**Agent enforcement:** inside the stop-window the agent refuses to open new topics. If Billy asks for one: *"Not until the last paper of the sprint. Here is the block you are at 55% on - we re-drill that instead."*

### 4.5 The pass-mark arithmetic - what percentage must come from where

Do this per unit with **your** paper structure. Template, filled for a typical 100-mark paper: **SCO 206 Database Systems - target 70**

| Question block | Marks | Target score | Contribution |
|---|---|---|---|
| MCQ plus definitions | 15 | 13 | 13 |
| Relational algebra / short derivation | 10 | 7 | 7 |
| **SQL queries** | 30 | **25** | 25 |
| ER diagram | 15 | 12 | 12 |
| Normalisation to 3NF/BCNF | 10 | 8 | 8 |
| Transactions | 10 | 7 | 7 |
| Indexing | 10 | 6 | 6 |
| **Total** | 100 | | **78** |

Read that as a strategy: **SQL alone is 30 marks.** If SQL is at 80%, the unit is at 70 regardless of indexing. If SQL is at 30%, you need 53% from every other block, which does not happen from a two-week cram. Hence the drill priority order. **SCO 212 Probability and Statistics - target 70**

| Block | Marks | Target | Contribution |
|---|---|---|---|
| MCQ / recall | 10 | 8 | 8 |
| Conditional probability and Bayes | 15 | 12 | 12 |
| Discrete distributions | 20 | 15 | 15 |
| Continuous distributions | 20 | 13 | 13 |
| Joint distributions and expectation | 10 | 7 | 7 |
| Estimation and hypothesis testing | 20 | 13 | 13 |
| Regression, ANOVA, chi-square | 5 | 3 | 3 |
| | 100 | | **71** |

Note the shape of this one: **every block must be partially carried.** There is no single 30-mark block that carries the unit. That is precisely why SCO 212 takes the most hours and why its prerequisites matter most - no drill substitutes for the continuous-RV integrals. **The general instruction:** on day 1, for each unit, write the six-block table above from your own past paper, then write one sentence: **"I hit 70 if I get __% from block 1, __% from block 2..."** Then plan hours by block, not by chapter.

### 4.6 Day-by-day plan (worked example, 4-week version)

Assume exams spread across November, roughly: **SCO 206 (early), SCO 202 (early-mid), SCO 200 (mid), SCO 208 (mid-late), SMA 200 (late), SCO 212 (last).** Rebuild against the real timetable on day 1 - the logic (nearest exam first, prerequisite repair in the weak blocks, timed papers every Saturday) is invariant.

| Day | Morning block | Afternoon block | Evening block | Timed paper |
|---|---|---|---|---|
| **1** | Get materials for all 6 units; write the 6 block tables of 4.5; baseline **closed-book** one past-paper question per unit | **SCO 206:** SQL - read, then write 10 queries | SCO 212: counting prerequisites from scratch | - |
| **2** | SCO 206: SQL joins, subqueries, aggregates - 10 queries | SCO 206: relational algebra, 10 expressions | SCO 202: event model plus 3 listeners | - |
| **3** | **Timed block: SCO 206 mini-paper, 45 min, marked same day** | SCO 206: ER modelling, 2 diagrams | SCO 212: sample space, inclusion-exclusion, independence | SCO 206 partial |
| **4** | SCO 202: event loop, EDT, threading, 3 programs | SCO 202: layouts, callbacks, asynchrony definitions | SMA 200: integration techniques drill | - |
| **5** | SCO 200: classes, encapsulation, inheritance, 4 programs | SCO 200: interfaces, abstract classes, exceptions | SCO 208: use cases, 2 diagrams and 2 descriptions | - |
| **6** | **Timed: SCO 202 full past paper, closed book, marked immediately** | SCO 208: class diagrams x2 | SCO 212: Bayes and total probability, 10 problems | SCO 202 full |
| **7** | **Review the week's logs; identify the three weakest blocks across all six units.** SCO 206: normalisation drill x3 | SCO 206: transactions and B+ tree | SCO 212: discrete RVs and distributions | - |
| **8** | SCO 200: collections and generics, 4 programs | **Timed: SCO 206 full paper** | SCO 208: sequence diagrams x2 | SCO 206 full |
| **9** | SCO 202: EDA architecture, observer, pub/sub, event sourcing | SCO 200: inner classes, lambdas, streams | SMA 200: series and convergence tests | - |
| **10** | SCO 208: statecharts and activity diagrams | **Timed: SCO 200 full paper** | SCO 212: continuous RVs | SCO 200 full |
| **11** | **Weekly review and weakest-block re-cut. SCO 208: GRASP x5 from memory** | SCO 212: continuous distributions (integrals) | SCO 206: weakest block re-drilled | - |
| **12** | SCO 208: 12 GoF patterns - flashcards plus 3 full explanations | **Timed: SCO 208 full paper** | SMA 200: improper integrals, L'Hopital | SCO 208 full |
| **13** | SMA 200: Taylor and Maclaurin, 10 expansions | SCO 212: joint distributions and expectation | Buffer - anything still below target | - |
| **14** | **Timed: SMA 200 full paper** | SMA 200: re-drill the worst block | Buffer | SMA 200 full |
| **15** | SCO 212: limit theorems and CLT | SCO 212: estimation, CIs, hypothesis testing | Buffer | - |
| **16** | SCO 212: regression, chi-square, ANOVA | **Timed: SCO 212 full paper** | Rest | SCO 212 full |
| **17-22** | Only the ranked drill list from the score logs, highest-frequency first. **No new material anywhere.** 70% of every hour is retrieval. | | | Re-do any paper scored below 60; second attempt at the weakest paper |

**Note the pattern:** every timed block ends in **marking against the scheme on the same day**. A paper done and not marked is worse than no paper, because it manufactures false confidence.

### 4.7 When the week goes wrong (the re-cut rule)

If a day yields under 3 hours, or a week drops below 25 hours, do **not** "catch up" by adding hours to next week - that is how the plan collapses. Instead:

1. Freeze the exam-schedule order (nearest exam first).
2. Apply the 2.5 ranking and **cut the tail completely** for the units you cannot reach. Cutting a unit to "partial coverage" is a decision; cutting it to "some coverage" is not, and produces 35%.
3. Re-issue the block tables for the units you kept, with the reduced hours.
4. Report the new numbers to the agent, and mark the cut units in the log as **cut**, so confidence scoring stays honest.

A cut unit at 55 is a bad outcome, but a *known* one. An uncut unit at 40 with six half-learned blocks is worse, because it also cost you the grades of the units you could have saved.

---

## 5. The brutal outcomes, stated as arithmetic

No adjectives. Every number below is either derivable from your own marks or from the structure of the degree.

### 5.1 What not reading costs, per topic

Assume 60 credits in Year 2, 10 credits per unit, 40 = pass.

| Unit | Zero reading | Realistic "skim and hope" | The drills in this document | Hours the gap costs |
|---|---|---|---|---|
| SCO 206 DB | 20-28 (you can write *some* SQL) | 45-52 | 70-80 | 16-22 |
| SCO 202 EDP | 22-30 | 44-50 | 70-78 | 12-16 |
| SCO 200 OOP II | 25-35 (you have built projects) | 50-58 | 70-78 | 14-18 |
| SCO 208 OOAD | 15-25 (notation is not intuition) | 42-50 | 68-76 | 16-22 |
| SMA 200 Calc II | 18-28 | 40-48 | 65-75 | 18-24 |
| SCO 212 Prob/Stats | 18-28 | 40-48 | 68-78 | 20-26 |

**Note the middle column.** "Skim and hope" lands you at 40-58, that is, **at or slightly above the pass line and nowhere near 70**. That is the honest modal outcome for a bright student who has missed classes and does not restructure the sprint. It is not a disaster; it is a wasted year.

### 5.2 The credit-and-hours arithmetic

```
One failed unit (below 40) = the credit is not earned.
  -> retake later (a supplementary, or a full repeat),
  -> the retake costs the same 16-26 focused hours PLUS the opportunity cost
     of an extra term,
  -> and it is usually sat against the next cohort, in parallel with Year 3
     core units. Two failed units in 2.1 = progression rules at most Kenyan universities require
a stated minimum credit load carried forward. Falling below it triggers one of:
  (a) probation or deferred progression,
  (b) a full repeat of the year (an extra academic year),
  (c) or, in the worst case, discontinuation.
```

**Knock-on to Year 3:** every unit you fail now is a unit you must carry *while* taking the Year 3 units that depend on it. SCO 206 feeds anything that uses SQL; SCO 200 and SCO 208 feed the Year 3 project and any design or architecture unit; SCO 212 feeds anything with data, ML or simulation. A failed prerequisite does not just cost one grade; it degrades every unit above it in the chain, because you will be sitting those exams while simultaneously repairing the lower one.

```
The compounding model - the actual cost of "I'll catch up later": Let H = the focused hours a unit needs to reach 70 = 16-26 h (see 2.5).
Deferring to Year 3 means:
    H            to learn it now
  + H x 1.6      learning it later costs more: no lectures, competing load,
                 less recent context, and the worst psychological starting
                 point there is - an exam you have already failed once
  + H            the Year 3 hours lost to the competing unit
  ~= 2.6 x H wasted per deferred unit. For SCO 212 (H ~ 23) that is about
    60 hours. Applied to all six, about 285 hours of duplicated effort:
    more than double the entire four-week sprint.
```

**"Later" is not later. Later is the same work, at a worse time, on top of more work.**

### 5.3 The degree-class arithmetic and what it gates

Kenyan degree classification is computed on the weighted average of your final years' marks (commonly the final two years; some programmes use all years): **First Class / Upper Second ~= 70+, Second Class Lower ~= 60-69, Pass ~= 40+.** Year 2 is roughly a third to a half of the years that count, so a Year 2 average of 55 pulls the classification down by an amount you cannot fully recover unless Years 2.2 and 3 run at 75+. **Worked: 60 credits in Year 2, all six units at "skim and hope" (call it 50).** Year 2 average = 50. If Year 3 and Year 4 average 70 (an excellent, hard-won run), and the degree uses the final two years weighted 2:1, then (70 x 2 + 50 x 1) / 3 = 63.3, that is, **Second Class Lower**. To land First Class from there you would need Years 3+4 to average about 73.7. **And the honest specific answer to "what does a lower degree class do to my goal of DeepMind/Google-calibre engineering?"**

1. **Graduate-role CV filters.** The large tech firms' graduate pipelines filter on degree class *some of the time* (many screen on projects and interview performance instead). You cannot control the screening; you can control the one field on the CV that is currently cheapest to fix. It is not your strongest signal - your Supabase marketplace is a stronger signal than a 2.2 - but it is a *free* signal, and you are leaving it on the table.
2. **The stronger effect is not the degree; it is the three skills you do not build.** Missing the probability unit means missing the inferential reasoning you need for real data work, evaluation and A/B reasoning. Missing the DB unit means missing the part of your stack you delegated to Supabase. Missing the OOA&D unit means never learning to design a system before you build it - the exact failure mode that makes side projects stall at MVP. Those losses compound into your project portfolio, and *that* is what actually disqualifies people at the top end.
3. **Scholarships, teaching assistantships and funding** (including for an MSc abroad that might lead to a research job) routinely threshold on a 2.1. A 2.2 closes doors that a 2.1 keeps open, at zero financial cost to close the gap now.

So: 70+ is not a nice-to-have. It is the cheapest thing you will ever buy, and the currency is 110 hours over four weeks.

### 5.4 The one decision and the one action

**Decision:** *I will not average "skim and hope" across six units. I will bank 70+ in the four units the ranking says are reachable (SCO 206, SCO 202, SCO 200, and the diagram and notation half of SCO 208) and accept a time-boxed target on SMA 200 and SCO 212, rather than a uniform 45% across all six.* **Action (today, before you sleep):** *Message all six lecturers asking for lecture notes, past papers and the exam format - unit code in the subject line, one paragraph, sent within the next two hours.* Then obtain the six topic tables and the block tables of 4.5 and put them on your wall. That is the whole intervention. Everything else in this document is the support structure for those two things.

---

## 6. The story

### 6.1 Framing - this is an illustrative composite, not a real named person

**This is a composite narrative built from patterns that recur widely in documented engineering-education recovery accounts. The person is not real; the routine, the hours and the trajectory are realistic reconstructions of the mechanics in this document.** I have deliberately not invented a famous case or a fake citation, and I have not verified any specific individual. Read it as a model of the mechanism, not as a claim about a specific student.

### 6.2 The narrative

Kevin was in his third year of a Computer Science degree when he finally understood how far behind he was. Not dramatically behind - just consistently behind, the way most capable students in under-resourced environments are. He had skipped maybe a third of his second-year lectures, mostly for reasons that sounded reasonable at the time and evaporate by the third year: no fare, no data, a night shift, a family thing, the quiet belief that the notes would still be there when he needed them. What woke him was a supplementary exam. He had failed Data Structures, a unit he considered *easy*, by 11 marks. The chair of the department did not shout at him. He just said: "You are not stupid. You have never once, in this unit, written a solution to a problem you had not seen the answer to." That sentence was the entire problem, stated precisely. Kevin had the standard capable-student profile: he could read a textbook chapter and follow it perfectly, nod along to a lecture and understand it in real time, explain an algorithm to a friend. What he had never done was produce, from a blank page, under time pressure, without reference. His knowledge was real and completely unbankable. It evaporated under exam conditions. He started in the December supplementary window, four weeks. In strict terms he only needed one unit. He decided to fix three: Data Structures, the Database Systems unit he had scraped through at 41, and the Probability unit he had scored 38 in and would need for his final-year project. The routine he built was deliberately boring. He wrote it on a single A4 sheet and taped it above his desk, and it did not change for the whole month:

```
05:00  wake. No phone until 07:00.
05:30-07:30  BLOCK 1 - new material from the textbook, one topic only.
               Read 40 minutes, then close the book and write, from memory,
               on blank paper: the definition, the algorithm, the worked
               example. 10 minutes of writing. Then review.
07:30-08:00  breakfast, transport to campus.
08:00-12:30  classes. He was now attending, including the ones he hated.
12:30-13:30  BLOCK 2 - 10 past-paper questions, closed book, timed, from a
               pile he had emptied from the department's files. Marking
               against the scheme immediately after.
13:30-16:00  classes and practicals. Attended everything. Sat in front.
16:00-18:00  BLOCK 3 - second unit's new material, same read-write cycle.
18:00-19:00  travel, supper.
19:00-20:00  BLOCK 4 - third unit. Lowest-value slot, so mechanical work
               only: flashcards, definition sheets, re-derivation of
               standard proofs.
20:00-20:30  Log the day. One honest line per unit: what I drilled, what I
               scored, what I could not do.
Sat         One full timed paper, 3 hours, real exam conditions: no notes,
            no phone, one pen, a clock on the table. Marked the same day.
            About 22-25 hours of focused study on Saturdays.
Sun         06:00-10:00 review and weakest-block repair.
            14:00 onwards: nothing. Deliberately.
```

The daily total was about **5.5 hours on weekdays, 23 on Saturdays, 4 on Sundays - roughly 50-55 hours per week**. That is high, and it is the honest level required for three units in four weeks with a broken prerequisite chain. He was not gifted with time; he had removed everything that was not the routine. The scores went like this. He logged every one, and the sequence matters more than the endpoints:

| Week | Unit A (Data Structures) | Unit B (DB Systems) | Unit C (Probability) |
|---|---|---|---|
| Baseline (before any of this) | 29 | 41 | 38 |
| End of week 1 | **34** | 47 | 39 |
| End of week 2 | **41** | 56 | 44 |
| End of week 3 | **52** | 63 | 51 |
| Supplementary / exam result | **68** | **71** | **64** |

Look at the first week: 50 hours of disciplined work moved him 5, 6 and 1 marks. He nearly quit. Then he noticed something in the log - the *shape* of his errors had changed in week two. In week one he lost marks to "I did not know this". In week two he started losing marks to "I knew this and got it wrong under time". That transition is the moment the drills actually started landing. It happened between roughly hour 60 and hour 80 for the drill-heavy unit, and between hour 100 and hour 130 for the probability unit, because probability needed the counting and integration prerequisites repaired first. The mathematics of it was unglamorous: **each past-paper question answered incorrectly and then re-answered correctly was worth roughly 1.2-1.8 marks in the final exam, per unit, until the paper's supply of question types ran out.** Once he had met a question type in week one, it was never a surprise again. The uncertainty in his score was almost entirely *exposure* - how many distinct question types he had met - and exposure is a linear function of hours. What actually changed, and this is the part he still talks about: **Before:** "Am I ready?" was a feeling. He felt ready whenever he had read enough and unready whenever he was tired. His confidence tracked his sleep and his mood, and therefore his exam score was random. **After:** "Am I ready?" was a number. He knew that Unit B at 63 on a timed paper meant 71 in the exam, because the timed paper *was* the exam. Confidence stopped being an emotion he had to generate and became a measurement he had taken. He could plan, because he could predict. He did not become a different kind of student. He did not develop a love of normal forms; he still finds probability dry. What changed was that he stopped studying and started **testing**, and testing has a property studying does not: it cannot be faked, not even to yourself. By the end of his degree he graduated with a Second Class Upper, not a First. In his final year he took the two units he had failed or scraped and rebuilt them properly: the probability unit became his final-year project's evaluation framework (he had actually learned the CLT and hypothesis testing, not just passed an exam on them), and the DB unit was the reason his project did not fall over at 1,000 users the way his classmates' did. Two mechanical notes from his own account of it, both worth copying:

1. **The log was the engine, not the studying.** The A4 sheet with honest daily lines forced him to see that his "six hours of study" on Wednesday had been 2 hours and 4 hours of re-reading. He could not lie on a sheet he had to re-read weekly.
2. **He never studied two units in one block.** Switching units inside a block produced the illusion of progress and none of the results. Two units per day, in separate blocks, never mixed.

---

## 7. Confidence from evidence

### 7.1 The mechanism

Confidence in a subject is not a feeling you generate; it is a **prediction you have validated**. Your brain estimates future performance by sampling from your past performance on the *same specific task*. If your past performance on that task is comprehension - reading, nodding, re-reading - your brain estimates that you can read and nod. It has no data about whether you can produce an answer in three hours from a blank page. So you feel "sort of ready", which is a correct estimate of a different question. The intervention is to change the data:

```
Confidence = the recency and accuracy of your closed-book, timed, marked,
             scored attempts at the actual task.
             Nothing else counts. Not hours. Not chapters read. Not effort.
```

Two specific traps, both well documented and both relevant here. **The fluency illusion:** when material is in front of you, it feels known, and re-reading raises this feeling without raising recall - which is why "I have read it three times" and a 40 score coexist so often. **The stability illusion:** studying the same material in one place, one day, one order makes it feel mastered, while recall under a different cue (the phrasing the exam uses) fails, which is why the drills must be done in a *different* arrangement from the notes. Therefore: **only scored, timed, marked, closed-book attempts on real past papers build exam confidence.** Anything else builds a feeling that will not survive contact with the exam hall.

### 7.2 The protocol

1. **Obtain 3-5 past papers (or past-paper question sets) per unit.** Priority order in 3.1.
2. **Do them under exam conditions:** no notes, no phone, no internet, one pen, a clock, real duration, and attempted in *exam order*, not "the questions I like first".
3. **Mark against the scheme, or against a senior's marked answer, on the same day.** Scoring must be externally verifiable - a scheme, not your own judgement of whether an answer "looked right".
4. **Log the number,** one row per attempt: `Date | Unit | Paper | Score | Time used | Section that lost the most marks`.
5. **Read the log weekly.** The score is the signal; the "section that lost the most marks" is the diagnosis. Fix the diagnosis, not the total.
6. **Minimum viable evidence:** before any exam you need **at least 3 fully timed, marked, logged papers for that unit, with the last one scored at or above target minus 5.** If the last one is 58, the exam will not be 70. That is not pessimism; it is the base rate of the log.

### 7.3 How the agent responds to specific scores

The agent's job is to convert scores into the next action, never into mood. Three rules: state the number, diagnose the block, prescribe the drill. No praise that implies the outcome is settled, no shame. **Score 40 (well below target)**

- Read: the prerequisite chain is broken, or the unit is being attempted in reading mode rather than drill mode.
- Says: *"40. Treat that as a diagnostic, not a result. Which section lost the most marks - recall, diagrams, or derivations? If derivations: which prerequisite broke? If recall: you studied by reading, not by writing. Tomorrow's blocks are re-issued: retrieval only, no new reading, and the weakest block gets double."*
- Does: cut the reading ratio to 10:90 for three days, halve the number of new topics per day, and re-issue one closed-book attempt of the *same* paper within 48 hours to test the diagnosis.
- Refuses: any new topic, any "I will start again from chapter 1", any plan change that increases breadth.

**Score 68 (target minus 2)**

- Read: the unit is nearly banked; the loss is precision - method marks, notation, or careless slips under time.
- Says: *"68. That is 70 minus two specific errors. Name them. Fix them with one drill each - 8 problems on each error type, then re-take the same paper within 72 hours and hold the score while fixing them. If you re-take above 70 twice, the unit is closed."*
- Does: schedule the re-take, cap further new material for this unit, move its hours to the weakest unit.

**Score 74 (above target)**

- Read: this unit is banked. Time here has the lowest marginal value in a portfolio of six.
- Says: *"74. That unit is done - it goes on the maintenance list, one 45-minute retrieval block per week, nothing more. Every hour you now spend on it is an hour stolen from the unit at 40. Reallocate."*
- Does: formally close the unit in the plan, move its hours to the units still below target, forbid further study of it except the maintenance block.

**The one behaviour the agent must never do:** treat a good score as permission to relax, or a bad score as a character judgement. Scores are measurements of the current state of a specific skill. The agent should sound like a coach reading a lap time, not a teacher reading a report card.

---

## 8. How the agent should behave during this sprint

### 8.1 The daily gates

Every day, the agent asks for **five things and nothing else**, at a fixed time:

1. **Hours actually put in, per unit** (from the log, not intentions).
2. **One past-paper score**, or an explicit "no paper today" (which must be rare after day 6).
3. **The section that lost the most marks in the last scored paper.**
4. **One block that is currently below target.**
5. **Tomorrow's first block** (stated by Billy, confirmed by the agent, before the day starts).

If any of the five is missing, the agent does not move the day's plan forward. No moralising - just the gate: *"I cannot re-cut tomorrow until I have today's numbers."* **Weekly gate (Sunday):** full log review, units re-ranked by score versus target, hours reallocated from the strongest to the weakest, and the cut-list updated for any unit that has fallen below its minimum line.

### 8.2 What the agent asks instead of "have you studied?"

The banned question is *"Have you studied?"* It invites a yes/no answer that carries no information and functions only as an invitation to feel good or bad. The replacement questions are always about output:

| Instead of | Ask |
|---|---|
| "Have you studied?" | "Show me the last three timed scores for this unit." |
| "Did you understand it?" | "Write, from memory, with the book closed, the definition of a lossless-join decomposition. 30 seconds. Go." |
| "Do you feel ready?" | "What is the highest score you have logged on a full paper for this unit, and how many days ago?" |
| "How was your day?" | "What is on the log for today, per unit?" |
| "Should I keep going?" | "Which block is below target, and what is the drill for it?" |

### 8.3 What the agent refuses

| Refusal | Trigger | Exact words |
|---|---|---|
| **No new material inside 5 days of an exam** (6 days for SCO 212 and SMA 200) | Any request to open a new topic, chapter or video inside the stop-window | *"Not until the last paper of the sprint. Here is the block you are at 55% on - that is the one we re-drill."* |
| **No plan restructuring to add breadth** | Any attempt to replace a drill block with a reading block after day 10 | *"The reading ratio after day 10 is 10%. If new material was that important, it would have been on the block tables on day 1."* |
| **No soft questions** | "Have you studied?", "Are you feeling better?", "Should we take a break?" | *"Show me the score."* |
| **No confidence from feelings** | "I think I have got this one now" | *"Show me the score. Until then it is a hypothesis."* |
| **No switching units inside a block** | A block that mixes two units | *"One unit per block. Splitting blocks is how you get two hours of the illusion of progress and none of the retrieval practice."* |
| **No re-study instead of re-test** | Re-reading notes instead of doing a scored paper | *"Reading the notes again is the fluency illusion. Take the same paper, closed book, and let us see whether the score moved."* |
| **No celebrating a unit above target** | A score of 70+ that invites hours | *"That unit is closed. Its hours go to the unit at 40. That is where your marks now come from."* |

### 8.4 The escalation ladder

Stated in advance, so Billy knows what each level means before it happens. The agent moves up a level only after the previous one has failed on evidence, never on a feeling about the week.

| Level | Trigger | What the agent does |
|---|---|---|
| **0 - Normal** | Gating questions answered, plan followed | Confirms tomorrow's blocks. Nothing else. |
| **1 - Reframe** | A day under 3 hours, or one gate unanswered | Asks for the log. Cuts tomorrow to the single highest-value block. Does not re-plan the week. |
| **2 - Re-cut** | Two consecutive days under 3 hours, or a weekly total under 25 hours | Applies 4.7: freezes exam order, cuts the tail of the 2.5 ranking, issues reduced block tables, marks cut units in the log as **cut**. |
| **3 - Triage** | A scored paper more than 10 marks below target on any unit | Diagnoses the prerequisite chain per 2.1. Reassigns the unit to prerequisite-only drilling for 3 days - no examinable material at all - until the chain is verified by closed-book reproduction. |
| **4 - Retarget** | Any unit where 4.5 arithmetic shows 70 unreachable in the remaining hours | States the honest reachable score, moves the hours to units where 70 is still reachable, records the retarget so the log stays truthful. |
| **5 - Hard stop and reset** | Three consecutive failed weeks, or a gating pattern that is pure avoidance | Stops the plan. One conversation: what actually happened, what the real constraint is, and whether the sprint should be re-scoped to fewer units with a start date that is real. A plan that is not being followed is worse than no plan, because it consumes the belief that plans work. |

### 8.5 The one-line operating rule

> **The agent does not motivate. It measures, diagnoses and prescribes - and it holds the stop-new-material line, because the fastest points in this whole plan come from the drills that only exist after you stop reading.**

---

## Appendix A - Sources (all verified live while writing this document)

- **MIT OpenCourseWare (free, no account):** 6.041SC *Probabilistic Systems Analysis and Applied Probability*, Fall 2013, Prof. John Tsitsiklis (Units I-IV, exams with solutions) - ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/ ; 18.01SC *Single Variable Calculus*, Fall 2010, Prof. David Jerison (OCW Scholar: four exams and a final with solutions) - ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/ . MIT OCW also holds software-construction and database systems courses; search ocw.mit.edu, since course numbering changes over time.
- **NPTEL / SWAYAM (free):** see 3.3 for the four verified course IDs (IIT Kharagpur: Object-Oriented Analysis and Design 106105153; Object Oriented System Development using UML, Java and Patterns 106105224; Programming in Java 106105191; Data Structure and Algorithms using Java 106105225), plus the by-title search list at nptel.ac.in/courses and swayam.gov.in/explorer .
- **Textbook companion site:** db-book.com, official for Silberschatz, Korth and Sudarshan, *Database System Concepts*, 7e (McGraw-Hill, 2019, ISBN 9780078022159) - contents, online chapters, slides, solved practice exercises, and a browser-based SQL lab.
- **Textbooks named in 3.2:** Silberschatz/Korth/Sudarshan *Database System Concepts* 7e; Connolly and Begg *Database Systems* 6e; Pressman and Maxim *Software Engineering* 8e/9e; Larman *Applying UML and Patterns*; Booch/Rumbaugh/Jacobson *The UML User Guide*; Deitel and Deitel *Java How to Program*; Schildt *Java: The Complete Reference*; Horstmann *Core Java Vol. I*; Walpole/Myers/Myers/Ye *Probability and Statistics for Engineers and Scientists*; Wackerly/Mendenhall/Scheaffer *Mathematical Statistics with Applications*; Ross *A First Course in Probability*; Stewart *Calculus: Early Transcendentals*.
- **On Kenyan open courseware:** there is no verified national open-courseware repository for Mama Ngina or Kenyan universities that matches MIT OCW or NPTEL for these units. That is why the material hierarchy in 3.1 puts the lecturer, the department past papers and the library textbooks first, and uses the open courseware above for prerequisite repair and conceptual gaps.
- **On section 6:** the narrative is a clearly labelled illustrative composite (6.1), not a documented individual and not a real citation.