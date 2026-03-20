import React, { useMemo, useRef, useState } from "react";
import "./App.css";
import { motion } from "framer-motion";
import { FaGithub, FaLinkedin, FaWhatsapp } from "react-icons/fa";
import { CreateMLCEngine } from "@mlc-ai/web-llm";

export default function App() {
  const [messages, setMessages] = useState([
    {
      from: "agent",
      text: "Hi! I'm Daya's mini agent. Ask me about his experience, projects, or how to reach him.",
    },
  ]);
  const [builder, setBuilder] = useState({
    name: "",
    title: "",
    tagline: "",
    about: "",
    skills: "",
    projects: "",
    email: "",
    linkedin: "",
    github: "",
    whatsapp: "",
  });

  const knowledge = useMemo(
    () => [
      {
        keywords: ["who", "you", "daya", "shankar", "summary", "bio"],
        answer:
          "I'm Daya Shankar, a Senior Software Engineer and Agentic AI Developer with 6+ years building backend systems, real-time apps, and enterprise automation.",
      },
      {
        keywords: ["experience", "years", "background"],
        answer:
          "I have 6+ years of experience across backend engineering, real-time systems, and agentic AI. I specialize in Node.js, Redis, ServiceNow/Ansible integrations, and automation at enterprise scale.",
      },
      {
        keywords: ["role", "current", "position", "title"],
        answer:
          "My focus is Agentic AI and backend engineering—designing scalable services, integrating enterprise tools, and shipping production-ready automation.",
      },
      {
        keywords: ["skills", "tech", "stack", "tools"],
        answer:
          "My core stack: Node.js, React, Vue.js, Ruby on Rails, Redis, Socket.io, Docker, and automation with Ansible. I also build with Framer Motion and modern frontend tooling.",
      },
      {
        keywords: ["projects", "work", "built", "portfolio"],
        answer:
          "Recent highlights: Agentic AI Systems (onboarding, RCA, optimization agents), an Enterprise Gateway App with MCP integration, a Fuel Automation System with OCR + PDF, and an IAS LMS built with Ruby on Rails.",
      },
      {
        keywords: ["contact", "reach", "email", "linkedin", "github", "whatsapp"],
        answer:
          "Reach me at daya23vats@gmail.com, LinkedIn linkedin.com/in/daya23shankar, GitHub github.com/Dayavats, or WhatsApp +91 95883 84046.",
      },
      {
        keywords: ["resume", "cv"],
        answer: "You can view my resume via the 'View Resume' button at the top (opens /resume.pdf).",
      },
      {
        keywords: ["location", "based", "where"],
        answer: "I'm based in India and work remotely with global teams.",
      },
      {
        keywords: ["availability", "open", "hire", "freelance"],
        answer:
          "I'm open to roles and projects involving backend systems, real-time collaboration, and AI/agentic automation. Feel free to ping me on LinkedIn or WhatsApp to talk specifics!",
      },
    ],
    []
  );

  // Smaller model for faster load; change here if you want a larger model
  const modelName = "Phi-3-mini-4k-instruct-q4f32_1-MLC";
  const engineRef = useRef(null);
  const [modelStatus, setModelStatus] = useState("offline");
  const [modelProgress, setModelProgress] = useState(0);
  const [useAi, setUseAi] = useState(false);

  const getAnswer = (userText) => {
    const normalized = userText.toLowerCase();

    // Give higher weight to more specific intent words to avoid ties
    const weights = {
      projects: 2,
      work: 2,
      built: 2,
      portfolio: 2,
      skills: 2,
      tech: 2,
      stack: 2,
      tools: 2,
      contact: 2,
      email: 2,
      linkedin: 2,
      github: 2,
      whatsapp: 2,
      resume: 2,
      cv: 2,
    };

    let best = { score: 0, answer: null };

    knowledge.forEach((item) => {
      const score = item.keywords.reduce((acc, kw) => {
        if (!normalized.includes(kw)) return acc;
        return acc + (weights[kw] || 1);
      }, 0);

      if (score > best.score) {
        best = { score, answer: item.answer };
      }
    });

    if (best.answer) return best.answer;

    return "I'm Daya's agent. Ask about his experience, key projects, skills, or how to contact him.";
  };

  const ensureEngine = async () => {
    if (engineRef.current) return engineRef.current;
    setModelStatus("loading");

    const engine = await CreateMLCEngine(modelName, {
      initProgressCallback: (p) => {
        setModelProgress(Math.round((p.progress || 0) * 100));
        setModelStatus(p.text || "loading");
      },
    });

    setModelStatus("ready");
    engineRef.current = engine;
    return engine;
  };

  const askQuestion = async (text) => {
    const clean = text.trim();
    if (!clean) return;
    let placeholderIndex = -1;

    setMessages((prev) => {
      const next = [
        ...prev,
        { from: "user", text: clean },
        { from: "agent", text: "Thinking...", loading: true },
      ];
      placeholderIndex = next.length - 1;
      return next;
    });

    // If AI is off, respond immediately with the rule-based answer
    if (!useAi) {
      setMessages((prev) =>
        prev.map((m, idx) =>
          idx === placeholderIndex ? { ...m, text: getAnswer(clean), loading: false } : m
        )
      );
      return;
    }

    try {
      const engine = await ensureEngine();
      const response = await engine.chat.completions.create({
        model: modelName,
        messages: [
          {
            role: "system",
            content:
              "You are Daya Shankar's on-page portfolio agent. Be concise, helpful, and specific. Always ground answers in the provided bio: 6+ years backend + real-time + agentic AI, Node.js, Redis, ServiceNow/Ansible integrations, key projects: Agentic AI Systems (onboarding, RCA, optimization), Enterprise Gateway App with MCP, Fuel Automation OCR+PDF, IAS LMS with Rails. Contact: daya23vats@gmail.com, LinkedIn linkedin.com/in/daya23shankar, GitHub github.com/Dayavats, WhatsApp +91 95883 84046. Location: India; works remote.",
          },
          { role: "user", content: clean },
        ],
      });

      const choice = response?.choices?.[0]?.message;
      const answer = Array.isArray(choice?.content)
        ? choice.content.map((c) => c.text || "").join("")
        : choice?.content || "Here are the details.";

      setMessages((prev) =>
        prev.map((m, idx) => (idx === placeholderIndex ? { ...m, text: answer, loading: false } : m))
      );
    } catch (err) {
      console.error(err);
      setMessages((prev) =>
        prev.map((m, idx) =>
          idx === placeholderIndex
            ? { ...m, text: getAnswer(clean) + " (fallback — model unavailable)", loading: false }
            : m
        )
      );
      setModelStatus("offline");
    }
  };

  const handleAsk = (e) => {
    e.preventDefault();
    const form = e.target;
    const input = form.elements.question;
    const text = input.value;
    askQuestion(text);
    input.value = "";
  };

  const handleBuilderChange = (e) => {
    const { name, value } = e.target;
    setBuilder((prev) => ({ ...prev, [name]: value }));
  };

  const downloadPortfolio = () => {
    const skills = builder.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const projects = builder.projects
      .split("\n")
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const [title, desc = ""] = p.split("|").map((x) => x.trim());
        return { title, desc };
      });

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${builder.name || "My Portfolio"}</title>
  <style>
    body { margin:0; font-family: 'Poppins', sans-serif; background: linear-gradient(135deg,#0f172a,#1e293b); color:white; }
    .container { max-width: 960px; margin:auto; padding:24px; }
    h1 { font-size: 2.6rem; margin-bottom: 6px; }
    h2 { color:#38bdf8; margin-top:0; }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:16px; }
    .card { background:#1e293b; padding:16px; border-radius:12px; }
    .skills span { background:#1e293b; padding:6px 10px; margin:4px; display:inline-block; border-radius:8px; }
    a { color:#38bdf8; text-decoration:none; }
    .contact a { margin-right:12px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${builder.name || "Your Name"}</h1>
    <h2>${builder.title || "Your Title"}</h2>
    <p>${builder.tagline || ""}</p>
    <section>
      <h3>About</h3>
      <p>${builder.about || ""}</p>
    </section>
    <section>
      <h3>Projects</h3>
      <div class="grid">
        ${projects
          .map(
            (p) =>
              `<div class="card"><strong>${p.title || "Project"}</strong><p>${p.desc || ""}</p></div>`
          )
          .join("")}
      </div>
    </section>
    <section>
      <h3>Skills</h3>
      <div class="skills">
        ${skills.map((s) => `<span>${s}</span>`).join("")}
      </div>
    </section>
    <section class="contact">
      <h3>Contact</h3>
      ${builder.email ? `<a href="mailto:${builder.email}">Email</a>` : ""}
      ${builder.linkedin ? `<a href="${builder.linkedin}" target="_blank">LinkedIn</a>` : ""}
      ${builder.github ? `<a href="${builder.github}" target="_blank">GitHub</a>` : ""}
      ${builder.whatsapp ? `<a href="https://wa.me/${builder.whatsapp.replace(/\\D/g, "")}" target="_blank">WhatsApp</a>` : ""}
    </section>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-portfolio.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container">

      {/* HERO */}
      <section className="hero">
        <motion.h1 initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          Daya Shankar
        </motion.h1>

        <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          Senior Software Engineer | Agentic AI Developer
        </motion.h2>

        <p>
          Building scalable backend systems, real-time apps & intelligent AI agents
        </p>

        <div className="intro-video-wrap">
          <video
            className="intro-video"
            src="/my_portfolio.mp4"
            poster="/poster.jpg"
            controls
            preload="metadata"
            playsInline
          />
          <p className="intro-caption">Quick intro — tap play to watch with sound.</p>
        </div>

        <div className="buttons">
          <a href="/resume.pdf" target="_blank" rel="noreferrer">
            <button className="primary">View Resume</button>
          </a>

          <a href="https://linkedin.com/in/daya23shankar" target="_blank" rel="noreferrer">
            <button className="secondary">LinkedIn</button>
          </a>

          <a href="https://github.com/Dayavats" target="_blank" rel="noreferrer">
            <button className="secondary">GitHub</button>
          </a>

          <a 
            href="https://wa.me/919588384046?text=Hi%20Daya%2C%20I%20visited%20your%20portfolio%20and%20wanted%20to%20connect." 
            target="_blank" 
            rel="noreferrer"
          >
            <button className="primary">WhatsApp Me</button>
          </a>
        </div>
      </section>

      {/* ABOUT */}
      <section>
        <h2>About</h2>
        <p>
          6+ years of experience building backend systems, real-time applications, and enterprise automation.
          Specialized in Node.js, Redis, and Agentic AI systems integrating ServiceNow, Ansible, and enterprise tools.
        </p>
      </section>

      {/* PROJECTS */}
      <section>
        <h2>Projects</h2>

        <motion.div className="grid">
          <div className="card">
            <h3>Agentic AI Systems</h3>
            <p>Onboarding, RCA & System Optimization Agents using enterprise tools</p>
          </div>

          <div className="card">
            <h3>Enterprise Gateway App</h3>
            <p>Secure Electron-based API gateway with MCP integration</p>
          </div>

          <div className="card">
            <h3>Fuel Automation System</h3>
            <p>OCR-based fuel entry automation with PDF generation</p>
          </div>

          <div className="card">
            <h3>IAS LMS Platform</h3>
            <p>Full-stack Ruby on Rails LMS with test series & enrollment</p>
          </div>
        </motion.div>
      </section>

      {/* AGENT */}
      <section>
        <h2>Ask Daya's Agent</h2>
        <p className="agent-subhead">Real-time answers about Daya's experience, projects, and ways to connect.</p>
        <p className="agent-note">Runs fully in your browser (no server calls); first reply may take a minute while the model loads.</p>

        <div className="agent-toggle">
          <label>
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
            />
            Use AI answers (loads model on first question). Off = fast rule-based answers.
          </label>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setUseAi(true);
              ensureEngine();
            }}
            disabled={modelStatus === "loading"}
          >
            {modelStatus === "loading" ? `Loading... ${modelProgress}%` : "Preload AI model"}
          </button>
        </div>

        <div className="agent-status">
          <span className={`status-dot ${modelStatus === "ready" ? "ok" : modelStatus === "loading" ? "warn" : "off"}`} />
          <span>
            {modelStatus === "ready"
              ? "On-device AI ready"
              : modelStatus === "loading"
              ? `Loading model (${modelProgress}%)`
              : "Model not loaded yet"}
          </span>
        </div>

        <div className="agent-box">
          <div className="agent-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`bubble ${m.from === "agent" ? "agent" : "user"}`}>
                {m.text}
              </div>
            ))}
          </div>

          <form className="agent-input" onSubmit={handleAsk}>
            <input
              name="question"
              type="text"
              placeholder="Ask about experience, projects, skills, or contact..."
              autoComplete="off"
            />
            <button type="submit" className="primary">Ask</button>
          </form>

          <div className="agent-hints">
            <span>Try:</span>
            <button type="button" onClick={() => askQuestion("What projects has Daya shipped recently?")}>
              Recent projects
            </button>
            <button type="button" onClick={() => askQuestion("What skills does Daya use?")}>
              Core skills
            </button>
            <button type="button" onClick={() => askQuestion("How do I contact Daya?")}>
              Contact details
            </button>
          </div>
        </div>
      </section>

      {/* MAKE YOUR OWN */}
      <section className="builder">
        <h2>Generate Your Portfolio</h2>
        <p className="builder-subhead">
          Visitors can fill this mini form and download a ready-to-host HTML using the same styling. All in-browser; no server needed.
        </p>
        <div className="builder-grid">
          <label>
            Name
            <input name="name" value={builder.name} onChange={handleBuilderChange} placeholder="Ada Lovelace" />
          </label>
          <label>
            Title
            <input name="title" value={builder.title} onChange={handleBuilderChange} placeholder="Software Engineer" />
          </label>
          <label>
            Tagline
            <input name="tagline" value={builder.tagline} onChange={handleBuilderChange} placeholder="Builds reliable systems & delightful UX" />
          </label>
          <label className="span-2">
            About
            <textarea name="about" value={builder.about} onChange={handleBuilderChange} rows={3} placeholder="A short bio to introduce yourself." />
          </label>
          <label className="span-2">
            Projects (one per line, use Title | Description)
            <textarea name="projects" value={builder.projects} onChange={handleBuilderChange} rows={3} placeholder="Project One | What it does\nProject Two | What makes it cool" />
          </label>
          <label>
            Skills (comma separated)
            <input name="skills" value={builder.skills} onChange={handleBuilderChange} placeholder="React, Node.js, Redis" />
          </label>
          <label>
            Email
            <input name="email" value={builder.email} onChange={handleBuilderChange} placeholder="you@example.com" />
          </label>
          <label>
            LinkedIn
            <input name="linkedin" value={builder.linkedin} onChange={handleBuilderChange} placeholder="https://linkedin.com/in/you" />
          </label>
          <label>
            GitHub
            <input name="github" value={builder.github} onChange={handleBuilderChange} placeholder="https://github.com/you" />
          </label>
          <label>
            WhatsApp (digits only)
            <input name="whatsapp" value={builder.whatsapp} onChange={handleBuilderChange} placeholder="15551234567" />
          </label>
        </div>
        <div className="builder-actions">
          <button className="primary" type="button" onClick={downloadPortfolio}>Download HTML</button>
          <p className="builder-hint">Outputs a single <code>my-portfolio.html</code> file you can open or host anywhere.</p>
        </div>
      </section>

      {/* SKILLS */}
      <section>
        <h2>Skills</h2>
        <div className="skills">
          <span>Node.js</span>
          <span>React</span>
          <span>Vue.js</span>
          <span>Ruby on Rails</span>
          <span>Redis</span>
          <span>Socket.io</span>
          <span>Docker</span>
          <span>Ansible</span>
        </div>
      </section>

      {/* CONTACT */}
      <section>
        <h2>Contact</h2>

        <div className="contact">
          <a href="mailto:daya23vats@gmail.com">Email</a>

          <a href="https://linkedin.com/in/daya23shankar" target="_blank" rel="noreferrer">
            <FaLinkedin /> LinkedIn
          </a>

          <a href="https://github.com/Dayavats" target="_blank" rel="noreferrer">
            <FaGithub /> GitHub
          </a>

          <a 
            href="https://wa.me/919588384046?text=Hi%20Daya%2C%20I%20visited%20your%20portfolio%20and%20wanted%20to%20connect." 
            target="_blank" 
            rel="noreferrer"
          >
            <FaWhatsapp /> WhatsApp
          </a>
        </div>
      </section>

    </div>
  );
}
