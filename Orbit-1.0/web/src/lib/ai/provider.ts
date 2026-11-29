import "server-only";
import { env } from "../env";

// AI provider abstraction. "demo" is fully local and scripted; "ollama" talks to a self-hosted Ollama server.
// No paid AI API is required. Other backends (e.g. an OpenAI-compatible local server) can implement `AiProvider`.

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

export interface AiProvider {
  id: "demo" | "ollama";
  chat(messages: ChatMessage[], opts: { module: string; locale: string }): Promise<string>;
}

const DEMO: Record<string, Record<string, string[]>> = {
  nl: {
    chat: [
      "Dit is een demonstratieantwoord. In de echte Orbit Intelligence draait een taalmodel lokaal op je Orbit-hardware, zodat je vraag je netwerk niet verlaat.",
      "Goede vraag. In de definitieve versie combineert Orbit Chat je vraag met context uit Orbit Drive en Orbit Memory, alleen als jij dat toestaat.",
    ],
    code: ["Demo: Orbit Code zou hier een voorstel tonen, bijvoorbeeld:\n\nfunction som(a, b) {\n  return a + b;\n}\n\nIn de echte versie werkt de assistent rechtstreeks in je repository, lokaal."],
    create: ["Demo: Orbit Create genereert beelden lokaal op een GPU zoals in Orbit AI Ultra. In deze demonstratie wordt geen beeld gegenereerd."],
    voice: ["Demo: Orbit Voice verwerkt spraak op het apparaat. Probeer in de toekomst: \"Orbit, dim de lichten in de woonkamer.\""],
    search: ["Demo: Orbit Search zou nu je bestanden doorzoeken. Fictief resultaat: \"Offerte-renovatie.pdf\" in Documenten, aangepast 3 dagen geleden."],
    memory: ["Demo: Orbit Memory toont wat de assistent over je onthoudt. Jij kan elk item bekijken, aanpassen of wissen."],
    agent: ["Demo: Orbit Agent stelt een plan voor en vraagt toestemming voor elke stap. Bijvoorbeeld: 1) facturen verzamelen, 2) samenvatten, 3) map aanmaken."],
    docs: ["Demo: Orbit Docs zou een document samenvatten. Upload is in deze demonstratie uitgeschakeld."],
    control: ["Demo: In Orbit Control kies je welk model actief is, welke mappen de AI mag lezen en hoeveel rekenkracht gebruikt wordt."],
  },
  en: {
    chat: [
      "This is a demonstration answer. In the real Orbit Intelligence, a language model runs locally on your Orbit hardware, so your question never leaves your network.",
      "Good question. In the final version, Orbit Chat combines your question with context from Orbit Drive and Orbit Memory, only if you allow it.",
    ],
    code: ["Demo: Orbit Code would show a suggestion here, for example:\n\nfunction sum(a, b) {\n  return a + b;\n}\n\nIn the real version the assistant works directly in your repository, locally."],
    create: ["Demo: Orbit Create generates images locally on a GPU such as in Orbit AI Ultra. No image is generated in this demonstration."],
    voice: ["Demo: Orbit Voice processes speech on the device. In the future, try: \"Orbit, dim the living room lights.\""],
    search: ["Demo: Orbit Search would now search your files. Fictional result: \"Renovation-quote.pdf\" in Documents, modified 3 days ago."],
    memory: ["Demo: Orbit Memory shows what the assistant remembers about you. You can view, edit or erase every item."],
    agent: ["Demo: Orbit Agent proposes a plan and asks permission for every step. For example: 1) collect invoices, 2) summarise, 3) create a folder."],
    docs: ["Demo: Orbit Docs would summarise a document. Uploading is disabled in this demonstration."],
    control: ["Demo: In Orbit Control you choose which model is active, which folders the AI may read and how much compute is used."],
  },
};
DEMO.fr = {
  ...DEMO.en,
  chat: ["Ceci est une réponse de démonstration. Dans la version réelle d'Orbit Intelligence, un modèle de langage tourne localement sur votre matériel Orbit : votre question ne quitte jamais votre réseau."],
};
DEMO.de = {
  ...DEMO.en,
  chat: ["Dies ist eine Demonstrationsantwort. In der echten Orbit Intelligence läuft ein Sprachmodell lokal auf deiner Orbit-Hardware, sodass deine Frage dein Netzwerk nie verlässt."],
};

const demoProvider: AiProvider = {
  id: "demo",
  async chat(messages, { module, locale }) {
    const set = DEMO[locale] ?? DEMO.nl;
    const list = set[module] ?? set.chat;
    const n = messages.filter((m) => m.role === "user").length;
    return list[(n - 1 + list.length) % list.length];
  },
};

const ollamaProvider: AiProvider = {
  id: "ollama",
  async chat(messages, { module, locale }) {
    const system: ChatMessage = {
      role: "system",
      content: `You are Orbit Intelligence (${module} module), a privacy-first local assistant. Answer concisely in the user's language (${locale}).`,
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60_000);
    try {
      const res = await fetch(`${env.ollamaUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.ollamaModel, messages: [system, ...messages.slice(-12)], stream: false }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Ollama ${res.status}`);
      const data = (await res.json()) as { message?: { content?: string } };
      return data.message?.content?.trim() || "…";
    } finally {
      clearTimeout(timer);
    }
  },
};

export function getAiProvider(): AiProvider {
  return env.aiProvider === "ollama" ? ollamaProvider : demoProvider;
}
