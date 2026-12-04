"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadBrandKit, DEFAULT_BRAND_KIT } from "../lib/brandKitStorage";
import type { DashboardPrompt } from "../lib/dashboardPrompts";
import { buildHiringPrompts, HiringOpening } from "../lib/hiringPrompts";

const OPENING_FIELDS = [
  { name: "company", label: "Company name", limit: 120, type: "text" },
  { name: "department", label: "Department", limit: 80, type: "text" },
  { name: "role", label: "Job title", limit: 120, type: "text" },
  { name: "location", label: "Location or work mode", limit: 120, type: "text" },
  { name: "application_url", label: "Application URL", limit: 500, type: "url" },
] as const;

function loadOpenings(key: string): HiringOpening[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved)) {
      return saved.filter((entry): entry is HiringOpening =>
        !!entry && typeof entry.id === "string" &&
        OPENING_FIELDS.every(({ name }) => typeof entry[name] === "string" && entry[name].trim())
      );
    }
  } catch {}
  return [];
}

export function HiringCampaign({ accountId, onUsePrompt }: {
  accountId: string;
  onUsePrompt: (idea: DashboardPrompt) => void;
}) {
  const storageKey = `zorvyn-hiring-openings:${accountId}`;
  const [openings, setOpenings] = useState<HiringOpening[]>([]);
  const [company, setCompany] = useState("");
  const [department, setDepartment] = useState("");
  const [feed, setFeed] = useState<"company" | "topics">("company");
  const [selectedId, setSelectedId] = useState("");
  const [editing, setEditing] = useState<HiringOpening | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const saved = loadOpenings(storageKey);
    const kit = loadBrandKit();
    setOpenings(saved);
    setCompany(saved[0]?.company || (kit.brandName === DEFAULT_BRAND_KIT.brandName ? "" : kit.brandName));
  }, [storageKey]);

  const companies = [...new Set(openings.map((opening) => opening.company))];
  const companyFilter = companies.includes(company) ? company : companies[0] ?? "";
  const companyOpenings = openings.filter((opening) => opening.company === companyFilter);
  const departments = [...new Set(companyOpenings.map((opening) => opening.department))];
  const visibleOpenings = companyOpenings.filter((opening) => !department || opening.department === department);
  const ideas = visibleOpenings.flatMap((opening) => buildHiringPrompts(opening, feed));
  const selected = ideas.find((idea) => idea.id === selectedId) ?? ideas[0];

  function saveOpenings(next: HiringOpening[]) {
    setOpenings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setMessage("");
    } catch {
      setMessage("Browser storage is unavailable. Your edits will last until you leave this page.");
    }
  }

  function saveOpening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const details = Object.fromEntries(OPENING_FIELDS.map(({ name }) => [name, String(data.get(name) ?? "").trim()])) as Omit<HiringOpening, "id">;
    if (OPENING_FIELDS.some(({ name }) => !details[name])) {
      setMessage("Fill in all opening details.");
      return;
    }
    try {
      const url = new URL(details.application_url);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
      details.application_url = url.href;
    } catch {
      setMessage("Enter a valid HTTP or HTTPS application URL.");
      return;
    }
    const id = editing?.id ?? crypto.randomUUID();
    saveOpenings([{ id, ...details }, ...openings.filter((opening) => opening.id !== id)]);
    setCompany(details.company);
    setDepartment("");
    setSelectedId(`${id}-${feed === "company" ? "opening" : "team-spotlight"}`);
    setShowForm(false);
    setEditing(null);
  }

  return (
    <section className="studio-card hiring-campaign" aria-labelledby="hiring-campaign-title">
      <header className="overview-section-heading">
        <div>
          <h2 id="hiring-campaign-title" className="section-title">Hiring Campaign</h2>
          <p className="section-sub">Turn your company’s openings into LinkedIn post ideas.</p>
        </div>
        <button type="button" className="btn-outline-sm" aria-expanded={showForm} onClick={() => {
          setEditing(null);
          setShowForm((open) => !open);
        }}>{showForm ? "Close opening form" : "Add opening"}</button>
      </header>
      {showForm && (
        <form key={editing?.id ?? "new"} className="hiring-opening-form" onSubmit={saveOpening}>
          {OPENING_FIELDS.map(({ name, label, limit, type }) => (
            <label key={name}>
              {label}
              <input className="form-input" name={name} type={type} maxLength={limit} required
                defaultValue={editing?.[name] ?? (name === "company" ? company : "")} />
            </label>
          ))}
          <button type="submit" className="action-btn primary">{editing ? "Save changes" : "Save opening"}</button>
        </form>
      )}
      {message && <p role="status" className="card-desc">{message}</p>}
      {!!openings.length && (
        <>
          <div className="overview-actions hiring-idea-controls">
            {companies.length > 1 && (
              <select aria-label="Hiring company" className="form-input" value={companyFilter} onChange={(event) => {
                setCompany(event.target.value);
                setDepartment("");
              }}>
                {companies.map((name) => <option key={name}>{name}</option>)}
              </select>
            )}
            <select aria-label="Hiring department" className="form-input" value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">All departments</option>
              {departments.map((name) => <option key={name}>{name}</option>)}
            </select>
            <button type="button" className="btn-outline-sm" aria-pressed={feed === "company"} onClick={() => setFeed("company")}>Company prompts</button>
            <button type="button" className="btn-outline-sm" aria-pressed={feed === "topics"} onClick={() => setFeed("topics")}>Hot topics</button>
          </div>
          {feed === "topics" && <p className="card-desc">Curated hiring angles for the selected department.</p>}
          {selected && (
            <div className="hiring-ideas-layout">
              <div className="hiring-ideas" aria-label="Hiring prompts">
                {ideas.map((idea) => (
                  <button key={idea.id} type="button" className="btn-outline-sm" aria-pressed={idea.id === selected.id} onClick={() => setSelectedId(idea.id)}>
                    <strong>{idea.title}</strong>
                    <small>{idea.hiring?.department} · {idea.hiring?.role}</small>
                  </button>
                ))}
              </div>
              <div className="hiring-prompt-preview">
                <h3>{selected.hiring?.company} · {selected.hiring?.role}</h3>
                <p>{selected.prompt}</p>
                <div className="overview-actions">
                  <button type="button" className="action-btn primary" onClick={() => onUsePrompt(selected)}>Use in Creative Studio</button>
                  <button type="button" className="btn-outline-sm" onClick={() => {
                    setEditing(openings.find((opening) => selected.id === `${opening.id}-${selected.hiring?.angle}`) ?? null);
                    setShowForm(true);
                  }}>Edit opening</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      {!openings.length && !showForm && <p className="card-desc">Add a role, department, location or work mode, and application link to get started.</p>}
    </section>
  );
}
