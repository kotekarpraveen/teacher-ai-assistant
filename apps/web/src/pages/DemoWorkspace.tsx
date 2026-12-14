import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

type Tool = "lesson" | "explanation" | "worksheet" | "quiz" | "visual";
type Language = "English" | "ಕನ್ನಡ";

const tools: { id: Tool; label: string; description: string }[] = [
  { id: "lesson", label: "Lesson plan", description: "A structured classroom-ready teaching flow" },
  { id: "explanation", label: "Explain a concept", description: "Simple explanations and real-life examples" },
  { id: "worksheet", label: "Worksheet", description: "Practice questions with a teacher answer key" },
  { id: "quiz", label: "Quiz", description: "Quick formative assessment" },
  { id: "visual", label: "Visual learning", description: "A board-friendly concept map outline" },
];

const englishContent: Record<Tool, { title: string; sections: { heading: string; body: string }[] }> = {
  lesson: {
    title: "How microorganisms affect our lives",
    sections: [
      { heading: "Learning intentions", body: "Students will describe what microorganisms are, identify common groups, and give examples of helpful and harmful effects." },
      { heading: "Starter · 5 minutes", body: "Ask: Why does dough rise after it is left in a warm place? Invite students to share observations before introducing yeast." },
      { heading: "Explain · 12 minutes", body: "Microorganisms are very small living organisms. Some can be useful in food preparation and decomposition; some can cause disease or spoil food." },
      { heading: "Classroom activity · 10 minutes", body: "Ask pairs to sort everyday examples into useful, harmful, or context-dependent. Discuss why hygiene and safe food handling matter." },
      { heading: "Check understanding", body: "Name one useful microorganism-related process. Why should food be stored safely? What is one way infections can spread?" },
      { heading: "Recap and homework", body: "Students write two helpful and two harmful effects of microorganisms, with one example each." },
    ],
  },
  explanation: {
    title: "Microorganisms — a simple explanation",
    sections: [
      { heading: "In simple words", body: "Microorganisms are living things so small that most cannot be seen clearly without a microscope." },
      { heading: "Everyday connection", body: "Yeast is used in some baking. Microorganisms also help break down dead matter in the environment." },
      { heading: "Important distinction", body: "Not all microorganisms are harmful. Their effects depend on the organism and the situation." },
      { heading: "Ask the class", body: "Can you think of a process at home or in nature where tiny living things may be involved?" },
    ],
  },
  worksheet: {
    title: "Practice worksheet · Microorganisms",
    sections: [
      { heading: "A. Multiple choice", body: "1. Which instrument helps us observe many microorganisms?  A) Telescope  B) Microscope  C) Periscope" },
      { heading: "B. Short answer", body: "2. What is a microorganism?  3. Give one example of a useful role played by microorganisms." },
      { heading: "C. Think and explain", body: "4. Why is it important to keep food covered and stored properly?" },
      { heading: "Teacher key", body: "1. B) Microscope. 2. A living organism too small to be seen clearly with the unaided eye. 3. Example: yeast is used in baking. 4. Safe storage helps reduce contamination and spoilage." },
    ],
  },
  quiz: {
    title: "Quick check · 5 questions",
    sections: [
      { heading: "Question 1", body: "What tool is commonly used to observe microorganisms?  A) Microscope  B) Compass  C) Thermometer" },
      { heading: "Question 2", body: "True or false: Every microorganism causes disease." },
      { heading: "Question 3", body: "Name one way microorganisms are useful to people." },
      { heading: "Answer key", body: "1. A) Microscope. 2. False. 3. Example: yeast is used in baking. Review answers with students and ask them to explain their reasoning." },
    ],
  },
  visual: {
    title: "Board visual · Microorganisms around us",
    sections: [
      { heading: "Centre concept", body: "MICROORGANISMS — very small living organisms; many require a microscope to be observed." },
      { heading: "Branch 1 · Useful roles", body: "Food preparation • decomposition • other beneficial processes (use textbook examples for the lesson)." },
      { heading: "Branch 2 · Harmful effects", body: "Some cause disease • some spoil food. Connect each point to prevention and hygiene." },
      { heading: "Teacher drawing prompt", body: "Draw a central circle and two branches: 'Useful' and 'Can be harmful'. Add one locally familiar example under each branch and ask students to contribute another." },
    ],
  },
};

const kannadaContent: Record<Tool, { title: string; sections: { heading: string; body: string }[] }> = {
  lesson: {
    title: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ನಮ್ಮ ಜೀವನದ ಮೇಲೆ ಬೀರುವ ಪರಿಣಾಮ",
    sections: [
      { heading: "ಕಲಿಕೆಯ ಉದ್ದೇಶಗಳು", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಯಾವುವು, ಅವುಗಳ ಸಾಮಾನ್ಯ ಗುಂಪುಗಳು ಮತ್ತು ಉಪಯುಕ್ತ ಹಾಗೂ ಹಾನಿಕಾರಕ ಪರಿಣಾಮಗಳನ್ನು ವಿದ್ಯಾರ್ಥಿಗಳು ವಿವರಿಸುತ್ತಾರೆ." },
      { heading: "ಆರಂಭಿಕ ಚಟುವಟಿಕೆ · 5 ನಿಮಿಷ", body: "ಪ್ರಶ್ನೆ: ಹಿಟ್ಟನ್ನು ಬೆಚ್ಚಗಿನ ಸ್ಥಳದಲ್ಲಿ ಇಟ್ಟಾಗ ಅದು ಏಕೆ ಉಬ್ಬುತ್ತದೆ? ವಿದ್ಯಾರ್ಥಿಗಳ ಅನುಭವಗಳನ್ನು ಕೇಳಿ." },
      { heading: "ವಿವರಣೆ · 12 ನಿಮಿಷ", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಅತಿ ಚಿಕ್ಕ ಜೀವಿಗಳು. ಕೆಲವು ಆಹಾರ ತಯಾರಿಕೆ ಮತ್ತು ಕೊಳೆಯುವಿಕೆಯಲ್ಲಿ ಸಹಾಯ ಮಾಡುತ್ತವೆ; ಕೆಲವು ರೋಗ ಅಥವಾ ಆಹಾರ ಹಾಳಾಗಲು ಕಾರಣವಾಗಬಹುದು." },
      { heading: "ಚಟುವಟಿಕೆ · 10 ನಿಮಿಷ", body: "ಜೋಡಿಗಳಾಗಿ ದೈನಂದಿನ ಉದಾಹರಣೆಗಳನ್ನು ಉಪಯುಕ್ತ, ಹಾನಿಕಾರಕ ಅಥವಾ ಸಂದರ್ಭಕ್ಕೆ ಅನುಗುಣವಾದವು ಎಂದು ವಿಂಗಡಿಸಲು ಹೇಳಿ." },
      { heading: "ಅರ್ಥೈಸಿಕೊಂಡಿದೆಯೇ?", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳ ಒಂದು ಉಪಯುಕ್ತ ಕೆಲಸವನ್ನು ಹೇಳಿ. ಆಹಾರವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಡುವುದು ಏಕೆ ಮುಖ್ಯ?" },
    ],
  },
  explanation: {
    title: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು — ಸರಳ ವಿವರಣೆ",
    sections: [
      { heading: "ಸರಳವಾಗಿ ಹೇಳುವುದಾದರೆ", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಅಷ್ಟು ಚಿಕ್ಕ ಜೀವಿಗಳು; ಅವುಗಳಲ್ಲಿ ಬಹಳವನ್ನು ಬರಿಗಣ್ಣಿನಿಂದ ಸ್ಪಷ್ಟವಾಗಿ ನೋಡಲು ಸಾಧ್ಯವಿಲ್ಲ." },
      { heading: "ದೈನಂದಿನ ಜೀವನದ ಉದಾಹರಣೆ", body: "ಕೆಲವು ಬೇಕರಿ ಪದಾರ್ಥಗಳ ತಯಾರಿಕೆಯಲ್ಲಿ ಈಸ್ಟ್ ಬಳಸಲಾಗುತ್ತದೆ. ಪರಿಸರದಲ್ಲಿ ಸತ್ತ ವಸ್ತುಗಳ ವಿಭಜನೆಗೂ ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಸಹಾಯ ಮಾಡುತ್ತವೆ." },
      { heading: "ಮುಖ್ಯ ಅಂಶ", body: "ಎಲ್ಲಾ ಸೂಕ್ಷ್ಮಜೀವಿಗಳೂ ಹಾನಿಕಾರಕವಲ್ಲ. ಅವುಗಳ ಪರಿಣಾಮ ಜೀವಿಯ ಪ್ರಕಾರ ಮತ್ತು ಪರಿಸ್ಥಿತಿಯನ್ನು ಅವಲಂಬಿಸಿರುತ್ತದೆ." },
    ],
  },
  worksheet: {
    title: "ಅಭ್ಯಾಸ ಪತ್ರಿಕೆ · ಸೂಕ್ಷ್ಮಜೀವಿಗಳು",
    sections: [
      { heading: "A. ಬಹು ಆಯ್ಕೆ ಪ್ರಶ್ನೆ", body: "1. ಅನೇಕ ಸೂಕ್ಷ್ಮಜೀವಿಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಯಾವ ಸಾಧನ ಸಹಾಯ ಮಾಡುತ್ತದೆ?  A) ದೂರದರ್ಶಕ  B) ಸೂಕ್ಷ್ಮದರ್ಶಕ  C) ಪೆರಿಸ್ಕೋಪ್" },
      { heading: "B. ಚಿಕ್ಕ ಉತ್ತರ", body: "2. ಸೂಕ್ಷ್ಮಜೀವಿ ಎಂದರೇನು?  3. ಸೂಕ್ಷ್ಮಜೀವಿಗಳ ಒಂದು ಉಪಯುಕ್ತ ಕಾರ್ಯವನ್ನು ಬರೆಯಿರಿ." },
      { heading: "C. ಯೋಚಿಸಿ ಉತ್ತರಿಸಿ", body: "4. ಆಹಾರವನ್ನು ಮುಚ್ಚಿ ಸರಿಯಾಗಿ ಸಂಗ್ರಹಿಸುವುದು ಏಕೆ ಮುಖ್ಯ?" },
      { heading: "ಶಿಕ್ಷಕರ ಉತ್ತರ ಸೂಚಿ", body: "1. B) ಸೂಕ್ಷ್ಮದರ್ಶಕ. 2. ಬರಿಗಣ್ಣಿನಿಂದ ಸ್ಪಷ್ಟವಾಗಿ ಕಾಣದಷ್ಟು ಚಿಕ್ಕ ಜೀವಿ. 3. ಉದಾಹರಣೆ: ಈಸ್ಟ್ ಬೇಕರಿಯಲ್ಲಿ ಉಪಯೋಗವಾಗುತ್ತದೆ. 4. ಆಹಾರ ಕಲುಷಿತವಾಗುವುದು ಮತ್ತು ಹಾಳಾಗುವುದನ್ನು ಕಡಿಮೆ ಮಾಡಲು." },
    ],
  },
  quiz: {
    title: "ತ್ವರಿತ ಮೌಲ್ಯಮಾಪನ · 5 ಪ್ರಶ್ನೆಗಳು",
    sections: [
      { heading: "ಪ್ರಶ್ನೆ 1", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಯಾವ ಸಾಧನ ಬಳಸುತ್ತಾರೆ?  A) ಸೂಕ್ಷ್ಮದರ್ಶಕ  B) ದಿಕ್ಸೂಚಿ  C) ಥರ್ಮಾಮೀಟರ್" },
      { heading: "ಪ್ರಶ್ನೆ 2", body: "ಸತ್ಯ ಅಥವಾ ಸುಳ್ಳು: ಎಲ್ಲಾ ಸೂಕ್ಷ್ಮಜೀವಿಗಳೂ ರೋಗ ಉಂಟುಮಾಡುತ್ತವೆ." },
      { heading: "ಪ್ರಶ್ನೆ 3", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳ ಒಂದು ಉಪಯುಕ್ತ ಕಾರ್ಯವನ್ನು ಹೆಸರಿಸಿ." },
      { heading: "ಉತ್ತರ ಸೂಚಿ", body: "1. A) ಸೂಕ್ಷ್ಮದರ್ಶಕ. 2. ಸುಳ್ಳು. 3. ಉದಾಹರಣೆ: ಈಸ್ಟ್ ಬೇಕರಿಯಲ್ಲಿ ಉಪಯೋಗವಾಗುತ್ತದೆ." },
    ],
  },
  visual: {
    title: "ಫಲಕದ ಚಿತ್ರ · ನಮ್ಮ ಸುತ್ತಲಿನ ಸೂಕ್ಷ್ಮಜೀವಿಗಳು",
    sections: [
      { heading: "ಮಧ್ಯದ ಕಲ್ಪನೆ", body: "ಸೂಕ್ಷ್ಮಜೀವಿಗಳು — ಅತಿ ಚಿಕ್ಕ ಜೀವಿಗಳು; ಅನೇಕವನ್ನು ಸೂಕ್ಷ್ಮದರ್ಶಕದಿಂದ ವೀಕ್ಷಿಸಬಹುದು." },
      { heading: "ಶಾಖೆ 1 · ಉಪಯುಕ್ತತೆ", body: "ಆಹಾರ ತಯಾರಿಕೆ • ವಿಭಜನೆ • ಇತರೆ ಉಪಯುಕ್ತ ಪ್ರಕ್ರಿಯೆಗಳು." },
      { heading: "ಶಾಖೆ 2 · ಹಾನಿಕಾರಕ ಪರಿಣಾಮ", body: "ಕೆಲವು ರೋಗ ಉಂಟುಮಾಡಬಹುದು • ಕೆಲವು ಆಹಾರ ಹಾಳುಮಾಡಬಹುದು. ಸ್ವಚ್ಛತೆಯೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಿ." },
      { heading: "ಶಿಕ್ಷಕರ ಸೂಚನೆ", body: "ಮಧ್ಯದಲ್ಲಿ 'ಸೂಕ್ಷ್ಮಜೀವಿಗಳು' ಎಂದು ಬರೆದು 'ಉಪಯುಕ್ತ' ಮತ್ತು 'ಹಾನಿಕಾರಕವಾಗಬಹುದು' ಎಂದು ಎರಡು ಶಾಖೆಗಳನ್ನು ಬಿಡಿಸಿ." },
    ],
  },
};

export default function DemoWorkspace() {
  const [board, setBoard] = useState("CBSE");
  const [grade, setGrade] = useState("8");
  const [subject, setSubject] = useState("Science");
  const [language, setLanguage] = useState<Language>("English");
  const [topic, setTopic] = useState("Microorganisms and everyday life");
  const [activeTool, setActiveTool] = useState<Tool>("lesson");
  const [generated, setGenerated] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedBodies, setEditedBodies] = useState<string[]>([]);
  const content = useMemo(() => (language === "English" ? englishContent : kannadaContent)[activeTool], [language, activeTool]);\n  const canGenerateSample = grade === "8" && subject === "Science";

  const generate = () => {
    setEditedTitle(content.title);
    setEditedBodies(content.sections.map((section) => section.body));
    setGenerated(true);
  };

  const chooseTool = (tool: Tool) => {
    setActiveTool(tool);
    setGenerated(false);
  };

  const currentTitle = generated ? editedTitle : content.title;
  const currentBodies = generated ? editedBodies : content.sections.map((section) => section.body);

  return (
    <div className="min-h-screen bg-[#F7F7FB] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white">T</span>
            <span><strong className="block text-sm sm:text-base">Teacher AI Assistant</strong><span className="text-xs text-slate-500">Meet-up demo workspace</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 sm:inline-flex">Guest demo · Temporary</span>
            <Link to="/signup" className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white hover:bg-violet-700">Create account</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Teacher workspace · Preview</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Prepare your next class with confidence.</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Explore teaching tools using a sample Class 8 Science topic. Review and edit the output before using it in class.</p>
            </div>
            <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Sample content · Not textbook-verified</span>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold text-slate-600">Curriculum board
              <select value={board} onChange={(event) => setBoard(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"><option>CBSE</option><option>Karnataka State Board</option></select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Class
              <select value={grade} onChange={(event) => setGrade(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900">{[6,7,8,9,10].map((value) => <option key={value} value={value}>Class {value}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Subject
              <select value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"><option>Science</option><option>Mathematics</option><option>Social Science</option><option>English</option></select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Output language
              <select value={language} onChange={(event) => { setLanguage(event.target.value as Language); setGenerated(false); }} className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"><option>English</option><option>ಕನ್ನಡ</option></select>
            </label>
          </div>
          <label className="mt-3 block text-xs font-semibold text-slate-600">Topic for this sample
            <input value={topic} onChange={(event) => setTopic(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-900" />
          </label>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-500">Teaching studio</h2>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {tools.map((tool) => (
                <button key={tool.id} type="button" onClick={() => chooseTool(tool.id)} className={`rounded-xl border px-3 py-3 text-left transition ${activeTool === tool.id ? "border-violet-300 bg-violet-50 text-violet-950" : "border-transparent hover:border-slate-200 hover:bg-slate-50"}`}>
                  <span className="block text-sm font-semibold">{tool.label}</span>
                  <span className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block">{tool.description}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">Guest access is read-and-edit only. Permanent library saving is available after sign-up.</div>
          </aside>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div><p className="text-xs font-bold uppercase tracking-wider text-violet-700">{tools.find((tool) => tool.id === activeTool)?.label}</p><h2 className="mt-1 text-xl font-bold">{generated ? "Review your sample output" : "Ready to create"}</h2><p className="mt-1 text-xs text-slate-500">{board} · Class {grade} · {subject} · {language}</p></div>
              <button type="button" onClick={generate} disabled={!canGenerateSample} className="min-h-11 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40">Generate sample</button>
            </div>

            {!canGenerateSample && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">The current demo sample is available for Class 8 Science only. Classes 6–10 are shown for navigation, but other class/subject content has not yet been verified or added.</p>}\n\n            {generated ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><strong>Sample fallback preview.</strong> This is illustrative content for product demonstration, not live AI output or verified board-textbook material. Confirm facts against your prescribed textbook before classroom use.</div>
                <label className="block text-xs font-semibold text-slate-600">Editable title<input value={currentTitle} onChange={(event) => setEditedTitle(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base font-semibold text-slate-900" /></label>
                {content.sections.map((section, index) => (
                  <div key={section.heading} className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-slate-800">{section.heading}</h3>
                    <textarea value={currentBodies[index] ?? ""} onChange={(event) => setEditedBodies((previous) => previous.map((body, bodyIndex) => bodyIndex === index ? event.target.value : body))} rows={3} className="mt-2 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100" />
                  </div>
                ))}
                <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                  <button type="button" onClick={() => window.print()} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Print this resource</button>
                  <Link to="/signup" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">Sign up to save resources</Link>
                  <button type="button" onClick={() => setGenerated(false)} className="min-h-11 rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Back to studio</button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-72 flex-col items-center justify-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl">✦</div>
                <h3 className="mt-4 text-lg font-bold">Create a {tools.find((tool) => tool.id === activeTool)?.label.toLowerCase()}</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Your sample will use the topic “{topic || "your selected topic"}”. Choose a board, class and language, then generate to review and edit the result.</p>
                <button type="button" onClick={generate} disabled={!canGenerateSample} className="mt-5 min-h-11 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40">Generate sample output</button>
              </div>
            )}
          </section>
        </div>
        <p className="pb-4 text-center text-xs leading-5 text-slate-500">Demo workspace changes are temporary and are not saved to a personal account. Verified curriculum content and live AI generation will be enabled as their sources and provider configuration are validated.</p>
      </main>
    </div>
  );
}
