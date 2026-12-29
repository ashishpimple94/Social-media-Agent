"use client";

import { useEffect, useState } from "react";
import { apiBrandKnowledge, BrandKnowledge } from "../lib/api";
import { BookOpen, ShieldCheck, Upload, Check } from "./Icons";

const MAX_LENGTH = 20_000;
const SOURCES = [
  { key: "brand_guide", label: "Brand guide", hint: "Tone: friendly and concise\nVisual: soft daylight, warm neutrals\nHashtags: #YourBrand\nPrompt[Diwali]: Gold diyas on navy silk" },
  { key: "product_faq", label: "Product FAQ", hint: "Paste approved public facts, one per line, or Q: / A: pairs separated by blank lines." },
] as const;

export function BrandKnowledgeEditor() {
  const [sources, setSources] = useState<BrandKnowledge>({ brand_guide: "", product_faq: "" });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    apiBrandKnowledge().then((data) => {
      if (!active) return;
      setSources(data);
      setLoaded(true);
    }).catch((error: Error) => {
      if (active) setMessage(error.message);
    });
    return () => { active = false; };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      setSources(await apiBrandKnowledge(sources));
      setMessage("Brand knowledge saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save brand knowledge.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="studio-card brand-knowledge" aria-labelledby="brand-knowledge-title" onSubmit={save}>
      <header className="brand-knowledge-header">
        <span className="brand-knowledge-icon" aria-hidden="true"><BookOpen size={20} /></span>
        <div>
          <h3 id="brand-knowledge-title" className="card-title">Brand knowledge</h3>
          <p className="card-desc">Use Tone, Visual, and Hashtags in the brand guide. Add a line like <code>Prompt[Diwali]: Gold diyas on navy silk</code> for each topic. The most specific matching line guides the image.</p>
        </div>
      </header>
      <p className="brand-knowledge-note" id="brand-knowledge-faq-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>Add only public, approved facts to the FAQ. Matching answers can appear in scheduled posts.</span>
      </p>
      <div className="brand-knowledge-editors">
        {SOURCES.map(({ key, label, hint }) => (
          <div className="brand-knowledge-source" key={key}>
            <div className="brand-knowledge-source-heading">
              <label htmlFor={key}>{label}</label>
              <span id={`${key}-count`}>{sources[key].length.toLocaleString("en-US")} / 20,000</span>
            </div>
            <textarea
              id={key}
              className="form-input"
              rows={5}
              aria-describedby={key === "product_faq" ? `${key}-count brand-knowledge-faq-note` : `${key}-count`}
              placeholder={hint}
              value={sources[key]}
              maxLength={MAX_LENGTH}
              disabled={!loaded || saving}
              onChange={(event) => setSources({ ...sources, [key]: event.target.value })}
            />
            <label className="brand-knowledge-import">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Upload size={15} aria-hidden="true" /> Import {label.toLowerCase()} (.txt or .md)</span>
              <input
                type="file"
                accept=".txt,.md"
                disabled={!loaded || saving}
                onChange={async (event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (!file) return;
                  try {
                    if (file.size > MAX_LENGTH * 4) throw new Error("Use a source under 20,000 characters.");
                    const value = await file.text();
                    if (value.length > MAX_LENGTH) throw new Error("Use a source under 20,000 characters.");
                    setSources((current) => ({ ...current, [key]: value }));
                    setMessage("File loaded. Save brand knowledge to use it in drafts.");
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : "Could not read the file.");
                  }
                }}
              />
            </label>
          </div>
        ))}
      </div>
      <footer className="brand-knowledge-footer">
        <p role="status">{message || (!loaded ? "Loading brand knowledge…" : "")}</p>
        <button type="submit" className="action-btn primary" disabled={!loaded || saving}>
          <Check size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save brand knowledge"}
        </button>
      </footer>
    </form>
  );
}
